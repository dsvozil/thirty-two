// Deck creation, shuffling and dealing (REQ-001 / TASK-001).
// Pure functions: inputs are never mutated, outputs are new values (DES-001).
import { RANKS, ROUNDS, RuleError, SUITS, type Card, type Deal, type Rng } from "./types";

/**
 * Build the 32 distinct cards of the common deck: every (suit, rank) pair, suit-major,
 * over the ranks 7..14 (DEC-027).
 * @returns a fresh array of the 32 cards of the deck.
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

/**
 * Fisher–Yates shuffle with a uniform index (`floor(rng() * (i + 1))`).
 * Bias-free (DES-002), and deterministic for a given `rng` sequence.
 * @param deck the cards to shuffle (not modified).
 * @param rng injected random source in [0, 1).
 * @returns a new array holding the same cards in a shuffled order.
 */
export function shuffle(deck: readonly Card[], rng: Rng): Card[] {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const card = out[i]!;
    out[i] = out[j]!;
    out[j] = card;
  }
  return out;
}

/**
 * Deal one round: `round` cards to `Player1`, the next `round` to `Player2`,
 * the rest stay in the deck. Round r has r tricks, so it deals r cards each.
 * @param deck the current deck order (not modified).
 * @param round the round number, 1..3.
 * @throws {RuleError} if `round` is not an integer in 1..3, or the deck is short.
 */
export function dealRound(deck: readonly Card[], round: number): Deal {
  if (!Number.isInteger(round) || round < 1 || round > ROUNDS) {
    throw new RuleError(`round must be an integer in 1..${ROUNDS}, got ${round}`);
  }
  const needed = round * 2;
  if (deck.length < needed) {
    throw new RuleError(
      `deck exhausted: round ${round} needs ${needed} cards, only ${deck.length} available`,
    );
  }
  return {
    Player1: deck.slice(0, round),
    Player2: deck.slice(round, needed),
    remaining: deck.slice(needed),
  };
}
