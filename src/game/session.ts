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
  RuleError,
  cardId,
  clampRounds,
  maxRounds,
  nextSeat,
  pyramidRound,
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
import { createRng } from "./rng.js";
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

/**
 * True for the phases in which bids are being placed (the round boundary and bidding).
 *
 * RVW-925: the parameter is the structural `{ phase }` shape, so the ONLINE view's
 * `SessionView` (which is not a `MatchSession`) can call the SAME predicate instead of
 * re-inlining `phase === "bidding" || phase === "roundOver"` (REQ-007 AC6).
 */
export function isBidding(session: { readonly phase: Phase }): boolean {
  return session.phase === "bidding" || session.phase === "roundOver";
}

/**
 * The interactive match state (DES-005). Immutable: every transition returns a new value.
 * `hands` holds **every** seat's hand; a bot's hand is PRIVATE and must never reach the DOM
 * (REQ-007 AC7) — the page renders only its count.
 *
 * `actor` is the seat that must act next (`null` at match over); `roundTricks` (the resolved
 * tricks of the round in progress, rolled into `history` when the round completes) is the
 * session's internal bookkeeping.
 * `bids` are the current round's bids in bidding order (REQ-010); `roundScores` is the
 * running points total (REQ-011); `difficulty` is the bots' policy (REQ-015/TASK-015).
 *
 * `rounds` is the match's round count (TASK-008 / REQ-001); it is optional for backward
 * compatibility with hand-built fixtures — read it through {@link matchRounds}, never directly.
 */
export interface MatchSession {
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  readonly round: number;
  /** The match's round count (TASK-008). Optional so older fixtures stay valid; use {@link matchRounds}. */
  readonly rounds?: number;
  readonly roundFirstLeader: PlayerId;
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly trick: Trick | null;
  readonly actor: PlayerId | null;
  readonly phase: Phase;
  readonly history: readonly Round[];
  readonly result: MatchResult | null;
  /**
   * Vestigial (RVW-807): since TASK-044/TASK-045 every round is dealt from a **freshly
   * shuffled full deck**, so the hand-off deck this field once carried is never read by the
   * engine or the view. It is kept optional only so recorded/legacy session JSON still
   * type-checks; new sessions omit it.
   * @deprecated unused — do not rely on it.
   */
  readonly deck?: readonly Card[];
  readonly roundTricks: readonly Trick[];
  readonly bids: readonly Bid[];
  readonly roundScores: Readonly<Record<PlayerId, number>>;
  readonly difficulty: Difficulty;
  /**
   * The numeric seed drawn for this match (TASK-044), used to derive a **fresh full-deck shuffle
   * for every round after the first**. A plain number, so the session stays JSON-serialisable
   * (the online room row persists it) and `structuredClone`-able; hand-built fixtures may omit
   * it, in which case later rounds deal from a fresh, unshuffled deck.
   */
  readonly roundSeed?: number;
}

/**
 * The match's round count (TASK-045): the stored `rounds`, or the full pyramid `2·M`.
 *
 * RVW-926/RVW-1007: typed on the STRUCTURAL shape it reads (`players` + the optional `rounds`),
 * not the full `MatchSession` — so the online view's `SessionView` (which carries `rounds` and is
 * not a `MatchSession`) consumes the SAME selector as the local page and the two cannot drift.
 */
export function matchRounds(session: { readonly players: readonly PlayerId[]; readonly rounds?: number }): number {
  return session.rounds ?? 2 * maxRounds(session.players.length);
}

/** The pyramid peak M for the table's size (TASK-045): `min(8, ⌊32/players⌋)`. */
export function peak(session: { readonly players: readonly PlayerId[] }): number {
  return maxRounds(session.players.length);
}

/**
 * The number of cards each seat is dealt in the **current** round (TASK-045): the pyramid value
 * for the round index. This is the `r` the bidding and trick rules use (counts/ranges/mean) —
 * the round *index* (`session.round`) is distinct from it (the peak appears twice).
 *
 * RVW-1007: the structural `{ players, round }` shape so the online `SessionView` (whose
 * `roundSize` the server computed from the same engine) consumes the SHARED selector.
 */
export function roundSize(session: { readonly players: readonly PlayerId[]; readonly round: number }): number {
  return pyramidRound(session.round, peak(session));
}

/** The public unseen set implied by a hand (REQ-006), optionally minus the already-played cards. */
function unseenFor(hand: readonly Card[], played: readonly Card[] = []): Card[] {
  const owned = new Set(hand.map(cardId));
  for (const card of played) owned.add(cardId(card));
  return createDeck().filter((candidate) => !owned.has(cardId(candidate)));
}

/**
 * Every card already laid down in the match — the completed rounds, the tricks resolved in
 * the round in progress, and the open trick's plays. It feeds the **harder** bot's unseen set
 * (TASK-015 / REQ-006): subtracting these sharpens the "beats the average" signal.
 */
export function playedCards(session: MatchSession): Card[] {
  const played: Card[] = [];
  for (const round of session.history) {
    for (const trick of round.tricks) for (const play of trick.plays) played.push(play.card);
  }
  for (const trick of session.roundTricks) for (const play of trick.plays) played.push(play.card);
  if (session.trick !== null) for (const play of session.trick.plays) played.push(play.card);
  return played;
}

/**
 * The unseen set the bot uses **for a given hand** in this session (REQ-006 / TASK-015): the 32
 * cards minus `hand` and — under the harder `advanced` difficulty — minus the cards already
 * played this match. The single home of the difficulty→unseen rule, shared by the bot's card
 * play (`botStep`), its bid (`botBid`) and the async LLM path's card view (`botDecisionView`,
 * RVW-802) — so `advanced` is honoured on every path, never only some of them.
 *
 * @param session the match (for the difficulty and the played cards).
 * @param hand the hand the bot is reasoning from (its own when playing, the visible hand when bidding).
 * @returns the public information the bot's decision is a function of.
 */
export function botUnseen(session: MatchSession, hand: readonly Card[]): Card[] {
  const full = unseenFor(hand);
  if (session.difficulty !== "advanced") return full;
  const playedIds = new Set(playedCards(session).map(cardId));
  const sharpened = full.filter((card) => !playedIds.has(cardId(card)));
  // RVW-850: over a full pyramid the play reuses a freshly shuffled deck every round, so the
  // match-wide played set eventually covers almost every card and the sharpened set can empty.
  // An empty set has no mean (RVW-071) and would make a leading bot throw (REQ-006 AC5) —
  // falling back to the unsharpened set keeps the match playable instead of crashing it.
  return sharpened.length > 0 ? sharpened : full;
}

/**
 * The blind-round rule (TASK-052 / REQ-020 / DES-025): a round is blind when it is the match's
 * **first** round (`roundIndex === 0`) or its **final deal** (`roundIndex === totalRounds − 1`),
 * using **0-based** round indices. The final deal mirrors round 1 (it is the pyramid's last,
 * 1-card round), which is why it follows the round-1 rule. In a blind round the player sees the
 * **opponents'** hands before bidding. The **single home** of the rule — the view reads it and
 * holds no rule of its own (REQ-007 AC6).
 *
 * @param roundIndex the round's 0-based index (`session.round − 1`).
 * @param totalRounds the match's round count (`matchRounds(session)`).
 * @returns true when the round is blind (round 1 or the final deal).
 */
export function isBlindRound(roundIndex: number, totalRounds: number): boolean {
  return roundIndex === 0 || roundIndex === totalRounds - 1;
}

/**
 * The hand a seat **sees** for its bid this round (TASK-035 / TASK-052 / REQ-020). In a
 * **blind round** (round 1 and the final deal — {@link isBlindRound}) every player bids from the
 * hand of the seat to their **left** (the revealed opponent hand); in the other rounds they bid
 * from their own hand.
 *
 * @param session the match.
 * @param seat the viewing seat.
 * @returns the seat's bidding hand (its left neighbour's in a blind round, else its own).
 */
export function visibleHandFor(session: MatchSession, seat: PlayerId): readonly Card[] {
  const blind = isBlindRound(session.round - 1, matchRounds(session));
  const shown = blind ? nextSeat(seat, session.players) : seat;
  return session.hands[shown] ?? [];
}

/** The hand the human seat sees this round (TASK-035) — the view's single source for the swap. */
export function visibleHand(session: MatchSession): readonly Card[] {
  return visibleHandFor(session, session.human);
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
export function isLeading(session: { readonly trick: Trick | null }): boolean {
  return session.trick === null || session.trick.winner !== undefined;
}

/**
 * The strongest card of the **open trick the acting seat is answering**, or `null` when there is
 * no open trick (a new trick is being led) or the trick is already resolved. The single home of
 * "the card to beat" — the play page reads it and hands it to the hand's advisory splitter
 * instead of re-deriving the strongest play itself (REQ-007 AC6 / TASK-062).
 */
// TASK-074 (RVW-926): typed on the STRUCTURAL shape it reads (the open `trick`), not the full
// `MatchSession` — so the online view (whose data is a `SessionView`, not a `MatchSession`) can
// consume the SAME selector as the local page and the hand splitter cannot drift between the two
// (REQ-016 AC6). It already did this for `finishedTricks` / `resolvedTrickNumber` / `botSeats`.
export function currentTrickBest(session: { readonly trick: Trick | null }): Card | null {
  const open = session.trick;
  if (open === null || open.winner !== undefined) return null;
  return strongestPlayed(open.plays);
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
 * (`null` before it has bid), the tricks it has taken in the round so far, and — ONLY once the
 * round is complete and scored — whether that is a **hit** (bid == tricks) or a **miss**. The
 * panel reads this so it renders the outcome without re-deriving the comparison itself
 * (REQ-007 AC6).
 *
 * TASK-068 / RVW-953: the engine scores a round ONLY at its boundary (session `scoreRound` on the
 * COMPLETE trick counts). While the round is IN PROGRESS the running tricks are still exposed
 * (`tricks`) but the outcome is **provisional**: `outcome` is `null` and `scored` is `false`, so
 * no view applies the `10 + tricks` hit bonus to a partial count (a seat whose running tricks
 * equal its bid mid-round is NOT yet a hit).
 */
export interface RoundResult {
  readonly bid: number | null;
  readonly tricks: number;
  /** `"hit"`/`"miss"` only for a COMPLETE, scored round; `null` before a bid or while in progress. */
  readonly outcome: "hit" | "miss" | null;
  /** True once the round is complete and scored (its bids/tricks read from `session.history`). */
  readonly scored: boolean;
}

/** The scored result rows for a round already stored in match history. */
export function roundResultsForRound(
  players: readonly PlayerId[],
  round: Round,
): Record<PlayerId, RoundResult> {
  const bidBySeat: Record<PlayerId, number | null> = {};
  const takenBySeat: Record<PlayerId, number> = {};
  for (const player of players) {
    bidBySeat[player] = null;
    takenBySeat[player] = 0;
  }
  for (const bid of round.bids) bidBySeat[bid.player] = bid.amount;
  for (const trick of round.tricks) {
    if (trick.winner !== undefined) takenBySeat[trick.winner] = (takenBySeat[trick.winner] ?? 0) + 1;
  }
  const results: Record<PlayerId, RoundResult> = {};
  for (const player of players) {
    const bid = bidBySeat[player] ?? null;
    const taken = takenBySeat[player] ?? 0;
    results[player] = {
      bid,
      tricks: taken,
      outcome: bid === null ? null : bid === taken ? "hit" : "miss",
      scored: true,
    };
  }
  return results;
}

/**
 * The **current round's** per-seat prediction outcome (REQ-014). The "current round" is the
 * round in progress; once it has been scored and rolled into `history` (the match's last round)
 * the round's own bids and tricks are read instead. A pure selector — the view derives no rule.
 *
 * TASK-068: the reported round is `scored` only when it is already in `session.history`. While it
 * is unscored the running `tricks` are exposed but `outcome` stays `null` (provisional) — the
 * view must never turn the partial count into a finished hit/miss.
 */
/**
 * The round number the view is DISPLAYING (RVW-1036). Mid-round it is the round in progress
 * (`session.round`); at a **round/match boundary** (`roundOver` / `matchOver`) the engine has
 * already advanced `session.round` to the NEXT, undealt round (or the match is finished), so the
 * round the player is looking at is the LAST completed one — the final `history` entry. Reading
 * `session.round` at those boundaries would name the wrong (empty) round.
 *
 * The single home of that resolution: `roundResults` (and the overlay's round label) read it, so
 * a completed round's bids/tricks are reported at its boundary too (its regression test is the
 * non-final-boundary case).
 */
export function displayedRound(session: {
  readonly round: number;
  readonly phase: Phase;
  readonly history: readonly Round[];
}): number {
  if (session.phase === "roundOver" || session.phase === "matchOver") {
    const lastRound = session.history[session.history.length - 1];
    if (lastRound !== undefined) return lastRound.number;
  }
  return session.round;
}

export function roundResults(session: MatchSession): Record<PlayerId, RoundResult> {
  // RVW-1036: at a boundary `session.round` is the NEXT round; display the just-completed round
  // (the last history entry) instead, so the overlay's sumup reads the CORRECT (scored) round.
  const shown = displayedRound(session);
  const scoredRound = session.history.find((round) => round.number === shown);
  if (scoredRound !== undefined) return roundResultsForRound(session.players, scoredRound);
  const bids = session.bids;
  const tricks = session.roundTricks;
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
      // TASK-068: a hit/miss is final ONLY for a scored round — never derived from a partial count.
      outcome: bid === null ? null : bid === taken ? "hit" : "miss",
      scored: false,
    };
  }
  return results;
}

/**
 * The round-level **complete/scored** flag for the round the view is DISPLAYING (RVW-1027).
 * Every seat's `RoundResult.scored` carries the same value — the round is scored as a whole — so
 * the view passes THIS single boolean to the sumup overlay instead of scanning the per-seat
 * results (`.some(...)`). It reads through {@link displayedRound}, so at a round/match boundary
 * it reports the just-completed round (the one the overlay shows), not the already-advanced
 * `session.round`.
 */
export function roundComplete(session: {
  readonly round: number;
  readonly phase: Phase;
  readonly history: readonly Round[];
}): boolean {
  const shown = displayedRound(session);
  return session.history.some((round) => round.number === shown);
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
export function lastResolvedTrick(session: {
  readonly trick: Trick | null;
  readonly roundTricks: readonly Trick[];
  readonly history: readonly Round[];
}): Trick | null {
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
 * @param difficulty the bots' policy (REQ-015/TASK-015; default `"expected"`).
 * @param rounds the requested number of **pyramid** rounds (TASK-008/TASK-045). Omitted → the
 *   full pyramid (`2·M`); otherwise clamped to `1..2·M` for a shorter match.
 * @returns a fresh, immutable `MatchSession` for round 1's bidding.
 * @throws {RuleError} when `playerCount` is outside 2..5, `human` is not a seat, or the
 *   difficulty is unknown.
 */
export function startMatch(
  rng: Rng,
  playerCount: number = MIN_PLAYERS,
  human: PlayerId = Player1,
  difficulty: Difficulty = "expected",
  rounds?: number,
): MatchSession {
  const players = seats(playerCount);
  if (!players.includes(human)) {
    throw new RuleError(`human "${human}" is not a seat of the table`);
  }
  if (difficulty !== "expected" && difficulty !== "simple" && difficulty !== "advanced") {
    throw new RuleError(`unknown bot difficulty "${difficulty}"`);
  }
  // TASK-045: the match plays a PYRAMID of rounds; `rounds` (optional) shortens it, clamped
  // to the full pyramid (2·M). Round 1 deals one card per seat.
  const totalRounds = rounds === undefined ? 2 * maxRounds(playerCount) : clampRounds(rounds, playerCount);
  const deck = shuffle(createDeck(), rng);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng, players);
  // TASK-044: draw a per-match seed so later rounds can reshuffle a FULL deck deterministically
  // and survive serialisation (it is a number, unlike the injected rng function).
  const roundSeed = Math.floor(rng() * 0x1_0000_0000) >>> 0;
  const round = 1;
  const firstRoundCards = pyramidRound(round, maxRounds(playerCount));
  const leader = roundFirstLeader(round, matchFirstLeader, players);
  const deal = dealRound(deck, firstRoundCards, players);
  const roundScores: Record<PlayerId, number> = {};
  for (const player of players) roundScores[player] = 0;
  return {
    players,
    human,
    round,
    rounds: totalRounds,
    roundFirstLeader: leader,
    hands: deal,
    trick: null,
    actor: biddingOrder(leader, players)[0],
    phase: "bidding",
    history: [],
    result: null,
    // RVW-807: `deck` is vestigial (a fresh deck is shuffled per round) — not populated.
    roundTricks: [],
    bids: [],
    roundScores,
    difficulty,
    roundSeed,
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
  // The single home of the difficulty→unseen rule (TASK-015 / REQ-006, RVW-802).
  const unseen = botUnseen(session, hand);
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
  // RVW-802: the LLM path must honour `advanced` exactly like the rule-based paths — route it
  // through the same `botUnseen`, not a bare `unseenFor(hand)`.
  const unseen = botUnseen(session, hand);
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
  // TASK-035 / TASK-052 / REQ-020: in a blind round (round 1 and the final deal) the bot bids
  // from the hand it SEES — its left neighbour's. Its card play still uses its own hand (it must
  // play a legal card).
  const hand = visibleHandFor(session, actor);
  const isLast = isLastBidder(session, actor);
  // The single home of the difficulty→unseen rule (RVW-802).
  const unseen = botUnseen(session, hand);
  const amount = decideBid({
    hand,
    unseen,
    r: roundSize(session),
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
  validateBid(roundSize(session), session.bids, amount, isLast);
  const bids = [...session.bids, { player: actor, amount }];
  if (bids.length === session.players.length) {
    // bidding is done: the round's first leader opens the play, on a clear table
    const leader = session.roundFirstLeader;
    return { ...session, bids, trick: null, actor: leader, phase: turnPhaseFor(leader, session) };
  }
  const order = biddingOrder(session.roundFirstLeader, session.players);
  const next = order[bids.length];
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
  const open = session.trick;
  if (open === null) {
    // `isLeading` already guaranteed a trick is open — keep the type honest instead of an
    // unchecked non-null assertion (RVW-045).
    throw new RuleError("cannot answer a trick that is not open");
  }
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

  if (roundTricks.length < roundSize(session)) {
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

  if (session.round === matchRounds(session)) {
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

  // deal the next round from a **freshly shuffled full deck** (TASK-044): the deck no longer
  // depletes across a match, so a later round always draws its pyramid card count per seat from
  // all 32 cards (TASK-045). Its first leader ROTATES around the table (REQ-005 AC2).
  const nextRound = session.round + 1;
  const nextCards = pyramidRound(nextRound, peak(session));
  const nextFirstLeader = nextSeat(session.roundFirstLeader, session.players);
  // A reloaded/hand-built session has no seed; a fresh, unshuffled deck keeps the deal valid.
  const freshDeck =
    session.roundSeed === undefined
      ? createDeck()
      : shuffle(createDeck(), createRng((session.roundSeed + nextRound) >>> 0));
  const deal = dealRound(freshDeck, nextCards, session.players);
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
    actor: biddingOrder(nextFirstLeader, session.players)[0],
    phase: "roundOver",
    // RVW-807: `deck` is vestigial — not populated.
  };
}
