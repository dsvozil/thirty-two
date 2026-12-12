// TST-038 — the colour tokens AND the composed/rendered pairs meet the WCAG contrast
// thresholds (REQ-103). Source: docs/sprints/sprint-03/test-strategy.md (TST-038).
//
// Two layers (RVW-109): the page's colours live in one artefact (DES-009, src/theme.ts),
// so the DECLARED token pairs are computed from their hex values; but a declared hex is
// not what the user sees — the components compose a foreground on a surface (and, once,
// an `opacity: .5` dim). The second block therefore reads the components' exported style
// helpers and asserts the ACTUAL rendered pairs, so a placeholder or a disabled label can
// no longer slip below 4.5:1 unnoticed.
import type { CSSProperties } from "react";
import { describe, expect, it } from "vitest";
import { colors, seatColors, seatTextColors } from "../src/theme";
import { handCardStyle } from "../src/play/PlayerHand";
import { tableFaceStyle } from "../src/play/Table";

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

/** Composite `fg` over `bg` at `alpha` — what a real `opacity: alpha` renders. */
function composite(fg: string, bg: string, alpha: number): string {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [fr, fg2, fb] = parse(fg);
  const [br, bg2, bb] = parse(bg);
  const mix = (f: number, b: number): number => Math.round(f * alpha + b * (1 - alpha));
  const toHex = (n: number): string => n.toString(16).padStart(2, "0");
  return `#${toHex(mix(fr, br))}${toHex(mix(fg2, bg2))}${toHex(mix(fb, bb))}`;
}

/** The rendered foreground of a style object (fails loudly if a component omits it). */
function foreground(style: CSSProperties): string {
  return String(style.color);
}

/** The rendered background of a style object (fails loudly if a component omits it). */
function background(style: CSSProperties): string {
  return String(style.background);
}

const PAIRS: readonly { name: string; fg: string; bg: string; min: number }[] = [
  { name: "body text on the page background", fg: colors.text, bg: colors.background, min: 4.5 },
  { name: "card border on the page background", fg: colors.cardBorder, bg: colors.background, min: 3 },
  { name: "card border on the table surface", fg: colors.cardBorder, bg: colors.tableSurface, min: 3 },
  { name: "selection cue ring on the card face", fg: colors.selectionRing, bg: colors.cardFace, min: 3 },
  {
    name: "bot-card pattern on the page background",
    fg: colors.botPatternDark,
    bg: colors.background,
    min: 3,
  },
  // TASK-051: every seat tint keeps the dark text legible (seat-coloured hands and cards).
  ...seatColors.map((tint, index) => ({
    name: `text on seat tint ${index + 1}`,
    fg: colors.text,
    bg: tint,
    min: 4.5,
  })),
  // TASK-072 (REQ-013 / REQ-103): the per-seat TEXT-SAFE colours — each darker variant clears
  // 4.5:1 on the page background (where the history names sit) AND on its own pale tint.
  ...seatTextColors.map((text, index) => ({
    name: `seat text colour ${index + 1} on the page background`,
    fg: text,
    bg: colors.background,
    min: 4.5,
  })),
  ...seatTextColors.map((text, index) => ({
    name: `seat text colour ${index + 1} on its seat tint`,
    fg: text,
    bg: seatColors[index]!,
    min: 4.5,
  })),
  // TASK-061 (REQ-007 / REQ-103): the red card faces (hearts, diamonds) keep >= 4.5:1 on the
  // card face AND on every pale seat tint (a tinted hand/table card keeps its red legible).
  { name: "card red on the card face", fg: colors.cardRed, bg: colors.cardFace, min: 4.5 },
  ...seatColors.map((tint, index) => ({
    name: `card red on seat tint ${index + 1}`,
    fg: colors.cardRed,
    bg: tint,
    min: 4.5,
  })),
  // TASK-055 (REQ-007 AC10): the compact pane's bid/tricks values sit on the pane surface; each
  // clears 4.5:1 there.
  { name: "pane bid value on the pane surface", fg: colors.bid, bg: colors.cardFace, min: 4.5 },
  { name: "pane tricks-hit value on the pane surface", fg: colors.trickHit, bg: colors.cardFace, min: 4.5 },
  { name: "pane tricks-miss value on the pane surface", fg: colors.trickMiss, bg: colors.cardFace, min: 4.5 },
  // TASK-076 (REQ-103): the compact pane's BACKGROUND is now the seat tint, so its bid and its
  // tricks values must clear 4.5:1 on EVERY seat tint — the pane can sit on any seat's colour.
  // (The pane's NAME uses colors.text, already covered by "text on seat tint N" above.)
  ...seatColors.flatMap((tint, index) => [
    { name: `pane bid value on seat tint ${index + 1}`, fg: colors.bid, bg: tint, min: 4.5 },
    { name: `pane tricks-hit value on seat tint ${index + 1}`, fg: colors.trickHit, bg: tint, min: 4.5 },
    { name: `pane tricks-miss value on seat tint ${index + 1}`, fg: colors.trickMiss, bg: tint, min: 4.5 },
  ]),
  // TASK-060 (REQ-010 AC7): the bid-vs-max badge — the blue "+" / red "−" foreground on its
  // own tinted surface (the sign is the non-colour cue, so the colour is secondary).
  { name: "bid-vs-max below value on its surface", fg: colors.bidBelowText, bg: colors.bidBelowSurface, min: 4.5 },
  { name: "bid-vs-max above value on its surface", fg: colors.bidAboveText, bg: colors.bidAboveSurface, min: 4.5 },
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

// RVW-109 — the tokens are the source, but the USER sees a composed pair. These assert the
// real rendered foreground/background the components apply (via their exported style
// helpers), so the empty-table `—` and the disabled-hand label are actually covered.
describe("TST-038 composed/rendered pairs meet the thresholds (RVW-109)", () => {
  const renderedPairs: readonly { name: string; style: CSSProperties; min: number }[] = [
    { name: "empty table slot (`—`) on its card face", style: tableFaceStyle(true), min: 4.5 },
    { name: "played table card label on its card face", style: tableFaceStyle(false), min: 4.5 },
    { name: "interactive hand card label on its surface", style: handCardStyle(true, false), min: 4.5 },
    {
      name: "disabled hand card label on its (dimmed) surface",
      style: handCardStyle(false, false),
      min: 4.5,
    },
    // TASK-051: a seat-tinted card (hand or table) keeps the label legible on its tint.
    { name: "hand card label on a seat tint", style: handCardStyle(true, false, seatColors[0]), min: 4.5 },
    { name: "played card label on a seat tint", style: tableFaceStyle(false, seatColors[0]), min: 4.5 },
    // TASK-061: a heart's RED label clears 4.5:1 on the card face and on a seat tint, and a
    // club keeps the dark text colour (the suit-colour helper is the single source).
    { name: "heart card label on the card face", style: handCardStyle(true, false, undefined, "H"), min: 4.5 },
    { name: "diamond card label on a seat tint", style: tableFaceStyle(false, seatColors[0], "D"), min: 4.5 },
    { name: "club card label on the card face", style: handCardStyle(true, false, undefined, "C"), min: 4.5 },
  ];

  for (const { name, style, min } of renderedPairs) {
    it(`TST-038 ${name} is >= ${min}:1`, () => {
      const fg = foreground(style);
      const bg = background(style);
      expect(contrast(fg, bg), `${name}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
    });
  }

  it("TST-038 a disabled card dims the SURFACE, never the label (no opacity text dimming)", () => {
    const disabled = handCardStyle(false, false);
    // the old bug: `opacity: .5` dimmed the label over its face to ~3.36:1
    expect(disabled.opacity).toBeUndefined();
    expect(contrast(composite(colors.text, colors.cardFace, 0.5), colors.cardFace)).toBeLessThan(4.5);
    // the fix: the label keeps `colors.text` and the surface is dimmed instead
    expect(contrast(foreground(disabled), background(disabled))).toBeGreaterThanOrEqual(4.5);
  });
});
