// Interactive match session (DES-005 / DEC-017, REQ-007) — a PURE, framework-free state
// machine built on the engine (deck · trick · turn order · bidding · points) and the bot
// policy. It has no UI, no DOM, no network and no randomness of its own: the only randomness
// comes from the injected `Rng` (DEC-002), passed once to `startMatch`.
//
// Sprint 5 (TASK-007 / DEC-029 / DES-015): a **bidding phase** precedes each round. A round
// opens in `bidding` (or at the `roundOver` boundary that hands over from the previous round):
// every seat bids, in order from the leader's left to the leader (the leader bids LAST, and
// may not equalise the total — REQ-010). Once every bid is in, the round's first leader plays.
// The match is scored by **points** (a hit = 10 + tricks) — `scoredPoints` / `result`.
//
// The play page is a view-only layer that dispatches intents (`placeBid` / `playerPlay` /
// `botStep`) and swaps in the freshly returned, immutable `MatchSession` — it never
// re-implements a rule (REQ-007 AC6; the import-graph policy test TST-034 enforces this).
//
// Boundary convention (RVW-071): `placeBid` / `playerPlay` / `botStep` throw the engine's
// typed `RuleError` when called out of phase (not the acting seat's turn) or with an illegal
// bid / a card that is not in the acting hand. Every in-phase call returns a FRESH value.
import {
  MIN_PLAYERS,
  Player1,
  ROUNDS,
  RuleError,
  cardId,
  nextSeat,
  seats,
  type Bid,
  type Card,
  type Difficulty,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type Rng,
  type Round,
  type Trick,
  type TrickPlay,
} from "./types.js";
import { createDeck, dealRound, shuffle } from "./deck.js";
import { firstLeader, roundFirstLeader } from "./match.js";
import { removeCard, resolveTrick, strongestPlayed } from "./trick.js";
import { scoreMatch, scoreRound } from "./scoring.js";
import { biddingOrder, validateBid } from "./bidding.js";
import { decideBid, decideCard, type BotInput } from "./bot.js";

/**
 * The interactive session's phase — the single discriminator the UI renders from (DES-005):
 * - `bidding`    — the round's bids are being placed (the actor is the current bidder);
 * - `playerTurn` — the human must play a card (lead or answer);
 * - `othersTurn` — a bot must play (the UI advances it after a short pause);
 * - `roundOver`  — a round just completed and the next round has been dealt; its bidding is
 *                  about to begin (the last resolved trick is still on the table until the
 *                  first bid clears it) — the round boundary;
 * - `matchOver`  — all three rounds are done; the result is set.
 */
export type Phase = "bidding" | "playerTurn" | "othersTurn" | "roundOver" | "matchOver";

/** True for the phases in which bids are being placed (the round boundary and bidding). */
export function isBidding(session: MatchSession): boolean {
  return session.phase === "bidding" || session.phase === "roundOver";
}

/**
 * The interactive match state (DES-005). Immutable: every transition returns a new value.
 * `hands` holds **every** seat's hand; a bot's hand is PRIVATE and must never reach the DOM
 * (REQ-007 AC7) — the page renders only its count.
 *
 * `actor` is the seat that must act next (`null` at match over); `deck` (the undealt cards
 * used to deal rounds 2–3) and `roundTricks` (the resolved tricks of the round in progress,
 * rolled into `history` when the round completes) are the session's internal bookkeeping.
 * `bids` are the current round's bids in bidding order (REQ-010); `roundScores` is the
 * running points total (REQ-011); `difficulty` is the bots' bid policy (REQ-015).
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
  readonly bids: readonly Bid[];
  readonly roundScores: Readonly<Record<PlayerId, number>>;
  readonly difficulty: Difficulty;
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
 * At the round boundary (`roundOver`) it is the next round's first bidder. This is the pure
 * selector the UI reads instead of re-deriving the rule.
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
 * One seat's **current-round prediction outcome** (REQ-014 / RVW-402): the bid it placed
 * (`null` before it has bid), the tricks it has taken in the round so far, and whether that is
 * currently a **hit** (bid == tricks) or a **miss**. The panel reads this so it renders the
 * `10 + tricks` outcome without re-deriving the comparison itself (REQ-007 AC6).
 */
export interface RoundResult {
  readonly bid: number | null;
  readonly tricks: number;
  readonly outcome: "hit" | "miss" | null;
}

/**
 * The **current round's** per-seat prediction outcome (REQ-014). The "current round" is the
 * round in progress; once it has been scored and rolled into `history` (the match's last round)
 * the round's own bids and tricks are read instead. A pure selector — the view derives no rule.
 */
export function roundResults(session: MatchSession): Record<PlayerId, RoundResult> {
  const scored = session.history.find((round) => round.number === session.round);
  const bids = scored?.bids ?? session.bids;
  const tricks = scored?.tricks ?? session.roundTricks;
  const bidBySeat: Record<PlayerId, number | null> = {};
  const takenBySeat: Record<PlayerId, number> = {};
  for (const player of session.players) {
    bidBySeat[player] = null;
    takenBySeat[player] = 0;
  }
  for (const bid of bids) bidBySeat[bid.player] = bid.amount;
  for (const trick of tricks) {
    if (trick.winner !== undefined) takenBySeat[trick.winner] = (takenBySeat[trick.winner] ?? 0) + 1;
  }
  const results: Record<PlayerId, RoundResult> = {};
  for (const player of session.players) {
    const bid = bidBySeat[player] ?? null;
    const taken = takenBySeat[player] ?? 0;
    results[player] = {
      bid,
      tricks: taken,
      outcome: bid === null ? null : bid === taken ? "hit" : "miss",
    };
  }
  return results;
}

/** The **running points total** (REQ-011) — the points of the completed rounds, keyed by seat. */
export function scoredPoints(session: MatchSession): Record<PlayerId, number> {
  const points: Record<PlayerId, number> = {};
  for (const player of session.players) points[player] = session.roundScores[player] ?? 0;
  return points;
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
 * leader at random (REQ-005 AC1), deal round 1 (`playerCount` hands of one card) and open its
 * **bidding** — the first bidder is the seat to the leader's left (REQ-010 AC2).
 *
 * @param rng the injected random source (shuffle + first leader) — DEC-002.
 * @param playerCount the number of players, 2..5 (default 2).
 * @param human the alias the page acts for (default `Player1`); must be a seat of the table.
 * @param difficulty the bots' bid policy (REQ-015; default `"expected"`).
 * @returns a fresh, immutable `MatchSession` for round 1's bidding.
 * @throws {RuleError} when `playerCount` is outside 2..5, `human` is not a seat, or the
 *   difficulty is unknown.
 */
export function startMatch(
  rng: Rng,
  playerCount: number = MIN_PLAYERS,
  human: PlayerId = Player1,
  difficulty: Difficulty = "expected",
): MatchSession {
  const players = seats(playerCount);
  if (!players.includes(human)) {
    throw new RuleError(`human "${human}" is not a seat of the table`);
  }
  if (difficulty !== "expected" && difficulty !== "simple") {
    throw new RuleError(`unknown bidding difficulty "${difficulty}"`);
  }
  const deck = shuffle(createDeck(), rng);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng, players);
  const round = 1 as const;
  const leader = roundFirstLeader(round, matchFirstLeader, players);
  const deal = dealRound(deck, round, players);
  const roundScores: Record<PlayerId, number> = {};
  for (const player of players) roundScores[player] = 0;
  return {
    players,
    human,
    round,
    roundFirstLeader: leader,
    hands: deal,
    trick: null,
    actor: biddingOrder(leader, players)[0]!,
    phase: "bidding",
    history: [],
    result: null,
    deck: deck.slice(round * players.length),
    roundTricks: [],
    bids: [],
    roundScores,
    difficulty,
  };
}

/**
 * The human places a bid of `amount` for the current round (REQ-010). The engine validates it
 * (`validateBid` → `RuleError` when out of range, or when the human is the last bidder and
 * picks the equalising value — the no-total-hits constraint).
 *
 * @throws {RuleError} when the session is not in a bidding phase, it is not the human's turn,
 *   or the bid is illegal.
 */
export function placeBid(session: MatchSession, amount: number): MatchSession {
  if (!isBidding(session)) {
    throw new RuleError("not a bidding phase: the session is out of phase");
  }
  if (actingSide(session) !== session.human) {
    throw new RuleError("not the human player's turn to bid: the session is out of phase");
  }
  return applyBid(session, session.human, amount);
}

/**
 * The human plays `card` for the current turn (leads, or answers the open trick). Play is
 * only valid once the round's bidding is complete.
 * @throws {RuleError} when the session is still bidding, it is not the human's turn, or
 *   `card` is not in the human's hand.
 */
export function playerPlay(session: MatchSession, card: Card): MatchSession {
  if (isBidding(session)) {
    throw new RuleError("not a play phase: the round's bidding is not finished");
  }
  if (actingSide(session) !== session.human) {
    throw new RuleError("not the human player's turn: the session is out of phase");
  }
  return playCard(session, session.human, card);
}

/**
 * Advance one bot by a single step: it **bids** when the round is in a bidding phase, or
 * **plays** when the round is under way (REQ-006). The bid uses the chosen `difficulty`
 * policy (REQ-015); the card uses `decideCard` from public information only (REQ-006 AC1).
 *
 * @throws {RuleError} when it is not a bot's turn, or the bot has no legal move.
 */
export function botStep(session: MatchSession): MatchSession {
  const actor = actingSide(session);
  if (actor === null || actor === session.human) {
    throw new RuleError("not a bot's turn: the session is out of phase");
  }
  if (isBidding(session)) {
    return botBid(session, actor);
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
 * The public-information view of the acting BOT's card decision (`null` when it is not a bot's
 * play turn). The async LLM path (TASK-009) reads this and applies the chosen card via
 * {@link applyBotPlay}; the rule-based path uses {@link botStep} directly. The view never
 * contains another player's hand (REQ-006 AC3 / REQ-019 AC4).
 */
export function botDecisionView(session: MatchSession): BotInput | null {
  const actor = actingSide(session);
  if (actor === null || actor === session.human || isBidding(session)) return null;
  const hand = session.hands[actor] ?? [];
  const unseen = unseenFor(hand);
  const open = session.trick;
  // When following, the bot beats the STRONGEST card played so far (REQ-006 AC1); when it
  // leads there is no played card. `strongestPlayed` is the single home of that rule.
  const playedCard =
    open !== null && open.winner === undefined ? strongestPlayed(open.plays) : undefined;
  return playedCard === undefined ? { hand, unseen } : { hand, unseen, playedCard };
}

/**
 * Apply a card chosen for the acting bot — the async LLM path (TASK-009). It mirrors the play
 * half of {@link botStep} and throws the typed `RuleError` when it is not a bot's play turn.
 */
export function applyBotPlay(session: MatchSession, card: Card): MatchSession {
  const actor = actingSide(session);
  if (actor === null || actor === session.human) {
    throw new RuleError("not a bot's turn: the session is out of phase");
  }
  if (isBidding(session)) {
    throw new RuleError("not a play phase: the round's bidding is not finished");
  }
  return playCard(session, actor, card);
}

/**
 * True when `actor` is the round's LAST bidder (RVW-504). Derived from the **bidding order**
 * — `biddingOrder` always ends with the round's leader — never from `bids.length`, which is
 * only correct while `actor` is still pending.
 */
function isLastBidder(session: MatchSession, actor: PlayerId): boolean {
  const order = biddingOrder(session.roundFirstLeader, session.players);
  return order[order.length - 1] === actor;
}

/** A bot's bid for the current round, via its difficulty policy (REQ-006 AC8 / REQ-015). */
function botBid(session: MatchSession, actor: PlayerId): MatchSession {
  const hand = session.hands[actor] ?? [];
  const isLast = isLastBidder(session, actor);
  const amount = decideBid({
    hand,
    unseen: unseenFor(hand),
    r: session.round,
    bidsSoFar: session.bids,
    difficulty: session.difficulty,
    isLast,
  });
  return applyBid(session, actor, amount);
}

/**
 * Record one seat's bid and advance the bidding: when the last bid is in, the round's first
 * leader takes the lead and the round is played. The table is cleared for the new round (the
 * `roundOver` boundary trick is dropped when the first bid lands).
 */
function applyBid(session: MatchSession, actor: PlayerId, amount: number): MatchSession {
  const isLast = isLastBidder(session, actor);
  validateBid(session.round, session.bids, amount, isLast);
  const bids = [...session.bids, { player: actor, amount }];
  if (bids.length === session.players.length) {
    // bidding is done: the round's first leader opens the play, on a clear table
    const leader = session.roundFirstLeader;
    return { ...session, bids, trick: null, actor: leader, phase: turnPhaseFor(leader, session) };
  }
  const order = biddingOrder(session.roundFirstLeader, session.players);
  const next = order[bids.length]!;
  return { ...session, bids, trick: null, actor: next, phase: "bidding" };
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

  // the round is complete: score its points and roll up (REQ-011 / DEC-029)
  const roundTricksWon: Record<PlayerId, number> = {};
  for (const player of session.players) roundTricksWon[player] = 0;
  for (const trick of roundTricks) {
    if (trick.winner !== undefined) {
      roundTricksWon[trick.winner] = (roundTricksWon[trick.winner] ?? 0) + 1;
    }
  }
  const scores = scoreRound(session.bids, roundTricksWon);
  const round: Round = { number: session.round, tricks: roundTricks, bids: [...session.bids], scores };
  const history = [...session.history, round];
  const roundScores: Record<PlayerId, number> = { ...session.roundScores };
  for (const [player, value] of Object.entries(scores)) {
    roundScores[player] = (roundScores[player] ?? 0) + value;
  }

  if (session.round === ROUNDS) {
    // the last round: the match is over, scored by points (REQ-011)
    return {
      ...session,
      hands,
      trick: resolved,
      roundTricks: [],
      history,
      roundScores,
      actor: null,
      phase: "matchOver",
      result: scoreMatch(history),
    };
  }

  // deal the next round; its first leader ROTATES around the table (REQ-005 AC2). The
  // just-resolved trick stays on the table (session.trick) until the next round's first bid.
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
    roundScores,
    bids: [],
    actor: biddingOrder(nextFirstLeader, session.players)[0]!,
    phase: "roundOver",
    deck: session.deck.slice(nextRound * session.players.length),
  };
}
