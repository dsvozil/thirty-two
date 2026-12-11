// Deck creation, shuffling and dealing (REQ-001 / TASK-001, generalised to N players in
// TASK-025 / DEC-028). Pure functions: inputs are never mutated, outputs are new values
// (DES-001).
import { RANKS, ROUNDS, RuleError, SUITS, type Card, type Deal, type PlayerId, type Rng } from "./types.js";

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
 * Deal one round: `round` cards to **each** seat, in seat order (DEC-028). Round r has r
 * tricks, so it deals r cards per player; the caller's deck shrinks by `round * players.length`.
 *
 * @param deck the current deck order (not modified).
 * @param round the round number, 1..3.
 * @param players the table's seats, in seat order (2–5).
 * @throws {RuleError} if `round` is not an integer in 1..3, `players` is empty, or the deck is short.
 */
export function dealRound(deck: readonly Card[], round: number, players: readonly PlayerId[]): Deal {
  if (!Number.isInteger(round) || round < 1 || round > ROUNDS) {
    throw new RuleError(`round must be an integer in 1..${ROUNDS}, got ${round}`);
  }
  if (players.length === 0) {
    throw new RuleError("cannot deal a round to an empty table");
  }
  if (new Set(players).size !== players.length) {
    throw new RuleError("cannot deal a round to a table with duplicate seats");
  }
  const needed = round * players.length;
  if (deck.length < needed) {
    throw new RuleError(
      `deck exhausted: round ${round} needs ${needed} cards, only ${deck.length} available`,
    );
  }
  const deal: Deal = {};
  for (let seat = 0; seat < players.length; seat++) {
    deal[players[seat]!] = deck.slice(seat * round, (seat + 1) * round);
  }
  return deal;
}
