// Core domain types for the rules engine (framework-free — DEC-001 / DES-001).
// The module is pure TypeScript: no React, no DOM, no network, no storage.

/** The four suits. Rank order is H < D < S < C (see SUIT_RANK). */
export type Suit = "H" | "D" | "S" | "C";

/** A card value, 1..8. */
export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** A card is compared by value first, then by suit rank (DES-003). */
export interface Card {
  readonly suit: Suit;
  readonly value: CardValue;
}

/**
 * A player is identified by a stable **alias** (DEC-008). Keeping the alias a plain
 * string — rather than a closed union — is what leaves the rules engine open to more
 * players later without changing the trick-resolution signatures.
 */
export type PlayerId = string;

/** The two concrete sides of the duel. */
export type Player = "human" | "bot";

/** The player aliases of the duel (DEC-008). Pass these, not bare literals. */
export const HUMAN: Player = "human";
export const BOT: Player = "bot";

/** An injected random source returning a number in [0, 1) (DES-002). */
export type Rng = () => number;

/** One round's hands plus the cards left in the deck. */
export interface Deal {
  human: Card[];
  bot: Card[];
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
export const VALUES: readonly CardValue[] = [1, 2, 3, 4, 5, 6, 7, 8];

/** Suit rank: hearts 1 < diamonds 2 < spades 3 < clubs 4 (DES-003). */
export const SUIT_RANK: Readonly<Record<Suit, number>> = { H: 1, D: 2, S: 3, C: 4 };

/** 32 distinct cards = 4 suits × 8 values. */
export const DECK_SIZE = SUITS.length * VALUES.length;

/** A match is three rounds (round r deals r cards to each player). */
export const ROUNDS = 3;

/** The unique id of a card, e.g. `"7H"` (value then suit, DEC-003). */
export function cardId(card: Card): string {
  return `${card.value}${card.suit}`;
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
 * round 2, etc. The duel has exactly two sides today (DEC-008 keeps aliases open);
 * an unknown alias is a caller error.
 *
 * @param alias a known player alias.
 * @returns the other player's alias.
 * @throws {RuleError} when `alias` is not one of the two known aliases.
 */
export function otherPlayer(alias: PlayerId): PlayerId {
  if (alias === HUMAN) return BOT;
  if (alias === BOT) return HUMAN;
  throw new RuleError(`unknown player alias "${alias}": the duel has two sides today`);
}
