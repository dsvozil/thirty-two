// @vitest-environment jsdom
// TST-128 — the points panel is a LEAN TOTAL LEADERBOARD (TASK-073, REQ-014 / REQ-103).
//
// The user directive: "rethink the points table make it only a kind of total leaderboard as bids
// and tricks are already processed elsewhere." The points panel (src/play/Scoreboard.tsx) is now
// ONLY the seat identity (colour + `(Pn)` tag + name, DES-026) + the total **Points**, sorted
// winner-first. The **Bid**, **Result** and **Tricks** columns are REMOVED (the bids/tricks live
// in the compact pane REQ-007 AC10 / the sumup overlay REQ-007 AC9); the winner is named only at
// match end (REQ-014 AC4). This test was DEFERRED to TASK-074 per DEC-047 (user directive:
// "do not do tests until 074"). It complements the adjusted TST-074 by pinning the EXACT column
// set, the sort, the seat identity and the absence of the removed seams.
//
// TST-128 — when the points panel renders, then:
//   * its columns are exactly `["Player", "Points"]` (no Bid / Result / Tricks);
//   * each row is the seat identity (colour + (Pn) tag + name) read from ONE seat index (DES-026);
//   * the rows are sorted by points (winner first);
//   * the winner is named only at match end (no mid-match winner cue).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { Scoreboard } from "../../src/play/Scoreboard";
import { seatColor } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  cardId,
  createDeck,
  type Card,
  type MatchResult,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

afterEach(cleanup);

const PLAYERS = [Player1, Player2, Player3, Player4] as const;
// Points deliberately differ from seat order: P2 > P3 > P4 > You (so the sort is observable).
const POINTS: Record<PlayerId, number> = { [Player1]: 5, [Player2]: 20, [Player3]: 12, [Player4]: 8 };
const TRICKS: Record<PlayerId, number> = { [Player1]: 1, [Player2]: 4, [Player3]: 2, [Player4]: 1 };
const RESULT: MatchResult = { points: POINTS, tricksWon: TRICKS, result: Player2 };

function scoreboard(): HTMLElement {
  return screen.getByRole("table", { name: /scoreboard/i });
}

function headers(): string[] {
  return within(scoreboard())
    .getAllByRole("columnheader")
    .map((head) => (head.textContent ?? "").trim());
}

function rowNames(): string[] {
  return within(scoreboard())
    .getAllByRole("rowheader")
    .map((head) => (head.textContent ?? "").replace(/\(P\d\)/g, "").trim());
}

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.background` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

describe("TST-128 the points panel shows ONLY seat + Points — no Bid/Result/Tricks (TASK-073)", () => {
  it("TST-128 its columns are exactly ['Player', 'Points']", () => {
    render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={null} />,
    );
    expect(headers()).toEqual(["Player", "Points"]);
    // the removed columns leave no header behind (case-insensitive)
    for (const gone of [/bid/i, /result/i, /trick/i, /winner/i]) {
      expect(headers().some((head) => gone.test(head)), `no ${gone} column`).toBe(false);
    }
  });

  it("TST-128 the panel carries no removed data seams (no data-bid / data-status / data-pane)", () => {
    const { container } = render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={null} />,
    );
    expect(container.querySelector("[data-bid]")).toBeNull();
    expect(container.querySelector("[data-status]")).toBeNull();
    expect(container.querySelector("[data-pane]")).toBeNull();
    // no bid/tricks text leaks into the panel (they live in the compact pane / the sumup)
    expect(within(scoreboard()).queryByText(/bid/i)).toBeNull();
  });

  it("TST-128 each row is the seat identity (colour + (Pn) tag + name) from ONE seat index", () => {
    render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={null} />,
    );
    const expected: readonly { seat: string; index: number }[] = [
      { seat: "Player2", index: 1 },
      { seat: "Player3", index: 2 },
      { seat: "Player4", index: 3 },
      { seat: "You", index: 0 },
    ];
    for (const { seat, index } of expected) {
      const head = within(scoreboard()).getByRole("rowheader", { name: seat }) as HTMLElement;
      // the seat tint + the non-colour cues (tag + name) all read the SAME index (DES-026)
      expect(head.dataset.seatColor).toBe(seatColor(index));
      expect(head.style.background).toBe(toRgb(seatColor(index)));
      expect(head.textContent).toContain(`(P${index + 1})`);
      expect(head.textContent).toContain(seat);
    }
  });

  it("TST-128 sorts the rows by points (winner first)", () => {
    render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={null} />,
    );
    expect(rowNames()).toEqual(["Player2", "Player3", "Player4", "You"]);
  });

  it("TST-128 names the winner ONLY at match end (no mid-match winner cue)", () => {
    const mid = render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={null} />,
    );
    const panel = scoreboard().closest(".scoreboard-wrap") as HTMLElement;
    expect(within(panel).queryByText(/wins?\b/i)).toBeNull();
    mid.unmount();

    render(
      <Scoreboard players={PLAYERS} human={Player1} points={POINTS} tricksWon={TRICKS} result={RESULT} />,
    );
    const final = scoreboard().closest(".scoreboard-wrap") as HTMLElement;
    expect(within(final).getByText(/Player2 wins/i)).toBeTruthy();
  });
});

// Integration: the wired play page renders the same lean leaderboard (the shared panel, TASK-073).
const LEADERBOARD_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(7, "D")], [Player2]: [card(8, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: createDeck().filter((c) => ![card(7, "D"), card(8, "C")].map(cardId).includes(cardId(c))),
  roundTricks: [],
  bids: [],
  roundScores: { [Player1]: 5, [Player2]: 20 },
  difficulty: "expected",
};

describe("TST-128 the play page wires the lean leaderboard (TASK-073 / REQ-014)", () => {
  it("TST-128 the play page's points panel shows only Player + Points, sorted by points", () => {
    render(<PlayPage createSession={() => LEADERBOARD_SESSION} botMoveDelayMs={100000} />);
    expect(headers()).toEqual(["Player", "Points"]);
    // the bot leads on points (20 vs 5) → it is listed first
    expect(rowNames()).toEqual(["Player2", "You"]);
    // no Tricks disclosure anywhere in the panel (the tally moved to the compact pane)
    expect(screen.queryByRole("button", { name: "Tricks" })).toBeNull();
  });
});
