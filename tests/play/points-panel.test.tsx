// @vitest-environment jsdom
// Acceptance test (atdd) for TASK-027 — the points panel (REQ-014, REQ-011, DES-017)
// and the TST-074 definition in docs/sprints/sprint-05/test-strategy.md.
//
// TASK-073 (REQ-014, user directive): the points panel is now a **LEAN TOTAL LEADERBOARD** — only
// the seat identity and the running total **Points** (REQ-011), sorted winner-first. The **Bid**,
// **Result** and **Tricks** columns are REMOVED (the bids/tricks live in the compact pane
// REQ-007 AC10 and the round-sumup overlay REQ-007 AC9). The round-winner display is gone
// (REQ-014 AC2); the winner is named only at match end (REQ-014 AC4). View-only: every value
// comes from the session (REQ-007 AC6).
//
// Written BEFORE the points panel exists (Step 3.1): it fails while Scoreboard renders only the
// Player / Points / Tricks columns (no Bid, no Result).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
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

// TASK-045 fixtures — the scoreboard display order.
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

describe("REQ-014 (TST-074, TASK-073) — the points panel is a lean total leaderboard", () => {
  it("TST-074 shows only the seat + the total Points column — no Bid, Result or Tricks column", () => {
    render(<PlayPage createSession={() => MID_ROUND_SESSION} botMoveDelayMs={100000} />);

    // TASK-073 (user directive): the panel is a LEAN leaderboard — the seat (the row header) and
    // the running total Points (REQ-011) only. Bid / Result / Tricks are REMOVED (the bids/tricks
    // live in the compact pane REQ-007 AC10 and the round-sumup overlay REQ-007 AC9).
    expect(headers()).toEqual(["Player", "Points"]);

    // the running points are shown per seat (REQ-011)
    expect(seatCell("You", /points/i)).toBe("11");
    expect(seatCell("Player2", /points/i)).toBe("2");

    // no "Tricks" disclosure control remains in the panel (the tally lives in the compact pane)
    expect(screen.queryByRole("button", { name: "Tricks" })).toBeNull();

    // the round-winner display is removed (REQ-011 retired it; REQ-014 AC2)
    expect(headers().some((head) => /round/i.test(head))).toBe(false);
    expect(headers().some((head) => /^R\d+$/.test(head))).toBe(false);
    const table = screen.getByRole("table", { name: /scoreboard/i });
    expect(within(table).queryByText(/wins? the round/i)).toBeNull();
  });

  it("TST-074 stays a lean leaderboard at match end and names the winner (REQ-014 AC4)", () => {
    render(<PlayPage createSession={() => MATCH_OVER_SESSION} botMoveDelayMs={100000} />);

    // the panel keeps only Seat + Points even once the match is scored (TASK-073)
    expect(headers()).toEqual(["Player", "Points"]);
    // the winner is NAMED only at match end (the engine's result, REQ-011 AC2 / REQ-014 AC4)
    expect(within(screen.getByRole("table", { name: /scoreboard/i }).closest(".scoreboard-wrap") as HTMLElement).getByText(/You wins/i)).toBeTruthy();
  });
});

// TASK-045 / TASK-054 (REQ-014 / REQ-103) — the scoreboard is a leaderboard: rows ordered
// winner → loser, each row marked by its SEAT colour with a non-colour (Pn) tag + name. The
// "winner" column and the green winner marker are removed (REQ-014 AC4, sprint 8); the winner
// is named only at match end.
describe("TASK-045 — the scoreboard sorts winner → loser and marks each row (REQ-014 / REQ-103)", () => {
  /** The scoreboard's seat names, in rendered (sorted) order, with the (Pn) tag stripped. */
  function rowNames(): string[] {
    const table = screen.getByRole("table", { name: /scoreboard/i });
    return within(table)
      .getAllByRole("rowheader")
      .map((head) => (head.textContent ?? "").replace(/\(P\d\)/g, "").trim());
  }

  function scoreboard(): HTMLElement {
    return screen.getByRole("table", { name: /scoreboard/i });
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

  it("TST-074 (TASK-054) marks every row with its seat colour AND a non-colour (Pn) tag — no winner column", () => {
    render(<PlayPage createSession={() => BOT_LEADS_POINTS} botMoveDelayMs={100000} />);

    // the explicit "winner" column is gone (REQ-014 AC4)
    expect(headers().some((head) => /winner/i.test(head))).toBe(false);

    // each row carries a compact (Pn) tag + a seat colour (never colour alone, REQ-103)
    for (const seat of ["Player2", "You"]) {
      const head = within(scoreboard()).getByRole("rowheader", { name: seat }) as HTMLElement;
      expect(head.textContent).toMatch(/\(P\d\)/);
      expect(head.textContent).toContain(seat);
      expect(head.dataset.seatColor).toBeTruthy();
    }
  });

  it("TST-074 (TASK-054) shows no green winner marker and no winner cue mid-match", () => {
    render(<PlayPage createSession={() => BOT_LEADS_POINTS} botMoveDelayMs={100000} />);
    const table = scoreboard();
    // no trophy, no "winner" text and no "wins" cue before the match ends (the winner is named
    // only at match end, REQ-011 AC2 / REQ-014 AC4)
    expect(within(table).queryByText(/🏆/)).toBeNull();
    expect(within(table).queryByText(/winner/i)).toBeNull();
    expect(within(table).queryByText(/wins?\b/i)).toBeNull();
  });
});
