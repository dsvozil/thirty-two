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
  /**
   * The SELECTION cue drawn INSIDE a chosen card (an inset ring) — the deliberate
   * "this card is chosen" state, not the focus ring (RVW-110). The browser's default
   * focus OUTLINE is a user-agent style and is intentionally NOT tokenised (DES-008/DEC-018).
   */
  selectionRing: "#1d4ed8",
  /**
   * The dimmed surface of a disabled hand card (RVW-109). Only the SURFACE dims — the label
   * keeps `colors.text`; dimming the text with opacity dropped it below 4.5:1.
   */
  disabledSurface: "#ececef",
  /** The face-down bot card's diagonal pattern: the two stripe colours. */
  botPatternLight: "#c9c9cf",
  botPatternDark: "#8f8f96",
} as const;

export type ThemeColors = typeof colors;
