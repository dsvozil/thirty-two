// @vitest-environment jsdom
// Sprint-9 acceptance tests (atdd) for TASK-069 — the trick-result "sumup" overlay's new
// **Bid** column (blue) and the per-row **achieved / over / under** state (green when
// tricks === bid, red when over or under), matching the compact pane's live indicator
// (TASK-055). Written BEFORE the columns exist (Step 3.1): the assertions below fail while the
// overlay renders no `Bid`/`Status` cells.
//
//   * after the last card of a trick the overlay shows a **Bid** column (the value in blue,
//     `colors.bid`) and, per seat, a live achieved/over/under status: GREEN when tricks === bid,
//     RED otherwise, always with a text cue (never colour alone — REQ-103). The colour is LIVE
//     (correct after each trick), while the `bonus + tricks = score` equation stays gated to a
//     COMPLETE round (TASK-068): mid-round an equal seat reads "on track" (green), not "achieved"
//     — it must not imply the final +10 bonus.
//
// The overlay reads EXISTING selectors only — no rule logic in the view (REQ-007 AC6).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import TrickResultOverlay from "../../src/play/TrickResultOverlay";
import {
  Player1,
  Player2,
  Player3,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type RoundResult,
  type Suit,
  type Trick,
} from "../../src/game";
import { colors, seatColor } from "../../src/theme";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** jsdom normalises a hex `color` to `rgb(...)`; compare in the same form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

afterEach(cleanup);

const trick: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(12, "H") }, // Q♥
    { player: Player2, card: card(14, "D") }, // A♦ — the winner
    { player: Player3, card: card(9, "C") }, // 9♣
  ],
  winner: Player2,
};

/** The per-seat cell carrying the given data attribute in the seat's result row. */
function seatCell(dialog: HTMLElement, seat: string, attr: string): HTMLElement {
  const row = within(dialog).getByRole("rowheader", { name: seat }).closest("tr")!;
  const cell = row.querySelector<HTMLElement>(`[${attr}]`);
  expect(cell, `${seat} row is missing [${attr}]`).not.toBeNull();
  return cell!;
}

function renderOverlay(results: Record<PlayerId, RoundResult>, roundComplete: boolean): void {
  render(
    <TrickResultOverlay
      trick={trick}
      players={[Player1, Player2, Player3]}
      human={Player1}
      results={results}
      round={4}
      trickNumber={3}
      roundComplete={roundComplete}
      tintFor={(seat) => seatColor([Player1, Player2, Player3].indexOf(seat))}
      onDismiss={vi.fn()}
    />,
  );
}

// ---------------------------------------------------------------------------
// 1) A COMPLETE (scored) round — the colour mapping: green on a hit, red on over/under, and the
//    text cue for each state.
// ---------------------------------------------------------------------------
describe("TASK-069 — the sumup Bid column + the achieved/over/under colour (REQ-007 AC9 / REQ-011 / REQ-103)", () => {
  const COMPLETE: Record<PlayerId, RoundResult> = {
    [Player1]: { bid: 2, tricks: 2, outcome: "hit", scored: true }, // achieved -> green
    [Player2]: { bid: 1, tricks: 2, outcome: "miss", scored: true }, // over -> red
    [Player3]: { bid: 3, tricks: 1, outcome: "miss", scored: true }, // under -> red
  };

  it("shows a Bid column (the value in blue) and a Status column", () => {
    renderOverlay(COMPLETE, true);
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    expect(within(dialog).getByText("Bid")).toBeTruthy();
    expect(within(dialog).getByText("Status")).toBeTruthy();

    // each seat's bid value, in the pane's blue (colors.bid)
    for (const [seat, amount] of [["You", "2"], ["Player2", "1"], ["Player3", "3"]] as const) {
      const cell = seatCell(dialog, seat, "data-bid");
      expect(cell.textContent).toBe(amount);
      expect(cell.style.color).toBe(toRgb(colors.bid));
    }
  });

  it("marks tricks === bid GREEN ('achieved') and over/under RED ('over'/'under')", () => {
    renderOverlay(COMPLETE, true);
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    const achieved = seatCell(dialog, "You", "data-status");
    expect(achieved.textContent).toBe("achieved");
    expect(achieved.style.color).toBe(toRgb(colors.trickHit));

    const over = seatCell(dialog, "Player2", "data-status");
    expect(over.textContent).toBe("over");
    expect(over.style.color).toBe(toRgb(colors.trickMiss));

    const under = seatCell(dialog, "Player3", "data-status");
    expect(under.textContent).toBe("under");
    expect(under.style.color).toBe(toRgb(colors.trickMiss));
  });
});

// ---------------------------------------------------------------------------
// 2) A round IN PROGRESS (unscored): the colour is LIVE (green on an equal count) but the text
//    reads "on track" — never "achieved" — and the +10 bonus/equation stays hidden (TASK-068).
// ---------------------------------------------------------------------------
describe("TASK-069 — the bid/status colour is LIVE mid-round, the bonus still gated (REQ-011 / REQ-007)", () => {
  const MID_ROUND: Record<PlayerId, RoundResult> = {
    [Player1]: { bid: 2, tricks: 2, outcome: null, scored: false }, // equal -> green, "on track"
    [Player2]: { bid: 1, tricks: 0, outcome: null, scored: false }, // under -> red
    [Player3]: { bid: 0, tricks: 1, outcome: null, scored: false }, // over -> red
  };

  it("colours the running equal count green with an 'on track' label (not 'achieved')", () => {
    renderOverlay(MID_ROUND, false);
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    const onTrack = seatCell(dialog, "You", "data-status");
    expect(onTrack.textContent).toBe("on track");
    expect(onTrack.textContent).not.toMatch(/achieved/i);
    expect(onTrack.style.color).toBe(toRgb(colors.trickHit));

    expect(seatCell(dialog, "Player2", "data-status").style.color).toBe(toRgb(colors.trickMiss));
    expect(seatCell(dialog, "Player3", "data-status").style.color).toBe(toRgb(colors.trickMiss));
    // the bid value is blue mid-round too
    expect(seatCell(dialog, "You", "data-bid").style.color).toBe(toRgb(colors.bid));
  });

  it("does not apply the hit bonus: no equation appears mid-round (TASK-068 gate holds)", () => {
    renderOverlay(MID_ROUND, false);
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });
    expect(within(dialog).queryAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(0);
    expect(within(dialog).getByText(/not final/i)).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 3) The acceptance path through PlayPage: the bids come from the session's `roundResults`
//    selector and the live status is green for the running equal count.
// ---------------------------------------------------------------------------
const RESOLVED_TRICK1: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "S") }, // A♠
    { player: Player2, card: card(7, "H") }, // 7♥
    { player: Player3, card: card(7, "D") }, // 7♦
  ],
  winner: Player1,
};
const RESOLVED_TRICK2: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "H") }, // A♥
    { player: Player2, card: card(8, "H") }, // 8♥
    { player: Player3, card: card(8, "D") }, // 8♦
  ],
  winner: Player1,
};
const HUMAN_COMPLETES: MatchSession = {
  players: [Player1, Player2, Player3],
  human: Player1,
  round: 4,
  rounds: 16,
  roundFirstLeader: Player1,
  hands: {
    [Player1]: [card(7, "C")], // 7♣ — the completing card
    [Player2]: [card(9, "D")],
    [Player3]: [card(9, "H")],
  },
  trick: {
    leader: Player2,
    plays: [
      { player: Player2, card: card(13, "S") }, // K♠
      { player: Player3, card: card(9, "C") }, // 9♣
    ],
  },
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  roundTricks: [RESOLVED_TRICK1, RESOLVED_TRICK2],
  bids: [bid(Player1, 2), bid(Player2, 0), bid(Player3, 0)],
  roundScores: {},
  difficulty: "expected",
};

/** A bot "thinks" then plays; flush its pending timer (tests pass botMoveDelayMs=0). */
async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

describe("TASK-069 — the overlay shows the session's bids live (REQ-007 AC9)", () => {
  it("after a non-final trick, shows each seat's bid in blue and the running equal count green", async () => {
    render(<PlayPage createSession={() => HUMAN_COMPLETES} botMoveDelayMs={0} />);
    fireEvent.click(screen.getByRole("button", { name: "7♣" })); // select
    fireEvent.click(screen.getByRole("button", { name: "7♣" })); // play
    await flushBot(); // Player2 wins the trick (K♠)

    const dialog = screen.getByRole("dialog", { name: /trick won by/i });

    // P1 bid 2, has taken 2 (both resolved tricks are its) -> live equal -> green "on track".
    const bidCell = seatCell(dialog, "You", "data-bid");
    expect(bidCell.textContent).toBe("2");
    expect(bidCell.style.color).toBe(toRgb(colors.bid));

    const status = seatCell(dialog, "You", "data-status");
    expect(status.textContent).toBe("on track");
    expect(status.style.color).toBe(toRgb(colors.trickHit));

    // The round is mid-progress: the +10 bonus equation is still absent (TASK-068 intact).
    expect(within(dialog).queryAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(0);
  });
});
