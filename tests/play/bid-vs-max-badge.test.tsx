// @vitest-environment jsdom
// Unit tests (TASK-060) for the BidVsMaxBadge — the blue "+" / red "−" badge (REQ-010 AC7).
// The sign is the non-colour cue (REQ-103); the accessible name spells the total, r and the
// direction so the meaning survives without colour.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import BidVsMaxBadge from "../../src/play/BidVsMaxBadge";
import { colors } from "../../src/theme";

/** jsdom serialises an inline hex colour to its `rgb(r, g, b)` form. */
function rgb(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

afterEach(cleanup);

describe("BidVsMaxBadge (REQ-010 AC7 / TASK-060)", () => {
  it("renders the blue '+' badge carrying the gap when the total is below r", () => {
    render(<BidVsMaxBadge bidVsMax={{ total: 4, max: 6, gap: 2, direction: "below" }} />);
    const badge = screen.getByRole("img", { name: /bids total 4 of 6: 2 below/i });
    expect(badge.textContent).toBe("+2");
    expect(badge.className).toContain("below");
    // the declared blue token is applied (TST-038 covers its contrast)
    expect(badge.style.color).toBe(rgb(colors.bidBelowText));
    expect(badge.style.background).toBe(rgb(colors.bidBelowSurface));
  });

  it("renders the red '−' badge carrying the gap when the total is above r", () => {
    render(<BidVsMaxBadge bidVsMax={{ total: 7, max: 6, gap: 1, direction: "above" }} />);
    const badge = screen.getByRole("img", { name: /bids total 7 of 6: 1 above/i });
    // the typographic minus (U+2212) is the non-colour cue (REQ-103)
    expect(badge.textContent).toBe("−1");
    expect(badge.className).toContain("above");
    expect(badge.style.color).toBe(rgb(colors.bidAboveText));
    expect(badge.style.background).toBe(rgb(colors.bidAboveSurface));
  });

  it("renders a neutral badge for the transient equal case (mid-bid only)", () => {
    render(<BidVsMaxBadge bidVsMax={{ total: 3, max: 3, gap: 0, direction: "equal" }} />);
    const badge = screen.getByRole("img", { name: /bids total 3 of 3: 0 level with/i });
    expect(badge.textContent).toBe("=0");
    expect(badge.className).toContain("equal");
  });
});
