// The play page's declared colour tokens (DES-009). Extracting the colours here — rather
// than inlining hex in the components — gives the REQ-103 contrast unit test (TST-038) a
// single artefact to read.
//
// The card border must clear WCAG non-text contrast (1.4.11, >= 3:1) against **both**
// surfaces a played card touches: the page background AND the table surface (RVW-101 —
// the mockup's #949494 was 3.03:1 on white but only 2.76:1 on the #f4f4f5 table).
import type { Suit } from "./game";

export const colors = {
  /** The page background (behind the header, hand and the bot's cards). */
  background: "#ffffff",
  /** Body / UI text on the page background. */
  text: "#1a1a1a",
  /** The table surface a played card sits on. */
  tableSurface: "#f4f4f5",
  /** A card's face (the human's cards and the table cards). */
  cardFace: "#ffffff",
  /**
   * The card face's **red** text — hearts and diamonds (TASK-061 / REQ-007). Clears 4.5:1 on
   * the card face and on every pale seat tint (TST-038). The suit **glyph** stays the
   * non-colour cue (REQ-103 — never colour alone).
   */
  cardRed: "#b3261e",
  /** A card's border — >= 3:1 on the page background AND on the table surface. */
  cardBorder: "#8a8a8a",
  /**
   * The SELECTION cue drawn INSIDE a chosen card (an inset ring) — the deliberate
   * "this card is chosen" state, not the focus ring (RVW-110). The browser's default
   * focus OUTLINE is a user-agent style and is intentionally NOT tokenised (DES-008/DEC-018).
   */
  selectionRing: "#1d4ed8",
  /** The filled round-leader marker (yellow with a dark outline in the seat pane). */
  roundLeader: "#facc15",
  /**
   * The dimmed surface of a disabled hand card (RVW-109). Only the SURFACE dims — the label
   * keeps `colors.text`; dimming the text with opacity dropped it below 4.5:1.
   */
  disabledSurface: "#ececef",
  /** The face-down bot card's diagonal pattern: the two stripe colours. */
  botPatternLight: "#c9c9cf",
  botPatternDark: "#8f8f96",
  /**
   * The modal overlay's scrim — the dim laid over the board behind a dialog (RVW-155).
   * Stored as a colour plus an opacity so TST-055 can composite it over the board.
   */
  scrim: "#000000",
  /** The scrim's opacity over the board. */
  scrimAlpha: 0.45,
  /** The dialog panel surface the menu and the help screen sit on (RVW-155). */
  dialogSurface: "#ffffff",
  /** The dialog panel / overlay control boundary — >= 3:1 on the dialog surface. */
  dialogBorder: "#8a8a8a",
  /**
   * The compact pane's **bid value** (REQ-007 AC10, TASK-055) — the preview's blue. The pane
   * sits on the card face, so the value clears 4.5:1 there (TST-038).
   */
  bid: "#1a5fb4",
  /**
   * The compact pane's **tricks value** on a HIT (tricks === bid) — green (REQ-007 AC10).
   * TASK-076: darkened from #1a7f37 so the green clears 4.5:1 on EVERY seat tint the pane's
   * background can take (the old green was 4.32:1 on the violet tint — below WCAG AA). Verified
   * by TST-038 (pane tricks-hit on seat tint 1..5) and TST-132.
   */
  trickHit: "#18742f",
  /**
   * The compact pane's **tricks value** on a MISS (tricks !== bid) — red (REQ-007 AC10). The
   * numeric values stay the non-colour cue (REQ-103 — never colour alone).
   */
  trickMiss: "#b3261e",
  /**
   * The bid-vs-max badge (REQ-010 AC7 / TASK-060) — the running total of the round's bids
   * against its cards *r*. A blue **"+"** badge when below *r*, a red **"−"** badge when
   * above (the equal case is unreachable — the no-total-hits rule, REQ-010 AC3), so the
   * **sign** is the non-colour cue (REQ-103); the colour is secondary. Each foreground
   * clears 4.5:1 on its surface and the border reuses the foreground (>= 3:1, TST-038).
   */
  bidBelowSurface: "#e8f0fe",
  bidBelowText: "#1a5fb4",
  bidAboveSurface: "#fdeaea",
  bidAboveText: "#b3261e",
} as const;

/**
 * The ONE suit→colour decision for a card face (TASK-061 / REQ-007): **hearts and diamonds are
 * red** (`colors.cardRed`); **clubs and spades** keep the dark text colour (`colors.text`). Every
 * card face — the hand, the table, the revealed blind hands and the trick-result overlay — reads
 * its colour from here (via `cardFace`), so the mapping is never duplicated. The suit glyph is
 * always rendered, so colour is never the only cue (REQ-103).
 */
export function cardColor(suit: Suit): string {
  return suit === "H" || suit === "D" ? colors.cardRed : colors.text;
}

/**
 * The single outcome→colour mapping for a round's trick count (RVW-1025): GREEN on a HIT
 * (`colors.trickHit`), RED on a MISS (`colors.trickMiss`), the neutral text colour otherwise
 * (before the round is scored, or before a seat has bid). Both the compact pane (`SeatPane`)
 * and the trick-result overlay read this one helper, so the two mappings cannot drift. The
 * numeric values stay the non-colour cue (REQ-103 — never colour alone).
 */
export function trickColor(outcome: "hit" | "miss" | null | undefined): string {
  return outcome === "hit" ? colors.trickHit : outcome === "miss" ? colors.trickMiss : colors.text;
}

/** The scrim as a CSS `rgba()` colour — the declared token composited at its alpha. */
export function scrimColor(): string {
  const clean = colors.scrim.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${colors.scrimAlpha})`;
}

/**
 * The per-seat background tints (TASK-051 / REQ-103). Each seat gets a distinct but **pale**
 * colour so a player's hand and cards are identifiable at a glance — especially in round 1,
 * where several opponents' hands are revealed. Every tint keeps the dark `colors.text` far
 * above 4.5:1 (verified by the TST-038 contrast test) and the card border above 3:1.
 */
export const seatColors = [
  "#e8f0fe", // seat 1 — light blue (the human's seat by default)
  "#fdeaea", // seat 2 — light red
  "#e7f7ec", // seat 3 — light green
  "#fdf3dc", // seat 4 — light amber
  "#f3e9fb", // seat 5 — light violet
] as const;

/** The tint for a seat index (wraps for safety). */
export function seatColor(index: number): string {
  const n = seatColors.length;
  return seatColors[((index % n) + n) % n]!;
}

/**
 * The per-seat **text-safe** colour variants (TASK-072 / REQ-013 / REQ-103). The
 * {@link seatColors} tints are PALE backgrounds and unreadable as text on white; these DARKER
 * partners are the same seat hues, dark enough to be legible text. Each clears >= 4.5:1 on the
 * page background AND on its own pale tint (verified by the TST-038 contrast test). The seat
 * name is always rendered, so the colour is never the only cue (REQ-103 — never colour alone).
 */
export const seatTextColors = [
  "#1a5fb4", // seat 1 — blue (the same hue as `colors.bid`)
  "#b3261e", // seat 2 — red (the same hue as `colors.cardRed`)
  colors.trickHit, // seat 3 — green (the SAME token as `colors.trickHit`, so the two cannot drift — RVW-1023)
  "#7a4f01", // seat 4 — amber / brown
  "#5b21b6", // seat 5 — violet
] as const;

/** The text-safe colour for a seat index (wraps for safety), paired with {@link seatColor}. */
export function seatTextColor(index: number): string {
  const n = seatTextColors.length;
  return seatTextColors[((index % n) + n) % n]!;
}
