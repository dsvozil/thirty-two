// Core domain types for the rules engine (framework-free — DEC-001 / DES-001).
// The module is pure TypeScript: no React, no DOM, no network, no storage.
//
// Sprint 5 (DEC-028 / DES-014): the engine generalises **in place** to 2–5 players. The
// player aliases stay role-agnostic (`Player1`…`Player5`), a deal becomes a per-seat map,
// and a trick records the played cards in turn order.

/** The four suits. Strength order is D < H < S < C (see SUIT_RANK). */
export type Suit = "D" | "H" | "S" | "C";

/**
 * The common deck's numeric rank remains its label value (10=10, J=11, Q=12, K=13, A=14),
 * while card strength order is defined separately by `RANK_STRENGTH`.
 */
export type Rank = 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

/** A card is compared by rank first, then by suit rank (DES-003 / DEC-027). */
export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

/**
 * A player is identified by a stable **alias** (DEC-008, DEC-009). The alias is a plain
 * string so the rules engine generalises to 2–5 players (DEC-028) without changing the
 * trick-resolution signatures; the closed set of aliases is the table below.
 */
export type PlayerId = string;

/**
 * The player aliases of a match (DEC-009 / DEC-028): role-agnostic — an alias says nothing
 * about bot vs human. A match uses the first N of these, in seat order. Pass these constants,
 * not bare literals.
 */
export const Player1: PlayerId = "Player1";
export const Player2: PlayerId = "Player2";
export const Player3: PlayerId = "Player3";
export const Player4: PlayerId = "Player4";
export const Player5: PlayerId = "Player5";

/**
 * Every seat of a table, in fixed seat order (DEC-028). This is the **single source of
 * truth** for the players of the game: the engine and the scoring import it rather than
 * each re-declaring a list, and {@link seats} slices it to a match's player count.
 */
export const PLAYERS: readonly PlayerId[] = [Player1, Player2, Player3, Player4, Player5];

/** A match may have 2 to 5 players (REQ-012). */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

/**
 * The seats of a match of `playerCount` players, in seat order (`Player1`…`PlayerN`).
 *
 * @param playerCount the number of players, an integer in {@link MIN_PLAYERS}..{@link MAX_PLAYERS}.
 * @returns a fresh array of the match's player aliases.
 * @throws {RuleError} when `playerCount` is not an integer in 2..5.
 */
export function seats(playerCount: number): PlayerId[] {
  if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new RuleError(
      `player count must be an integer in ${MIN_PLAYERS}..${MAX_PLAYERS}, got ${playerCount}`,
    );
  }
  return PLAYERS.slice(0, playerCount);
}

/** An injected random source returning a number in [0, 1) (DES-002). */
export type Rng = () => number;

/**
 * One round's hands: a **per-seat map** (DEC-028), keyed by player alias. The cards left in
 * the deck are not part of the deal — a caller advances the deck by `round * playerCount`
 * cards (each seat receives exactly `round` cards).
 */
export type Deal = Record<PlayerId, readonly Card[]>;

/** One card played to a trick, and who played it (in turn order — DEC-028). */
export interface TrickPlay {
  readonly player: PlayerId;
  readonly card: Card;
}

/**
 * One trick, played sequentially in turn order (DEC-028): `plays` records each player's card
 * as it is laid down after seeing the cards already played, and `winner` records who took it
 * (set once the trick is resolved, i.e. after every player has played). `winner` is absent
 * while the trick is open.
 */
export interface Trick {
  leader: PlayerId;
  plays: TrickPlay[];
  winner?: PlayerId;
}

/**
 * One finished round: its number (1..`rounds`, default 1..3), its tricks, its bids, and its
 * points. The number is a plain integer (not the former `1|2|3` union) so a match's round
 * count is configurable (TASK-008 / REQ-001): the deal and the scoring follow `rounds`.
 */
export interface Round {
  number: number;
  tricks: Trick[];
  /** This round's bids, in bidding order (REQ-010). */
  bids: Bid[];
  /** This round's points per seat — a hit (bid == tricks) is 10 + tricks, a miss is tricks. */
  scores: Record<PlayerId, number>;
}

/** The state of a match in progress: the deck, the current round, the finished rounds. */
export interface MatchState {
  deck: Card[];
  round: number;
  history: Round[];
}

/**
 * One player's round prediction (REQ-010 / DEC-029): the number of tricks the player bid,
 * an integer 0..r (r = the round's tricks). The bids of a round are recorded in bidding
 * order (the leader bids last) and are public once placed.
 */
export interface Bid {
  readonly player: PlayerId;
  readonly amount: number;
}

/**
 * The difficulty of the bots (REQ-015 / DEC-030, extended by TASK-015 / REQ-006):
 * - `expected` — bids the count of its cards whose rank strength strictly beats the unseen mean;
 * - `simple`   — bids the fixed ⌊r/2⌋;
 * - `advanced` — the **harder** bot: like `expected`, but its *unseen* set also excludes the
 *   cards already played this match, so its average (and thus its bid and lead) is sharper.
 * The player selects it in the menu; every policy is deterministic (REQ-006).
 */
export type Difficulty = "expected" | "simple" | "advanced";

/**
 * The full result of a match.
 *
 * Sprint 5 (DEC-029 / REQ-011): scored by **points** — a player bids *b* and takes *t*
 * tricks; a hit (*b* = *t*) scores 10 + *t*, a miss scores *t*. The match is won by the
 * most points; among players tied on points, the most total tricks wins; if still tied,
 * those players draw. (The transitional most-tricks result of TASK-025 is gone.)
 */
export interface MatchResult {
  points: Record<PlayerId, number>;
  tricksWon: Record<PlayerId, number>;
  result: PlayerId | "draw";
}

export const SUITS: readonly Suit[] = ["D", "H", "S", "C"];

/** The eight ranks of the common deck, low to high. */
export const RANKS: readonly Rank[] = [7, 8, 9, 11, 12, 13, 10, 14];

/** Rank strength: 7 < 8 < 9 < J < Q < K < 10 < A. */
export const RANK_STRENGTH: Readonly<Record<Rank, number>> = {
  7: 1,
  8: 2,
  9: 3,
  10: 7,
  11: 4,
  12: 5,
  13: 6,
  14: 8,
};

/** Suit strength: diamonds 1 < hearts 2 < spades 3 < clubs 4. */
export const SUIT_RANK: Readonly<Record<Suit, number>> = { D: 1, H: 2, S: 3, C: 4 };

/** 32 distinct cards = 4 suits × 8 ranks. */
export const DECK_SIZE = SUITS.length * RANKS.length;

/**
 * The **default** number of rounds a match plays: 3 (round r deals r cards to each player).
 * A match's round count is configurable (TASK-008 / TASK-042) — {@link maxRounds} bounds it by
 * the per-round deck capacity and the 8-round ceiling; `startMatch` and `playMatch` take it.
 */
export const DEFAULT_ROUNDS = 3;

/**
 * The former fixed round count, kept as an alias of {@link DEFAULT_ROUNDS} (TASK-008): the
 * engine no longer hard-codes it, but existing callers/tests read `ROUNDS` as "the default".
 */
export const ROUNDS = DEFAULT_ROUNDS;

/**
 * The ceiling on the **pyramid peak** (TASK-045): the largest per-round card count a match may
 * reach. The peak is further bounded by the per-round deck capacity.
 */
export const MAX_ROUNDS = 8;

/**
 * The maximum **per-round card count** — the pyramid peak M — for a table of `playerCount`
 * players (TASK-044 / TASK-045): the smaller of {@link MAX_ROUNDS} (8) and the per-round deck
 * capacity `⌊DECK_SIZE / playerCount⌋`, since round r deals `r · playerCount` cards from a
 * **freshly shuffled full deck**.
 *
 * Examples: 2 players → 8, 3 → 8, 4 → 8, **5 → 6** (round 7 would need 35 > 32 cards).
 *
 * @param playerCount the number of players, an integer in {@link MIN_PLAYERS}..{@link MAX_PLAYERS}.
 * @returns the pyramid peak M (≤ 8).
 * @throws {RuleError} when `playerCount` is not an integer in 2..5.
 */
export function maxRounds(playerCount: number): number {
  if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new RuleError(
      `player count must be an integer in ${MIN_PLAYERS}..${MAX_PLAYERS}, got ${playerCount}`,
    );
  }
  return Math.min(MAX_ROUNDS, Math.floor(DECK_SIZE / playerCount));
}

/** The number of rounds in a full **pyramid** with peak `peak` (TASK-045): `2 · peak`. */
export function pyramidLength(peak: number): number {
  return 2 * peak;
}

/**
 * The card count of **pyramid round** `index` (TASK-045): the sequence ascends `1..peak`, then
 * descends `peak..1` — the peak appearing **twice**. So `index ∈ 1..2·peak`, and e.g. peak 8 is
 * `1,2,3,4,5,6,7,8,8,7,6,5,4,3,2,1`.
 *
 * @param index the 1-based round index, in `1..2·peak`.
 * @param peak the pyramid peak M.
 * @returns the number of cards dealt to each seat this round.
 * @throws {RuleError} when `index` is not an integer in `1..2·peak`.
 */
export function pyramidRound(index: number, peak: number): number {
  if (!Number.isInteger(index) || index < 1 || index > 2 * peak) {
    throw new RuleError(`pyramid round index must be an integer in 1..${2 * peak}, got ${index}`);
  }
  return index <= peak ? index : 2 * peak - index + 1;
}

/** The number of rounds a full match of `playerCount` plays (TASK-045): `2 · M`. */
export function matchRoundCount(playerCount: number): number {
  return pyramidLength(maxRounds(playerCount));
}

/**
 * The match's **actual** round count (TASK-045): the requested pyramid length clamped to
 * `1..matchRoundCount(playerCount)`. A caller may ask for a shorter match (TASK-008); the
 * default (`undefined`) plays the whole pyramid. Examples: 2/3/4 players → 16, 5 players → 12.
 *
 * @param requested the requested round count (clamped, not rejected).
 * @param playerCount the number of players (2–5).
 * @returns the round count the match will actually play.
 * @throws {RuleError} when `playerCount` is out of range (via {@link maxRounds}).
 */
export function clampRounds(requested: number, playerCount: number): number {
  const limit = matchRoundCount(playerCount);
  return Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), limit)
    : 1;
}

/** The display label of each rank (DEC-027 / DES-013). */
const RANK_LABELS: Readonly<Record<Rank, string>> = {
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};

/**
 * The display label of a rank, independent of strength order. The function is the single home
 * of the rank→label mapping, so card ids and
 * the card faces agree. The rendering is text only — no card asset or font (DEC-018/027).
 *
 * @param rank a rank of the common deck (7..14).
 * @returns the rank's display label.
 */
export function rankLabel(rank: Rank): string {
  return RANK_LABELS[rank];
}

/** The unique id of a card, e.g. `"7H"` (rank label then suit, DEC-003 / DEC-027). */
export function cardId(card: Card): string {
  return `${rankLabel(card.rank)}${card.suit}`;
}

/**
 * Thrown when a rule function is called with an invalid input at its boundary
 * (e.g. a round outside 1..3, or an exhausted deck) — see RVW-011.
 */
export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleError";
  }
}

/**
 * The seat after `player` around the table (DEC-028) — the follower of a trick, the next
 * round's leader, etc. Wraps from the last seat back to the first.
 *
 * @param player a seat of the table.
 * @param players the table's seats, in seat order.
 * @returns the next seat, wrapping around.
 * @throws {RuleError} when `players` is empty or `player` is not a seat of the table.
 */
export function nextSeat(player: PlayerId, players: readonly PlayerId[]): PlayerId {
  if (players.length === 0) {
    throw new RuleError("cannot take the next seat of an empty table");
  }
  const index = players.indexOf(player);
  if (index === -1) {
    throw new RuleError(`unknown player alias "${player}": not a seat of the table`);
  }
  return players[(index + 1) % players.length];
}
