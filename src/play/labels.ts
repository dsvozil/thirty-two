// Card presentation helpers for the play page (view-only — no rule logic, REQ-007 AC5).
// The engine identifies a card by rank + suit letter (`7H`, `JH`, `AH`); the page shows
// the rank label and the suit symbol (`7♥`, `J♥`, `A♥`), the accessible name DES-008 pins.
import { rankLabel, type Card, type Suit } from "../game";

const SUIT_SYMBOL: Record<Suit, string> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** A card's human/accessible label, e.g. `7♥` (rank label then suit symbol). */
export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}
