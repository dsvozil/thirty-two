// Interactive match session (DES-005 / DEC-017, REQ-007) — a PURE, framework-free state
// machine built on the engine (deck · trick · turn order · scoring) and the bot policy. It
// has no UI, no DOM, no network and no randomness of its own: the only randomness comes from
// the injected `Rng` (DEC-002), passed once to `startMatch`.
//
// Sprint 5 (TASK-025 / DEC-028): the session generalises **in place to 2–5 players**. It
// tracks every seat, its phase machine adds `othersTurn` (any bot's turn), and the current
// actor is the seat that must bid or play next. Bidding is NOT part of this task (TASK-007);
// the phases are `playerTurn | othersTurn | roundOver | matchOver`.
//
// The play page is a view-only layer that dispatches intents (`playerPlay` / `botStep`)
// and swaps in the freshly returned, immutable `MatchSession` — it never re-implements a
// rule (REQ-007 AC6; the import-graph policy test TST-034 enforces this).
//
// Boundary convention (RVW-071): `playerPlay` / `botStep` throw the engine's typed
// `RuleError` when called out of phase (not the acting seat's turn) or with a card that is
// not in the acting hand. Every in-phase call returns a FRESH value; inputs are never mutated.
import {
  MIN_PLAYERS,
  Player1,
  ROUNDS,
  RuleError,
  cardId,
  nextSeat,
  seats,
  type Card,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type Rng,
  type Round,
  type Trick,
  type TrickPlay,
} from "./types";
import { createDeck, dealRound, shuffle } from "./deck";
import { firstLeader, roundFirstLeader } from "./match";
import { removeCard, resolveTrick, strongestPlayed } from "./trick";
import { scoreMatch, scoreRound } from "./scoring";
import { decideCard } from "./bot";

/**
 * The interactive session's phase — the single discriminator the UI renders from (DES-005):
 * - `playerTurn`  — the human must play a card (lead or answer);
 * - `othersTurn`  — a bot must play (the UI advances it after a short pause);
 * - `roundOver`   — a round just completed; the next round has been dealt and its first
 *                   leader opens it (the round boundary);
 * - `matchOver`   — all three rounds are done; the result is set.
 *
 * (Bidding — `bidding` — is TASK-007, not this task.)
 */
export type Phase = "playerTurn" | "othersTurn" | "roundOver" | "matchOver";

/**
 * The interactive match state (DES-005). Immutable: every transition returns a new value.
 * `hands` holds **every** seat's hand; a bot's hand is PRIVATE and must never reach the DOM
 * (REQ-007 AC7) — the page renders only its count.
 *
 * `actor` is the seat that must act next (`null` at match over); `deck` (the undealt cards
 * used to deal rounds 2–3) and `roundTricks` (the resolved tricks of the round in progress,
 * rolled into `history` when the round completes) are the session's internal bookkeeping.
 */
export interface MatchSession {
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  readonly round: 1 | 2 | 3;
  readonly roundFirstLeader: PlayerId;
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly trick: Trick | null;
  readonly actor: PlayerId | null;
  readonly phase: Phase;
  readonly history: readonly Round[];
  readonly result: MatchResult | null;
  readonly deck: readonly Card[];
  readonly roundTricks: readonly Trick[];
}

/** The public unseen set implied by a hand: the 32 cards minus that hand (REQ-006). */
function unseenFor(hand: readonly Card[]): Card[] {
  const owned = new Set(hand.map(cardId));
  return createDeck().filter((candidate) => !owned.has(cardId(candidate)));
}

/** The phase a seat acts in: the human's turn, or a bot's. */
function turnPhaseFor(actor: PlayerId, session: MatchSession): Phase {
  return actor === session.human ? "playerTurn" : "othersTurn";
}

/**
 * The seat that must act in the current state (bid or play), or `null` when the match is over.
 * In `roundOver` the next round's first leader opens it. This is the pure selector the UI
 * reads instead of re-deriving the rule.
 */
export function actingSide(session: MatchSession): PlayerId | null {
  return session.actor;
}

/**
 * True when a **new trick is being led** (there is no open trick, or the last one is already
 * resolved) — the acting seat opens the next trick rather than answering one. The single home
 * for this predicate (RVW-113): the session uses it to pick a bot's role and the UI reads it
 * instead of re-deriving it from `session.trick`.
 */
export function isLeading(session: MatchSession): boolean {
  return session.trick === null || session.trick.winner !== undefined;
}

/**
 * The **live trick tally** — the completed rounds plus the round in progress (RVW-113),
 * keyed by player alias (every seat is present, zero when it has won nothing). It is derived
 * from the session, not recomputed by the view, so REQ-007 AC6 ("the page holds view state
 * only") holds literally.
 */
export function tricksWon(session: MatchSession): Record<PlayerId, number> {
  const tally: Record<PlayerId, number> = {};
  for (const player of session.players) tally[player] = 0;
  const add = (trick: Trick): void => {
    if (trick.winner !== undefined) tally[trick.winner] = (tally[trick.winner] ?? 0) + 1;
  };
  for (const round of session.history) {
    for (const trick of round.tricks) add(trick);
  }
  for (const trick of session.roundTricks) add(trick);
  return tally;
}

/**
 * The **last resolved trick** of the match (drives the result line), or `null` before the
 * first trick has been answered. A session selector (RVW-113) so the view never reaches into
 * `session.trick.winner` itself.
 */
export function lastResolvedTrick(session: MatchSession): Trick | null {
  if (session.trick !== null && session.trick.winner !== undefined) return session.trick;
  const fromRound = session.roundTricks[session.roundTricks.length - 1];
  if (fromRound !== undefined && fromRound.winner !== undefined) return fromRound;
  const lastRound = session.history[session.history.length - 1];
  return lastRound?.tricks[lastRound.tricks.length - 1] ?? null;
}

/**
 * Start a fresh match of `playerCount` players: shuffle a 32-card deck, draw the match's first
 * leader at random (REQ-005 AC1), deal round 1 (`playerCount` hands of one card) and put the
 * session in the leader's turn.
 *
 * @param rng the injected random source (shuffle + first leader) — DEC-002.
 * @param playerCount the number of players, 2..5 (default 2).
 * @param human the alias the page acts for (default `Player1`); must be a seat of the table.
 * @returns a fresh, immutable `MatchSession` for round 1.
 * @throws {RuleError} when `playerCount` is outside 2..5 or `human` is not a seat.
 */
export function startMatch(
  rng: Rng,
  playerCount: number = MIN_PLAYERS,
  human: PlayerId = Player1,
): MatchSession {
  const players = seats(playerCount);
  if (!players.includes(human)) {
    throw new RuleError(`human "${human}" is not a seat of the table`);
  }
  const deck = shuffle(createDeck(), rng);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng, players);
  const round = 1 as const;
  const leader = roundFirstLeader(round, matchFirstLeader, players);
  const deal = dealRound(deck, round, players);
  return {
    players,
    human,
    round,
    roundFirstLeader: leader,
    hands: deal,
    trick: null,
    actor: leader,
    phase: leader === human ? "playerTurn" : "othersTurn",
    history: [],
    result: null,
    deck: deck.slice(round * players.length),
    roundTricks: [],
  };
}

/**
 * The human plays `card` for the current turn (leads, or answers the open trick).
 * @throws {RuleError} when it is not the human's turn, or `card` is not in the human's hand.
 */
export function playerPlay(session: MatchSession, card: Card): MatchSession {
  if (actingSide(session) !== session.human) {
    throw new RuleError("not the human player's turn: the session is out of phase");
  }
  return playCard(session, session.human, card);
}

/**
 * A bot plays for the current turn, choosing through the engine's `decideCard` from public
 * information only (its hand + the unseen set, and the strongest card already played when it
 * is not leading — REQ-006 AC1).
 * @throws {RuleError} when it is not a bot's turn (or the bot has no legal move).
 */
export function botStep(session: MatchSession): MatchSession {
  const actor = actingSide(session);
  if (actor === null || actor === session.human) {
    throw new RuleError("not a bot's turn: the session is out of phase");
  }
  const hand = session.hands[actor] ?? [];
  const unseen = unseenFor(hand);
  const open = session.trick;
  // When following, the bot beats the STRONGEST card played so far (REQ-006 AC1); when it
  // leads there is no played card. `strongestPlayed` is the single home of that rule.
  const playedCard =
    open !== null && open.winner === undefined ? strongestPlayed(open.plays) : undefined;
  const card =
    playedCard === undefined
      ? decideCard({ hand, unseen })
      : decideCard({ hand, unseen, playedCard });
  return playCard(session, actor, card);
}

/**
 * Apply one seat's play: open a trick when leading, add to the open trick otherwise, resolve
 * it when the last seat has played, and roll the round/match over when its last trick is done.
 * Pure — returns a new session.
 * @throws {RuleError} when `actor` has no hand or `card` is not in it.
 */
function playCard(session: MatchSession, actor: PlayerId, card: Card): MatchSession {
  const hand = session.hands[actor];
  if (hand === undefined) {
    throw new RuleError(`no hand for player "${actor}"`);
  }
  // `removeCard` already throws the typed RuleError when the card is not in the hand
  // (RVW-126): the membership check is not duplicated here.
  const newHand = removeCard(hand, card);
  const hands = { ...session.hands, [actor]: newHand };

  if (isLeading(session)) {
    // open a new trick: the next seat plays next
    const plays: TrickPlay[] = [{ player: actor, card }];
    const trick: Trick = { leader: actor, plays };
    const next = nextSeat(actor, session.players);
    return { ...session, hands, trick, actor: next, phase: turnPhaseFor(next, session) };
  }

  // add to the open trick; if it is not full yet, the next seat plays
  const open = session.trick!;
  const plays: TrickPlay[] = [...open.plays, { player: actor, card }];
  if (plays.length < session.players.length) {
    const next = nextSeat(actor, session.players);
    return {
      ...session,
      hands,
      trick: { ...open, plays },
      actor: next,
      phase: turnPhaseFor(next, session),
    };
  }

  // the trick is complete: the strongest card takes it (REQ-002 / DEC-028)
  const winner = resolveTrick(plays);
  const resolved: Trick = { leader: open.leader, plays, winner };
  const roundTricks = [...session.roundTricks, resolved];

  if (roundTricks.length < session.round) {
    // more tricks in this round: the trick winner leads the next (REQ-005 AC3)
    return {
      ...session,
      hands,
      trick: resolved,
      roundTricks,
      actor: winner,
      phase: turnPhaseFor(winner, session),
    };
  }

  // the round is complete: score it and roll up
  const round: Round = {
    number: session.round,
    tricks: roundTricks,
    winner: scoreRound(roundTricks),
  };
  const history = [...session.history, round];

  if (session.round === ROUNDS) {
    // the last round: the match is over (transitional result — TASK-025 / REQ-011 is TASK-007)
    return {
      ...session,
      hands,
      trick: resolved,
      roundTricks: [],
      history,
      actor: null,
      phase: "matchOver",
      result: scoreMatch(history),
    };
  }

  // deal the next round; its first leader ROTATES around the table (REQ-005 AC2). The
  // just-resolved trick stays on the table (session.trick) until the next leader plays.
  const nextRound = (session.round + 1) as 1 | 2 | 3;
  const nextFirstLeader = nextSeat(session.roundFirstLeader, session.players);
  const deal = dealRound(session.deck, nextRound, session.players);
  return {
    ...session,
    round: nextRound,
    roundFirstLeader: nextFirstLeader,
    hands: deal,
    trick: resolved,
    roundTricks: [],
    history,
    actor: nextFirstLeader,
    phase: "roundOver",
    deck: session.deck.slice(nextRound * session.players.length),
  };
}
