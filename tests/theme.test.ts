// TST-038 — the declared colour tokens meet the WCAG contrast thresholds (REQ-103).
// Source: docs/sprints/sprint-03/test-strategy.md (TST-038). The page's colours live in
// one artefact (DES-009, src/theme.ts), so this test computes each named pair's WCAG 2.1
// relative-luminance ratio from the hex values alone.
import { describe, expect, it } from "vitest";
import { colors } from "../src/theme";

/** WCAG 2.1 sRGB channel linearisation. */
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The WCAG contrast ratio between two colours. */
function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS: readonly { name: string; fg: string; bg: string; min: number }[] = [
  { name: "body text on the page background", fg: colors.text, bg: colors.background, min: 4.5 },
  { name: "card border on the page background", fg: colors.cardBorder, bg: colors.background, min: 3 },
  { name: "card border on the table surface", fg: colors.cardBorder, bg: colors.tableSurface, min: 3 },
  { name: "focus ring on the page background", fg: colors.focusRing, bg: colors.background, min: 3 },
  { name: "focus ring on the table surface", fg: colors.focusRing, bg: colors.tableSurface, min: 3 },
  {
    name: "bot-card pattern on the page background",
    fg: colors.botPatternDark,
    bg: colors.background,
    min: 3,
  },
];

describe("TST-038 declared colour tokens meet the WCAG contrast thresholds (REQ-103)", () => {
  for (const { name, fg, bg, min } of PAIRS) {
    it(`TST-038 ${name} is >= ${min}:1`, () => {
      expect(contrast(fg, bg), `${name}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
    });
  }

  it("TST-038 guards RVW-101: the mockup's #949494 fails on the table surface, the token does not", () => {
    // the bug being guarded: the old border only cleared 3:1 against white (PREV: 3.03:1)
    expect(contrast("#949494", colors.tableSurface)).toBeLessThan(3);
    // the fix: the declared card-border token clears 3:1 against BOTH surfaces
    expect(contrast(colors.cardBorder, colors.tableSurface)).toBeGreaterThanOrEqual(3);
    expect(contrast(colors.cardBorder, colors.background)).toBeGreaterThanOrEqual(3);
  });
});
