// @vitest-environment jsdom
// Sprint-9 regression test (atdd) for TASK-067 — the **suit glyphs rendered in TEXT labels**
// are coloured too (REQ-007 / REQ-103).
//
// Sprint-8 TASK-061 coloured only the card-face BOX (`cardFace` → `theme.cardColor`); a suit
// glyph rendered as plain text — the help rules, the trick-history lines, the trick-result
// status line — stayed the default dark colour (the user bug report: "not all hearts and
// diamonds in the ui are red"). Written BEFORE the fix (FIX Step 3.1): no `.suit-glyph`
// element exists yet, so every assertion below fails — RED for the right reason. The fix
// routes every text glyph through `src/play/CardLabel.tsx` (SuitGlyph / CardLabel / SuitText),
// whose colour comes from the ONE suit→colour decision `theme.cardColor` (♥/♦ red, ♣/♠ dark).
//
// REQ-103 — the glyph always stays visible (the non-colour cue, never colour alone) and the
// red-on-white pair keeps ≥ 4.5:1.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HelpScreen from "../../src/play/HelpScreen";
import { StatusRegion } from "../../src/play/StatusRegion";
import { TrickHistory } from "../../src/play/TrickHistory";
import { colors } from "../../src/theme";
import { Player1, Player2, type Card, type Rank, type Suit, type Trick } from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

afterEach(cleanup);

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** A colour is "red" when the red channel clearly dominates (and is not near-black). */
function isRed(colour: string): boolean {
  const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(colour);
  if (match === null) return false;
  const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return r > g && r > b && r - Math.max(g, b) >= 40 && r >= 120;
}

/** WCAG 2.1 sRGB channel linearisation. */
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** The WCAG relative luminance of an `#rrggbb` colour. */
function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The WCAG contrast ratio between two hex colours. */
function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Every rendered suit glyph for a suit, in a container — the coloured glyph element. */
function glyphs(container: HTMLElement, suit: Suit): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(`.suit-glyph[data-suit="${suit}"]`));
}

/** Assert a container colours the given suit's glyphs: red for ♥/♦, the dark text colour else. */
function expectSuitColour(container: HTMLElement, suit: Suit, glyph: string, where: string): void {
  const found = glyphs(container, suit);
  expect(found.length, `${where}: a coloured ${glyph} glyph must render`).toBeGreaterThan(0);
  for (const element of found) {
    // the GLYPH itself is the non-colour cue and must always be shown (REQ-103)
    expect(element.textContent, `${where}: the ${glyph} glyph must be shown`).toBe(glyph);
    const colour = element.style.color;
    if (suit === "H" || suit === "D") {
      expect(isRed(colour), `${where}: ${glyph} must be red, got ${colour}`).toBe(true);
    } else {
      expect(colour, `${where}: ${glyph} must be the dark text colour`).toBe(toRgb(colors.text));
    }
  }
}

describe("REQ-007 / REQ-103 (TASK-067) — suit glyphs in TEXT labels are coloured", () => {
  it("the help screen colours the suit-list and worked-example glyphs (♥/♦ red, ♣/♠ dark)", () => {
    const { container } = render(<HelpScreen />);
    expectSuitColour(container, "H", "♥", "help");
    expectSuitColour(container, "D", "♦", "help");
    expectSuitColour(container, "S", "♠", "help");
    expectSuitColour(container, "C", "♣", "help");
    // the text itself is unchanged (the accessible/search strings stay identical)
    expect(container.textContent).toContain("♥ < ♦ < ♠ < ♣");
    expect(container.textContent).toContain("8♥ vs 7♣");
  });

  it("the trick-history lines colour each played card's glyph (♥/♦ red, ♣/♠ dark)", () => {
    const trick: Trick = {
      leader: Player1,
      plays: [
        { player: Player1, card: card(13, "H") }, // K♥
        { player: Player2, card: card(9, "C") }, // 9♣
      ],
      winner: Player1,
    };
    // NOTE (TASK-072): `TrickHistory` now requires `players` (the seat order drives each name's
    // seat colour, DES-026) — this TASK-067 test only asserts the suit-glyph colours, so it just
    // supplies the two seats in order.
    const { container } = render(
      <TrickHistory tricks={[trick]} human={Player1} players={[Player1, Player2]} />,
    );
    expectSuitColour(container, "H", "♥", "history");
    expectSuitColour(container, "C", "♣", "history");
    // the line still reads `You K♥ · Player2 9♣ → You take the trick`
    expect(container.textContent).toContain("K♥");
    expect(container.textContent).toContain("9♣");
  });

  it("the status line colours the winning card's glyph (e.g. `You take the trick with A♥`)", () => {
    const { container } = render(
      <StatusRegion round={1} rounds={1} turn={null} result="You take the trick with A♥" summary={null} />,
    );
    expectSuitColour(container, "H", "♥", "status line");
    expect(container.textContent).toContain("You take the trick with A♥");
  });

  it("keeps the red suit glyph ≥ 4.5:1 on the white surface (REQ-103)", () => {
    expect(contrast(colors.cardRed, colors.cardFace)).toBeGreaterThanOrEqual(4.5);
  });
});
