// @vitest-environment jsdom
// Acceptance test (atdd) for TASK-027 — the points panel (REQ-014, REQ-011, REQ-013 AC3,
// DES-017, RVW-402) and the TST-074 definition in docs/sprints/sprint-05/test-strategy.md.
//
// REQ-014: the points panel shows a **Points** column (the running total, REQ-011), each
// player's **Bid** (predicted tricks) for the current round (REQ-010), and — new in TASK-027 —
// a non-colour **Result** marker (hit / miss) for the round, so the `10 + tricks` rule is
// legible without arithmetic (RVW-402). The round-winner display is gone (REQ-011 retired it,
// REQ-014 AC2); the **Tricks** tally stays behind the labelled, `aria-expanded` disclosure
// (REQ-013 AC3). View-only: every value comes from the session (REQ-007 AC6).
//
// Written BEFORE the points panel exists (Step 3.1): it fails while Scoreboard renders only the
// Player / Points / Tricks columns (no Bid, no Result).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { colors } from "../../src/theme";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Bid,
  scoreMatch,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

// Round 1 finished: the human bid 1 and took 1 (a hit -> 10 + 1 = 11 points); Player2 bid 0 and
// took 0 (a hit -> 0 points... the fixture scores it 2 to make the totals distinguishable).
const ROUND1_TRICK: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(13, "H") }, // K♥
    { player: Player2, card: card(9, "H") }, // 9♥
  ],
  winner: Player1,
};
const ROUND1_FINISHED: Round = {
  number: 1,
  tricks: [ROUND1_TRICK],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  scores: { [Player1]: 11, [Player2]: 2 },
};

// Round 2 in progress (two cards each): trick 1 is finished (the human won it), trick 2 is open
// (the human led 7♦, Player2 to answer). Both bid 1. So the running round result is: the human
// has 1 trick (bid 1 -> a HIT), Player2 has 0 (bid 1 -> a MISS) — a mixed, non-colour marker.
const ROUND2_TRICK1: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "H") }, // A♥
    { player: Player2, card: card(8, "D") }, // 8♦
  ],
  winner: Player1,
};
const MID_ROUND_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [card(8, "C")] },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(7, "D") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [ROUND1_FINISHED],
  result: null,
  deck: deckWithout([
    card(13, "H"),
    card(9, "H"),
    card(14, "H"),
    card(8, "D"),
    card(7, "D"),
    card(8, "C"),
  ]),
  roundTricks: [ROUND2_TRICK1],
  bids: [bid(Player1, 1), bid(Player2, 1)],
  roundScores: { [Player1]: 11, [Player2]: 2 }, // the running points of the finished rounds
  difficulty: "expected",
};

// Round 3 SCORED (the match is over): the human bid 3 and took all 3 -> a hit (10 + 3 = 13);
// Player2 bid 0 and took 0 -> a hit (10). The Result marker must now read as FINAL (RVW-506).
const FINAL_ROUND3: Round = {
  number: 3,
  tricks: [
    { leader: Player1, plays: [{ player: Player1, card: card(14, "H") }, { player: Player2, card: card(8, "D") }], winner: Player1 },
    { leader: Player1, plays: [{ player: Player1, card: card(13, "H") }, { player: Player2, card: card(9, "D") }], winner: Player1 },
    { leader: Player1, plays: [{ player: Player1, card: card(12, "H") }, { player: Player2, card: card(10, "D") }], winner: Player1 },
  ],
  bids: [bid(Player1, 3), bid(Player2, 0)],
  scores: { [Player1]: 13, [Player2]: 10 },
};
const MATCH_OVER_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: FINAL_ROUND3.tricks[2]!,
  actor: null,
  phase: "matchOver",
  history: [FINAL_ROUND3],
  result: scoreMatch([FINAL_ROUND3]),
  deck: [],
  roundTricks: [],
  bids: [],
  roundScores: { [Player1]: 13, [Player2]: 10 },
  difficulty: "expected",
};

// TASK-045 fixtures — the scoreboard display order + winner highlight.
// The bot leads on points (20 vs the human's 5); the human still holds more tricks.
const BOT_LEADS_POINTS: MatchSession = {
  ...MID_ROUND_SESSION,
  roundScores: { [Player1]: 5, [Player2]: 20 },
};
// Equal points (10 each), but the human took more tricks -> the human wins the tie-break.
const POINTS_TIE: MatchSession = {
  ...MID_ROUND_SESSION,
  roundScores: { [Player1]: 10, [Player2]: 10 },
};
// Equal points AND equal tricks -> a draw, so nobody is highlighted.
const EVEN_DRAW: MatchSession = {
  ...MID_ROUND_SESSION,
  history: [],
  roundTricks: [],
  roundScores: { [Player1]: 10, [Player2]: 10 },
};

afterEach(cleanup);

/** The scoreboard's column headers (trimmed), in order. */
function headers(): string[] {
  const table = screen.getByRole("table", { name: /scoreboard/i });
  return within(table)
    .getAllByRole("columnheader")
    .map((head) => (head.textContent ?? "").trim());
}

/** The column index whose header matches `name`. */
function column(name: RegExp): number {
  const index = headers().findIndex((head) => name.test(head));
  expect(index, `no column matching ${name} in [${headers().join(", ")}]`).toBeGreaterThanOrEqual(0);
  return index;
}

/** The text of the given seat's cell in the named column (indexed like the header row). */
function seatCell(seat: string, name: RegExp): string {
  const table = screen.getByRole("table", { name: /scoreboard/i });
  const row = within(table).getByRole("rowheader", { name: seat }).closest("tr")!;
  const cells = [
    within(row).getByRole("rowheader", { name: seat }),
    ...within(row).getAllByRole("cell"),
  ];
  return (cells[column(name)]!.textContent ?? "").trim();
}

describe("REQ-014 / REQ-013 AC3 (TST-074) — the points panel", () => {
  it("TST-074 shows a Points column and each player's Bid, with a non-colour hit/miss result and no round-winner display", () => {
    render(<PlayPage createSession={() => MID_ROUND_SESSION} botMoveDelayMs={100000} />);

    // a Points column (running total, REQ-011) and a Bid column (the round's prediction, REQ-010)
    expect(headers()).toContain("Points");
    expect(headers()).toContain("Bid");
    expect(headers().some((head) => /result/i.test(head))).toBe(true);

    // the running points are shown per seat
    expect(seatCell("You", /points/i)).toBe("11");
    expect(seatCell("Player2", /points/i)).toBe("2");

    // the current round's bid is shown, aligned one value per column
    expect(seatCell("You", /bid/i)).toBe("1");
    expect(seatCell("Player2", /bid/i)).toBe("1");

    // a non-colour result marker: the human's bid 1 == 1 trick taken -> a HIT (text, not colour)
    expect(seatCell("You", /result/i)).toMatch(/hit/i);
    // Player2's bid 1 != 0 tricks taken -> a MISS (text, not colour)
    expect(seatCell("Player2", /result/i)).toMatch(/miss/i);

    // the round-winner display is removed (REQ-011 retired it; REQ-014 AC2)
    expect(headers().some((head) => /round/i.test(head))).toBe(false);
    expect(headers().some((head) => /^R\d+$/.test(head))).toBe(false);
    const table = screen.getByRole("table", { name: /scoreboard/i });
    expect(within(table).queryByText(/wins? the round/i)).toBeNull();
  });

  it("TST-074 keeps the Tricks value behind the labelled aria-expanded disclosure, collapsed by default", () => {
    render(<PlayPage createSession={() => MID_ROUND_SESSION} botMoveDelayMs={100000} />);

    // a labelled disclosure (NOT a bare "+"), a stable accessible name, collapsed by default
    const toggle = screen.getByRole("button", { name: "Tricks" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    // collapsed: the tally is not displayed
    expect(seatCell("You", /tricks/i)).toBe("");

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    // TASK-048: the column is the CURRENT ROUND's tricks taken (the human won the round-2 trick so
    // far: 1), NOT the match-cumulative tally (which would be 2 — the round-1 trick plus this one).
    expect(seatCell("You", /tricks/i)).toBe("1");
    expect(seatCell("Player2", /tricks/i)).toBe("0");
  });

  it("TST-074 (RVW-506/603) the Result marker is provisional mid-round and final once the round is scored", () => {
    // mid-round: the outcome can still change, so the marker says so ("hit so far")
    const { unmount } = render(<PlayPage createSession={() => MID_ROUND_SESSION} botMoveDelayMs={100000} />);
    expect(seatCell("You", /result/i)).toMatch(/so far/i);
    unmount();

    // the round is scored (match over): the marker reads as final
    render(<PlayPage createSession={() => MATCH_OVER_SESSION} botMoveDelayMs={100000} />);
    const you = seatCell("You", /result/i);
    expect(you).toMatch(/hit/i);
    expect(you).not.toMatch(/so far/i);
  });
});

// TASK-045 (REQ-014 / REQ-103) — the scoreboard is a leaderboard: rows ordered winner → loser
// and the winner marked by a green surface AND a non-colour cue.
describe("TASK-045 — the scoreboard sorts winner → loser and marks the winner (REQ-014 / REQ-103)", () => {
  /** The scoreboard's seat names, in rendered (sorted) order. */
  function rowNames(): string[] {
    const table = screen.getByRole("table", { name: /scoreboard/i });
    return within(table)
      .getAllByRole("rowheader")
      .map((head) => (head.textContent ?? "").trim());
  }

  function scoreboard(): HTMLElement {
    return screen.getByRole("table", { name: /scoreboard/i });
  }

  /** jsdom normalises a hex `background` to `rgb(...)`; compare in the same form. */
  function toRgb(hex: string): string {
    const clean = hex.replace("#", "");
    const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
    return `rgb(${r}, ${g}, ${b})`;
  }

  it("TST-074 (TASK-045) orders the rows by points descending (winner → loser)", () => {
    render(<PlayPage createSession={() => BOT_LEADS_POINTS} botMoveDelayMs={100000} />);
    // Player2 leads on points, so it is listed FIRST (seat order would put "You" first)
    expect(rowNames()).toEqual(["Player2", "You"]);
  });

  it("TST-074 (TASK-045) breaks a points tie by total tricks", () => {
    render(<PlayPage createSession={() => POINTS_TIE} botMoveDelayMs={100000} />);
    // level on points (10 each); the human has more tricks -> listed first
    expect(rowNames()).toEqual(["You", "Player2"]);
  });

  it("TST-074 (TASK-045) marks the winner in green AND with a non-colour cue", () => {
    render(<PlayPage createSession={() => BOT_LEADS_POINTS} botMoveDelayMs={100000} />);

    const winnerRow = within(scoreboard()).getByRole("rowheader", { name: "Player2" }).closest("tr")!;
    // the non-colour cue is real text (REQ-103 SC 1.4.1), not colour alone
    expect(winnerRow.textContent).toMatch(/🏆 winner/i);
    // the row is tinted with the declared green token
    const winnerHead = within(winnerRow).getByRole("rowheader", { name: "Player2" }) as HTMLElement;
    expect(winnerHead.style.background).toBe(toRgb(colors.winnerSurface));
    // every cell of the winner row is tinted (a whole-row highlight)
    for (const tinted of Array.from(winnerRow.querySelectorAll<HTMLElement>("td, th"))) {
      expect(tinted.style.background).toBe(toRgb(colors.winnerSurface));
    }

    // the loser's row carries neither the colour nor the cue
    const loserRow = within(scoreboard()).getByRole("rowheader", { name: "You" }).closest("tr")!;
    expect(loserRow.textContent).not.toMatch(/🏆/);
    const loserHead = within(loserRow).getByRole("rowheader", { name: "You" }) as HTMLElement;
    expect(loserHead.style.background).not.toBe(toRgb(colors.winnerSurface));
  });

  it("TST-074 (TASK-045) highlights nobody on a draw (equal points and tricks)", () => {
    render(<PlayPage createSession={() => EVEN_DRAW} botMoveDelayMs={100000} />);
    const table = scoreboard();

    // no non-colour winner cue anywhere in the body
    expect(within(table).queryByText(/🏆/)).toBeNull();
    // and no row is tinted green
    for (const head of within(table).getAllByRole("rowheader")) {
      expect((head as HTMLElement).style.background).not.toBe(toRgb(colors.winnerSurface));
    }
  });
});
