// Interactive match session (DES-005 / DEC-017, REQ-007) — a PURE, framework-free
// state machine built on the engine (deck · trick · turn order · scoring) and the bot
// policy. It has no UI, no DOM, no network and no randomness of its own: the only
// randomness comes from the injected `Rng` (DEC-002), passed once to `startMatch`.
//
// The play page is a view-only layer that dispatches intents (`playerPlay` / `botStep`)
// and swaps in the freshly returned, immutable `MatchSession` — it never re-implements a
// rule (REQ-007 AC5; the import-graph policy test TST-034 enforces this).
//
// Boundary convention (RVW-071): `playerPlay` / `botStep` throw the engine's typed
// `RuleError` when called out of phase (not the acting side's turn) or with a card that
// is not in the acting hand. Every in-phase call returns a FRESH value; inputs are never
// mutated.
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  cardId,
  otherPlayer,
  type Card,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type Rng,
  type Round,
  type Trick,
} from "./types";
import { createDeck, dealRound, shuffle } from "./deck";
import { firstLeader, nextLeader, roundFirstLeader } from "./match";
import { removeCard, resolveTrick } from "./trick";
import { scoreMatch, scoreRound } from "./scoring";
import { decideCard } from "./bot";

/**
 * The interactive session's phase — the single discriminator the UI renders from
 * (DES-005):
 * - `playerTurn`  — the human must play a card (lead or answer);
 * - `botTurn`     — the bot must play (the UI advances it after a short pause);
 * - `roundOver`   — a round just completed; the next round has been dealt and its
 *                   first leader opens it (the round boundary);
 * - `matchOver`   — all three rounds are done; the result is set.
 */
export type Phase = "playerTurn" | "botTurn" | "roundOver" | "matchOver";

/**
 * The interactive match state (DES-005). Immutable: every transition returns a new
 * value. `hands` holds **both** hands; the bot's hand is PRIVATE and must never reach
 * the DOM (REQ-007 AC6) — the page renders only its count.
 *
 * `deck` (the undealt cards used to deal rounds 2–3) and `roundTricks` (the resolved
 * tricks of the round in progress, rolled into `history` when the round completes) are
 * the session's internal bookkeeping: the short `MatchSession` shape in the design's
 * interface contracts (docs/sprints/sprint-04/design.md → Interface Contracts) cannot
 * deal later rounds or score a round without them.
 */
export interface MatchSession {
  readonly human: PlayerId;
  readonly bot: PlayerId;
  readonly round: 1 | 2 | 3;
  readonly roundFirstLeader: PlayerId;
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly trick: Trick | null;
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

/** The phase that a side acts in: the human's turn, or the bot's. */
function turnPhaseFor(actor: PlayerId, session: MatchSession): Phase {
  return actor === session.human ? "playerTurn" : "botTurn";
}

/**
 * Whose turn it is — the alias that must act in the current state, or `null` when the
 * match is over. In `roundOver` the round's first leader opens the next round. This is
 * the pure selector the UI reads instead of re-deriving the rule.
 */
export function actingSide(session: MatchSession): PlayerId | null {
  switch (session.phase) {
    case "playerTurn":
      return session.human;
    case "botTurn":
      return session.bot;
    case "roundOver":
      return session.roundFirstLeader;
    case "matchOver":
      return null;
  }
}

/**
 * True when a **new trick is being led** (there is no open trick, or the last one is
 * already resolved) — the acting side opens the next trick rather than answering one.
 * The single home for this predicate (RVW-113): the session uses it to pick the bot's
 * role and the UI reads it instead of re-deriving it from `session.trick`.
 */
export function isLeading(session: MatchSession): boolean {
  return session.trick === null || session.trick.winner !== undefined;
}

/**
 * The **live trick tally** — the completed rounds plus the round in progress (RVW-113),
 * keyed by player alias. It is derived from the session, not recomputed by the view, so
 * REQ-007 AC5 ("the page holds view state only") holds literally.
 */
export function tricksWon(session: MatchSession): Record<PlayerId, number> {
  const tally: Record<PlayerId, number> = { [session.human]: 0, [session.bot]: 0 };
  for (const round of session.history) {
    for (const trick of round.tricks) {
      if (trick.winner !== undefined) tally[trick.winner] = (tally[trick.winner] ?? 0) + 1;
    }
  }
  for (const trick of session.roundTricks) {
    if (trick.winner !== undefined) tally[trick.winner] = (tally[trick.winner] ?? 0) + 1;
  }
  return tally;
}

/**
 * The **last resolved trick** of the match (drives the result line), or `null` before the
 * first trick has been answered. A session selector (RVW-113) so the view never reaches
 * into `session.trick.winner` itself.
 */
export function lastResolvedTrick(session: MatchSession): Trick | null {
  if (session.trick !== null && session.trick.winner !== undefined) return session.trick;
  const fromRound = session.roundTricks[session.roundTricks.length - 1];
  if (fromRound !== undefined && fromRound.winner !== undefined) return fromRound;
  const lastRound = session.history[session.history.length - 1];
  return lastRound?.tricks[lastRound.tricks.length - 1] ?? null;
}

/**
 * Start a fresh match: shuffle a 32-card deck, draw the match's first leader at random
 * (REQ-005 AC1), deal round 1 (one card each) and put the session in the leader's turn.
 *
 * @param rng the injected random source (shuffle + first leader) — DEC-002.
 * @param human the alias the page acts for (default `Player1`; the bot is the other).
 * @returns a fresh, immutable `MatchSession` for round 1.
 */
export function startMatch(rng: Rng, human: PlayerId = Player1): MatchSession {
  const bot = otherPlayer(human);
  const deck = shuffle(createDeck(), rng);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng);
  const round = 1 as const;
  const leader = roundFirstLeader(round, matchFirstLeader);
  const deal = dealRound(deck, round);
  return {
    human,
    bot,
    round,
    roundFirstLeader: leader,
    hands: { [Player1]: deal.Player1, [Player2]: deal.Player2 },
    trick: null,
    phase: leader === human ? "playerTurn" : "botTurn",
    history: [],
    result: null,
    deck: deal.remaining,
    roundTricks: [],
  };
}

/**
 * The human plays `card` for the current turn (leads, or answers the bot's card).
 * @throws {RuleError} when it is not the human's turn, or `card` is not in the human's hand.
 */
export function playerPlay(session: MatchSession, card: Card): MatchSession {
  if (actingSide(session) !== session.human) {
    throw new RuleError("not the human player's turn: the session is out of phase");
  }
  return playCard(session, session.human, card);
}

/**
 * The bot plays for the current turn, choosing through the engine's `decideCard` from
 * public information only (its hand + the unseen set, and the played card when second).
 * @throws {RuleError} when it is not the bot's turn (or the bot has no legal move).
 */
export function botStep(session: MatchSession): MatchSession {
  if (actingSide(session) !== session.bot) {
    throw new RuleError("not the bot's turn: the session is out of phase");
  }
  const hand = session.hands[session.bot] ?? [];
  const unseen = unseenFor(hand);
  const card = isLeading(session)
    ? decideCard({ hand, unseen })
    : decideCard({ hand, unseen, playedCard: session.trick!.leaderCard });
  return playCard(session, session.bot, card);
}

/**
 * Apply one side's play: open a trick when leading, or resolve it when following, and
 * roll the round/match over when its last trick is done. Pure — returns a new session.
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

  if (isLeading(session)) {
    // open a new trick: the follower (the other side) plays next
    const trick: Trick = { leader: actor, leaderCard: card };
    return {
      ...session,
      hands: { ...session.hands, [actor]: newHand },
      trick,
      phase: turnPhaseFor(otherPlayer(actor), session),
    };
  }

  // answer the open trick: the stronger card takes it
  const open = session.trick!;
  const winner = resolveTrick(open.leader, open.leaderCard, card);
  const resolved: Trick = {
    leader: open.leader,
    leaderCard: open.leaderCard,
    followerCard: card,
    winner,
  };
  const roundTricks = [...session.roundTricks, resolved];
  const hands = { ...session.hands, [actor]: newHand };

  if (roundTricks.length < session.round) {
    // more tricks in this round: the trick winner leads the next (REQ-005 AC3) — read it
    // through `nextLeader`, the single home of "who leads next" (RVW-135)
    return {
      ...session,
      hands,
      trick: resolved,
      roundTricks,
      phase: turnPhaseFor(nextLeader(resolved), session),
    };
  }

  // the round is complete: score it and roll up
  const round: Round = { number: session.round, tricks: roundTricks, winner: scoreRound(roundTricks) };
  const history = [...session.history, round];

  if (session.round === ROUNDS) {
    // the last round: the match is over
    return {
      ...session,
      hands,
      trick: resolved,
      roundTricks: [],
      history,
      phase: "matchOver",
      result: scoreMatch(history),
    };
  }

  // deal the next round; its first leader alternates (REQ-005 AC2). The just-resolved
  // trick stays on the table (session.trick) until the next round's leader plays.
  const nextRound = (session.round + 1) as 1 | 2 | 3;
  const nextFirstLeader = otherPlayer(session.roundFirstLeader);
  const deal = dealRound(session.deck, nextRound);
  return {
    ...session,
    round: nextRound,
    roundFirstLeader: nextFirstLeader,
    hands: { [Player1]: deal.Player1, [Player2]: deal.Player2 },
    trick: resolved,
    roundTricks: [],
    history,
    phase: "roundOver",
  };
}
