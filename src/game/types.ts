// Core domain types for the rules engine (framework-free — DEC-001 / DES-001).
// The module is pure TypeScript: no React, no DOM, no network, no storage.

/** The four suits. Rank order is H < D < S < C (see SUIT_RANK). */
export type Suit = "H" | "D" | "S" | "C";

/**
 * A card rank on the common 32-card deck (DEC-027 / DES-013): a numeric rank 7..14 where
 * 10=10, J=11, Q=12, K=13, A=14. It replaces the old abstract value 1..8. The comparison
 * rule is unchanged — rank first, then suit rank (DES-003) — and the arithmetic (the bot's
 * mean) stays numeric.
 */
export type Rank = 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

/** A card is compared by rank first, then by suit rank (DES-003 / DEC-027). */
export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

/**
 * A player is identified by a stable **alias** (DEC-008, DEC-009). Keeping the alias a
 * plain string — rather than a closed union — is what leaves the rules engine open to
 * more players later (`Player3`…`PlayerN`) without changing the trick-resolution
 * signatures.
 */
export type PlayerId = string;

/**
 * The player aliases of the duel (DEC-009): role-agnostic — an alias says nothing about
 * bot vs human. A later feature maps chosen display names onto these stable aliases; the
 * alias stays the internal identity. Pass these constants, not bare literals.
 */
export const Player1: PlayerId = "Player1";
export const Player2: PlayerId = "Player2";

/**
 * The two sides of the duel, in a fixed order (DEC-009). This is the **single source of
 * truth** for the players of the game: `match.ts` and `scoring.ts` import it rather than
 * each re-declaring the pair, and {@link otherPlayer} walks it (RVW-028).
 */
export const DUEL: readonly PlayerId[] = [Player1, Player2];

/** An injected random source returning a number in [0, 1) (DES-002). */
export type Rng = () => number;

/** One round's hands, keyed by player alias, plus the cards left in the deck. */
export interface Deal {
  Player1: Card[];
  Player2: Card[];
  remaining: Card[];
}

/**
 * One trick, played sequentially: the leader plays `leaderCard`, the opponent
 * answers with `followerCard` after seeing it, and `winner` records who took it
 * (set once the trick is resolved). `winner` is absent while the trick is open.
 */
export interface Trick {
  leader: PlayerId;
  leaderCard: Card;
  followerCard?: Card;
  winner?: PlayerId;
}

/** One finished round: its number (1..3), its tricks, and who won it (or `draw`). */
export interface Round {
  number: 1 | 2 | 3;
  tricks: Trick[];
  winner: PlayerId | "draw";
}

/** The state of a match in progress: the deck, the current round, the finished rounds. */
export interface MatchState {
  deck: Card[];
  round: number;
  history: Round[];
}

/** The full result of a match: rounds won, tricks won, and the overall outcome. */
export interface MatchResult {
  roundsWon: Record<PlayerId, number>;
  tricksWon: Record<PlayerId, number>;
  result: PlayerId | "draw";
}

export const SUITS: readonly Suit[] = ["H", "D", "S", "C"];

/** The eight ranks of the common deck, low to high (DEC-027). */
export const RANKS: readonly Rank[] = [7, 8, 9, 10, 11, 12, 13, 14];

/** Suit rank: hearts 1 < diamonds 2 < spades 3 < clubs 4 (DES-003). */
export const SUIT_RANK: Readonly<Record<Suit, number>> = { H: 1, D: 2, S: 3, C: 4 };

/** 32 distinct cards = 4 suits × 8 ranks. */
export const DECK_SIZE = SUITS.length * RANKS.length;

/** A match is three rounds (round r deals r cards to each player). */
export const ROUNDS = 3;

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
 * The display label of a rank — `"7"`, `"8"`, `"9"`, `"10"`, `"J"`, `"Q"`, `"K"`, `"A"`
 * (DEC-027). The function is the single home of the rank→label mapping, so card ids and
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
 * The other side of the duel: the follower of a trick, the non-leading player of
 * round 2, etc. The duel has exactly two sides today (DEC-009 keeps the aliases open
 * to `PlayerN`); an unknown alias is a caller error.
 *
 * @param alias a known player alias.
 * @returns the other player's alias (`Player2` when given `Player1`, and vice versa).
 * @throws {RuleError} when `alias` is not one of the two known aliases.
 */
export function otherPlayer(alias: PlayerId): PlayerId {
  const index = DUEL.indexOf(alias);
  if (index === -1) {
    throw new RuleError(`unknown player alias "${alias}": the duel has two sides today`);
  }
  return DUEL[(index + 1) % DUEL.length]!;
}
