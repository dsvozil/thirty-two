// @vitest-environment jsdom
// Unit tests for the compact pane of `BotHand` (TASK-055 / REQ-007 AC10 / DES-025 / REQ-103).
// The sprint acceptance tests (tests/play/blind-hand-pane.test.tsx, TST-100/TST-101) exercise the
// pane through `PlayPage`; these assert the component's own contract in isolation.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BotHand } from "../../src/play/BotHand";
import { colors } from "../../src/theme";
import { type Card, type Rank, type Suit } from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

afterEach(cleanup);

/** jsdom normalises a hex `color` to `rgb(...)`; compare in the same form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

function value(seatLabel: string, which: "count" | "bid" | "tricks"): HTMLElement {
  return screen.getByLabelText(seatLabel).querySelector<HTMLElement>(`[data-pane="${which}"]`)!;
}

describe("BotHand — the compact pane for a hand hidden from the viewer (REQ-007 AC10)", () => {
  it("renders the seat name, its card count, its bid and its tricks — and no face-down card", () => {
    render(<BotHand count={3} name="Player2" tag="(P2)" bid={2} tricks={2} label="Player2 hand" />);

    const pane = screen.getByLabelText("Player2 hand");
    expect(pane.textContent).toMatch(/Player2/);
    expect(pane.textContent).toMatch(/3 cards/);
    expect(pane.textContent).toMatch(/bid 2/);
    expect(pane.textContent).toMatch(/2 tricks/);
    // no face-down card element, no card-image role
    expect(screen.queryAllByLabelText("face-down card")).toHaveLength(0);
    expect(within(pane).queryByRole("img")).toBeNull();
    expect(pane.getAttribute("data-revealed")).toBe("false");
  });

  it("uses the singular for a one-card / one-trick seat", () => {
    render(<BotHand count={1} name="Player3" bid={1} tricks={1} label="Player3 hand" />);
    expect(screen.getByLabelText("Player3 hand").textContent).toMatch(/1 card\b/);
    expect(screen.getByLabelText("Player3 hand").textContent).toMatch(/1 trick\b/);
  });

  it("colours the bid blue", () => {
    render(<BotHand count={2} name="Player2" bid={3} tricks={0} label="Player2 hand" />);
    expect(value("Player2 hand", "bid").style.color).toBe(toRgb(colors.bid));
  });

  it("colours the tricks from the ENGINE's outcome — green on a hit, red on a miss (RVW-924)", () => {
    // The view no longer re-derives `tricks === bid`: it reads `RoundResult.outcome`.
    const hit = render(
      <BotHand count={2} name="Player2" bid={2} tricks={2} outcome="hit" label="Player2 hand" />,
    );
    expect(value("Player2 hand", "tricks").style.color).toBe(toRgb(colors.trickHit));
    hit.unmount();

    render(<BotHand count={2} name="Player2" bid={2} tricks={1} outcome="miss" label="Player2 hand" />);
    expect(value("Player2 hand", "tricks").style.color).toBe(toRgb(colors.trickMiss));
  });

  it("keeps the tricks neutral when there is no outcome (before the seat has bid)", () => {
    render(
      <BotHand count={2} name="Player2" bid={null} tricks={0} outcome={null} label="Player2 hand" />,
    );
    expect(value("Player2 hand", "bid").textContent).toMatch(/bid —/);
    expect(value("Player2 hand", "tricks").style.color).toBe(toRgb(colors.text));
  });

  it("reveals a seat's cards face-up in a blind round AND keeps its pane (TASK-052 / TASK-076)", () => {
    render(
      <BotHand
        count={2}
        name="Player2"
        bid={1}
        tricks={0}
        cards={[card(9, "C"), card(13, "H")]}
        label="Player2 hand"
      />,
    );
    const pane = screen.getByLabelText("Player2 hand");
    expect(pane.getAttribute("data-revealed")).toBe("true");
    expect(within(pane).getByRole("img", { name: "9♣" })).toBeTruthy();
    expect(within(pane).getByRole("img", { name: "K♥" })).toBeTruthy();
    // TASK-076: the compact pane is now shown ALONGSIDE the reveal, not instead of it.
    expect(pane.querySelector('[data-pane="bid"]')?.textContent).toContain("bid 1");
    expect(pane.querySelector('[data-pane="tricks"]')?.textContent).toContain("0 tricks");
  });
});
