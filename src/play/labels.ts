// Card and seat presentation helpers for the play page (view-only — no rule logic,
// REQ-007 AC6). The engine identifies a card by rank + suit letter (`7H`, `JH`, `AH`) and a
// seat by its `PlayerN` alias; the page shows the rank label + suit symbol (`7♥`, `J♥`) and
// labels the human seat "You" (RVW-408).
import { rankLabel, type Card, type PlayerId, type Suit } from "../game";

const SUIT_SYMBOL: Record<Suit, string> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** A card's human/accessible label, e.g. `7♥` (rank label then suit symbol). */
export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}

/** A seat's display name: the human is `"You"`, every bot seat is its alias (`Player2`…). */
export function seatName(player: PlayerId, human: PlayerId): string {
  return player === human ? "You" : player;
}
