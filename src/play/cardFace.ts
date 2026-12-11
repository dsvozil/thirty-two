import type { CSSProperties } from "react";
import type { Suit } from "../game";
import { cardColor, colors } from "../theme";

/**
 * The shared card-face box (RVW-123): the size, centring, type scale and border common to the
 * hand cards, the table slots and the face-down bot cards. Each caller adds its own background
 * (the face colour, the dimmed/selection states), so the shape lives in one place instead of
 * being copied across the components and silently drifting apart.
 *
 * The text colour is the ONE suit→colour decision from `theme.cardColor` (TASK-061 / REQ-007):
 * hearts and diamonds render red, clubs and spades keep the dark text colour. Every card face is
 * rendered through this function, so the mapping is never duplicated.
 */
export function cardFace(suit?: Suit): CSSProperties {
  return {
    width: 64,
    height: 92,
    display: "grid",
    placeItems: "center",
    fontSize: "1.4rem",
    borderRadius: 8,
    border: `1px solid ${colors.cardBorder}`,
    // RVW-943: with no suit (an empty slot / a caller with no card), the label keeps the dark
    // text colour. Previously the param defaulted to the real suit "C" as a "no suit" sentinel.
    color: suit === undefined ? colors.text : cardColor(suit),
  };
}
