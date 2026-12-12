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
// took 0 -> a hit (10 + 0 = 10). TASK-068: these are a COMPLETE round's results (`scored: true`),
// so the equation is shown — a mid-round round (scored: false) shows running tricks, no bonus.
const results: Record<PlayerId, RoundResult> = {
  [Player1]: { bid: 2, tricks: 2, outcome: "hit", scored: true },
  [Player2]: { bid: 0, tricks: 1, outcome: "miss", scored: true },
  [Player3]: { bid: 0, tricks: 0, outcome: "hit", scored: true },
};

function renderOverlay(
  onDismiss = vi.fn(),
  resultsOverride: Record<PlayerId, RoundResult> = results,
  roundComplete = true,
): ReturnType<typeof vi.fn> {
  render(
    <TrickResultOverlay
      trick={trick}
      players={[Player1, Player2, Player3]}
      human={Player1}
      results={resultsOverride}
      round={4}
      trickNumber={3}
      roundComplete={roundComplete}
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

  it("renders the bonus + tricks = score equation for every seat of a COMPLETE (scored) round", () => {
    renderOverlay();
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    expect(within(dialog).getByText("10 + 2 = 12")).toBeTruthy();
    expect(within(dialog).getByText("0 + 1 = 1")).toBeTruthy();
    expect(within(dialog).getByText("10 + 0 = 10")).toBeTruthy();
    expect(within(dialog).getAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(3);
  });

  // TASK-068 (before: the overlay ALWAYS showed the equation, applying the +10 to the PARTIAL
  // tricks — e.g. "10 + 2 = 12" after a non-final trick, even though the round was unscored).
  it("mid-round (an unscored round) shows NO equation and NO bonus, only the running tricks + a note", () => {
    const midRound: Record<PlayerId, RoundResult> = {
      [Player1]: { bid: 2, tricks: 2, outcome: null, scored: false },
      [Player2]: { bid: 0, tricks: 1, outcome: null, scored: false },
      [Player3]: { bid: 0, tricks: 0, outcome: null, scored: false },
    };
    renderOverlay(vi.fn(), midRound, false);
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    // no `bonus + tricks = score` equation, so no premature +10
    expect(within(dialog).queryAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(0);
    expect(within(dialog).queryByText("10 + 2 = 12")).toBeNull();
    // the running tricks are still shown, with the "points not final yet" note
    expect(within(dialog).getAllByText(/so far/i).length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText(/in progress/i)).toBeTruthy();
    expect(within(dialog).getByText(/not final/i)).toBeTruthy();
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
