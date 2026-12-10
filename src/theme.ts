// The play page's declared colour tokens (DES-009). Extracting the colours here — rather
// than inlining hex in the components — gives the REQ-103 contrast unit test (TST-038) a
// single artefact to read.
//
// The card border must clear WCAG non-text contrast (1.4.11, >= 3:1) against **both**
// surfaces a played card touches: the page background AND the table surface (RVW-101 —
// the mockup's #949494 was 3.03:1 on white but only 2.76:1 on the #f4f4f5 table).
export const colors = {
  /** The page background (behind the header, hand and the bot's cards). */
  background: "#ffffff",
  /** Body / UI text on the page background. */
  text: "#1a1a1a",
  /** The table surface a played card sits on. */
  tableSurface: "#f4f4f5",
  /** A card's face (the human's cards and the table cards). */
  cardFace: "#ffffff",
  /** A card's border — >= 3:1 on the page background AND on the table surface. */
  cardBorder: "#8a8a8a",
  /** The keyboard focus ring — independent of the selection cue (RVW-013/105). */
  focusRing: "#1d4ed8",
  /** The face-down bot card's diagonal pattern: the two stripe colours. */
  botPatternLight: "#c9c9cf",
  botPatternDark: "#8f8f96",
} as const;

export type ThemeColors = typeof colors;
