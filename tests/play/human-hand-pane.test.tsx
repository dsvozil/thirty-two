// @vitest-environment jsdom
// TST-129 — the human's own bid + tricks in the HAND panel, and ONLY there
// (TASK-075, REQ-007 / REQ-010 / REQ-011 / REQ-103).
//
// The user directive: "show the humans player bid and tricks (colored as for the opponents) in
// the hand panel and only there." The human's hand panel (`PlayerHand`) now shows the SAME
// compact pane the opponents' hidden hands use (the shared `SeatPane`): the seat identity
// (colour + name) + the BID in blue (`colors.bid`) + the TRICKS coloured green when the round
// scored a hit / red on a miss (the engine's `outcome`, TASK-068 — neutral mid-round, never the
// +10 bonus). It appears ONLY there — the points panel is a lean leaderboard (TASK-073) and does
// not repeat the human's bid/tricks. This test was DEFERRED to TASK-074 per DEC-047 (user
// directive: "do not do tests until 074").
//
// TST-129 — when the human's hand renders with a status pane, then:
//   * the pane shows the human's seat identity (name + `(Pn)` tag) and its live bid/tricks;
//   * the bid value is `colors.bid`; the tricks value is GREEN on a hit, RED on a miss, neutral
//     when the round is unscored (the non-colour cue is the numeric value + "trick(s)");
//   * the pane is the ONLY place the human's bid/tricks appear (no other panel repeats them).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { PlayerHand } from "../../src/play/PlayerHand";
import { colors, seatColor } from "../../src/theme";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

afterEach(cleanup);

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** Render the human's hand with a status pane, and return the hand section. */
function renderHandWithStatus(outcome: "hit" | "miss" | null, bid: number, tricks: number): HTMLElement {
  render(
    <PlayerHand
      cards={[card(7, "D")]}
      interactive
      selectedId={null}
      onSelect={() => {}}
      onPlay={() => {}}
      tint={seatColor(0)}
      status={{ name: "You", tag: "(P1)", bid, tricks, outcome }}
    />,
  );
  return screen.getByRole("region", { name: "Your hand" });
}

describe("TST-129 the human's hand shows a seat pane with its name + blue bid + tricks (TASK-075)", () => {
  it("TST-129 renders the shared SeatPane with the human's identity (name + (Pn) tag)", () => {
    const hand = renderHandWithStatus("hit", 1, 1);
    const pane = hand.querySelector<HTMLElement>(".hand-status .seat-pane");
    expect(pane, "the hand must carry the shared seat pane").not.toBeNull();
    expect(pane!.textContent).toContain("You");
    expect(pane!.textContent).toContain("(P1)");
  });

  it("TST-129 shows the bid in blue (colors.bid)", () => {
    const hand = renderHandWithStatus("hit", 2, 0);
    const bid = hand.querySelector<HTMLElement>('[data-pane="bid"]');
    expect(bid!.textContent).toContain("bid 2");
    expect(bid!.style.color).toBe(toRgb(colors.bid));
  });

  it("TST-129 colours the tricks GREEN on a hit and RED on a miss (the engine's outcome)", () => {
    let hand = renderHandWithStatus("hit", 1, 1);
    let tricks = hand.querySelector<HTMLElement>('[data-pane="tricks"]');
    expect(tricks!.textContent).toContain("1 trick");
    expect(tricks!.style.color).toBe(toRgb(colors.trickHit));
    cleanup();

    hand = renderHandWithStatus("miss", 1, 0);
    tricks = hand.querySelector<HTMLElement>('[data-pane="tricks"]');
    expect(tricks!.textContent).toContain("0 tricks");
    expect(tricks!.style.color).toBe(toRgb(colors.trickMiss));
  });

  it("TST-129 stays NEUTRAL while the round is unscored (no premature +10 bonus — TASK-068)", () => {
    const hand = renderHandWithStatus(null, 1, 1);
    const tricks = hand.querySelector<HTMLElement>('[data-pane="tricks"]');
    // tricks equal the bid, but the round is not scored → no green (never implies the bonus)
    expect(tricks!.style.color).toBe(toRgb(colors.text));
  });
});

// Integration: on the play page the human's pane is the ONLY place its bid/tricks appear —
// the points panel (a lean leaderboard, TASK-073) does not repeat them.
const HAND_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(7, "D"), card(13, "H")], [Player2]: [card(8, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: createDeck()
    .filter((c) => ![card(7, "D"), card(13, "H"), card(8, "C")].map(cardId).includes(cardId(c))),
  roundTricks: [],
  bids: [{ player: Player1, amount: 1 }, { player: Player2, amount: 0 }],
  roundScores: { [Player1]: 0, [Player2]: 0 },
  difficulty: "expected",
};

describe("TST-129 the play page shows the human's pane and only there (TASK-075 / REQ-007)", () => {
  it("TST-129 the human's hand carries the bid pane; the points panel does not repeat it", () => {
    render(<PlayPage createSession={() => HAND_SESSION} botMoveDelayMs={100000} />);

    // the human's own hand (a region named "Your hand") carries the shared pane with the bid
    const hand = screen.getByRole("region", { name: "Your hand" });
    const pane = hand.querySelector<HTMLElement>(".hand-status .seat-pane");
    expect(pane).not.toBeNull();
    expect(pane!.querySelector('[data-pane="bid"]')?.textContent).toContain("bid 1");

    // the points panel (Scoreboard) shows no bid/tricks — the pane is the only home
    const scoreboard = screen.getByRole("table", { name: /scoreboard/i });
    expect(scoreboard.querySelector("[data-pane]")).toBeNull();
    expect(within(scoreboard).queryByText(/bid/i)).toBeNull();
    expect(within(scoreboard).queryByText(/trick/i)).toBeNull();
  });

  it("marks the current round leader in the local match", () => {
    render(<PlayPage createSession={() => HAND_SESSION} botMoveDelayMs={100000} />);

    const marker = screen.getByRole("img", { name: "Round leader" });
    expect(marker.closest(".seat-pane")?.textContent).toContain("You");
    expect(screen.getAllByRole("img", { name: "Round leader" })).toHaveLength(1);
  });
});
