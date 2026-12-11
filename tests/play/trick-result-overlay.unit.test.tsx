// @vitest-environment jsdom
// Unit tests for the trick-result overlay COMPONENT (TASK-053 / REQ-007 AC9 / REQ-011 / DES-024):
// rendered directly with props (not through PlayPage), pinning the round-points equation, the
// seat tints, the winner line and the dismissal callbacks. The acceptance path through PlayPage
// lives in tests/play/trick-result-overlay.test.tsx (TST-097/098/099).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrickResultOverlay from "../../src/play/TrickResultOverlay";
import {
  Player1,
  Player2,
  Player3,
  type PlayerId,
  type RoundResult,
  type Trick,
} from "../../src/game";
import { seatColor } from "../../src/theme";

const trick: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: { rank: 12, suit: "H" } }, // Q♥
    { player: Player2, card: { rank: 14, suit: "D" } }, // A♦ — the winner
    { player: Player3, card: { rank: 9, suit: "C" } }, // 9♣
  ],
  winner: Player2,
};

// P1: bid 2, took 2 -> a HIT (10 + 2 = 12); P2: bid 0, took 1 -> a MISS (0 + 1 = 1); P3: bid 0,
// took 0 -> a hit (10 + 0 = 10).
const results: Record<PlayerId, RoundResult> = {
  [Player1]: { bid: 2, tricks: 2, outcome: "hit" },
  [Player2]: { bid: 0, tricks: 1, outcome: "miss" },
  [Player3]: { bid: 0, tricks: 0, outcome: "hit" },
};

function renderOverlay(onDismiss = vi.fn()): ReturnType<typeof vi.fn> {
  render(
    <TrickResultOverlay
      trick={trick}
      players={[Player1, Player2, Player3]}
      human={Player1}
      results={results}
      round={4}
      trickNumber={3}
      tintFor={(seat) => seatColor([Player1, Player2, Player3].indexOf(seat))}
      onDismiss={onDismiss}
    />,
  );
  return onDismiss;
}

afterEach(cleanup);

describe("TrickResultOverlay (REQ-007 AC9 / REQ-011)", () => {
  it("names the winner and shows each played card tinted by its seat colour", () => {
    renderOverlay();
    const dialog = screen.getByRole("dialog", { name: "Trick won by Player2" });

    // (b) the winner is named in text
    expect(within(dialog).getAllByText("Player2").length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText(/winner/i)).toBeTruthy();

    // (a) three played cards, each carrying its seat's declared tint
    const tinted = dialog.querySelectorAll<HTMLElement>("[data-seat-color]");
    expect(tinted).toHaveLength(3);
    expect(Array.from(tinted).map((node) => node.dataset.seatColor)).toEqual([
      seatColor(0),
      seatColor(1),
      seatColor(2),
    ]);
  });

  it("always renders the bonus + tricks = score equation for every seat", () => {
    renderOverlay();
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    expect(within(dialog).getByText("10 + 2 = 12")).toBeTruthy();
    expect(within(dialog).getByText("0 + 1 = 1")).toBeTruthy();
    expect(within(dialog).getByText("10 + 0 = 10")).toBeTruthy();
    expect(within(dialog).getAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(3);
  });

  it("dismisses via the Continue control and via Escape", () => {
    const onDismiss = renderOverlay();
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    fireEvent.click(within(dialog).getByRole("button", { name: "Continue" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});
