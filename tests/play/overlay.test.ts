// TST-055 — the overlay's declared + composed colour pairs meet the WCAG contrast
// thresholds (REQ-103, RVW-155/DES-012). Source:
// docs/sprints/sprint-04/test-strategy.md (TST-055).
//
// Two layers, like TST-038: the DECLARED tokens (the scrim, the dialog surface and its
// border) are computed from their hex values, and the COMPOSED pairs the overlay really
// renders are read from the exported style helper (`src/play/overlay.ts`) so a pair below
// the required ratio cannot slip through.
import { describe, expect, it } from "vitest";
import { colors } from "../../src/theme";
import { dialogPanelStyle, overlayButtonStyle } from "../../src/play/overlay";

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

const scrimOverBoard = composite(colors.scrim, colors.background, colors.scrimAlpha);

describe("TST-055 the overlay's declared colour tokens meet the WCAG contrast thresholds (REQ-103)", () => {
  it("TST-055 dialog text on the dialog surface is >= 4.5:1", () => {
    expect(contrast(colors.text, colors.dialogSurface)).toBeGreaterThanOrEqual(4.5);
  });

  it("TST-055 the dialog boundary on the dialog surface is >= 3:1 (non-text)", () => {
    expect(contrast(colors.dialogBorder, colors.dialogSurface)).toBeGreaterThanOrEqual(3);
  });

  it("TST-055 the scrim composited over the board separates the dialog from the page (>= 3:1)", () => {
    expect(contrast(scrimOverBoard, colors.dialogSurface)).toBeGreaterThanOrEqual(3);
  });
});

describe("TST-055 the COMPOSED/rendered overlay pairs meet the thresholds (RVW-109/RVW-155)", () => {
  it("TST-055 the rendered dialog panel pair (text on its surface) is >= 4.5:1", () => {
    const style = dialogPanelStyle() as Record<string, unknown>;
    expect(contrast(String(style.color), String(style.background))).toBeGreaterThanOrEqual(4.5);
  });

  it("TST-055 a rendered overlay button's boundary on the dialog surface is >= 3:1", () => {
    const style = overlayButtonStyle() as Record<string, unknown>;
    expect(contrast(String(style.borderColor), String(style.background))).toBeGreaterThanOrEqual(3);
  });
});
