// Card and seat presentation helpers for the play page (view-only — no rule logic,
// REQ-007 AC6). The engine identifies a card by rank + suit letter (`7H`, `JH`, `AH`) and a
// seat by its `PlayerN` alias; the page shows the rank label + suit symbol (`7♥`, `J♥`) and
// labels the human seat "You" (RVW-408).
import { rankLabel, type Card, type PlayerId, type Suit } from "../game";

const SUIT_SYMBOL: Record<Suit, string> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** A suit's glyph, e.g. `H` → `♥` (TASK-067 — shared by the plain label and the coloured one). */
export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOL[suit];
}

/** A card's human/accessible label, e.g. `7♥` (rank label then suit symbol). */
export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${suitSymbol(card.suit)}`;
}

/**
 * A seat's display name (REQ-005 / DEC-009 / TASK-011): a chosen display name when one is set
 * (`names[player]`, the human's own name), otherwise the human is `"You"` and every other seat
 * its engine alias (`Player2`…). The engine alias stays internal to the rules — names are a
 * view-only layer on top (DEC-009), so this helper is the only place the mapping happens.
 */
export function seatName(
  player: PlayerId,
  human: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string {
  const chosen = names?.[player];
  if (chosen !== undefined && chosen.trim() !== "") return chosen;
  return player === human ? "You" : player;
}
