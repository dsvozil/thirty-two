import type { CSSProperties } from "react";
import { colors } from "../theme";

/**
 * The shared card-face box (RVW-123): the size, centring, type scale and border common to the
 * hand cards, the table slots and the face-down bot cards. Each caller adds its own background
 * (the face colour, the dimmed/selection states), so the shape lives in one place instead of
 * being copied across the three components and silently drifting apart.
 */
export const cardFace: CSSProperties = {
  width: 64,
  height: 92,
  display: "grid",
  placeItems: "center",
  fontSize: "1.4rem",
  borderRadius: 8,
  border: `1px solid ${colors.cardBorder}`,
  color: colors.text,
};
