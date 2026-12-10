// Card presentation helpers for the play page (view-only — no rule logic, REQ-007 AC5).
// The engine identifies a card by value + suit letter (`7H`); the page shows the suit
// symbol (`7♥`), the accessible name DES-008 pins.
import type { Card, Suit } from "../game";

const SUIT_SYMBOL: Record<Suit, string> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** The symbol of a suit: hearts ♥, diamonds ♦, spades ♠, clubs ♣. */
export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOL[suit];
}

/** A card's human/accessible label, e.g. `7♥` (value then suit symbol). */
export function cardLabel(card: Card): string {
  return `${card.value}${SUIT_SYMBOL[card.suit]}`;
}
