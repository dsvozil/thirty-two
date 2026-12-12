// @vitest-environment jsdom
// Acceptance tests (atdd) for TASK-026 — the cleared table + trick history panel
// (REQ-013 AC1/AC2/AC3, DES-017) and the TST-073 definition in
// docs/sprints/sprint-05/test-strategy.md.
//
// REQ-013: after a trick resolves the table clears (the played cards leave the table when the
// next trick begins) and the finished trick is recorded in a history panel — the cards played
// and the winner, in order; each player's trick count is shown on demand behind a labelled,
// `aria-expanded` disclosure, collapsed by default. View-only: every value comes from the
// session (REQ-007 AC6) — the page re-implements no rule.
//
// Written BEFORE the history panel + the disclosure exist (Step 3.1): they fail while the
// play page renders no History region and shows the Tricks tally directly in the scoreboard.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

// Round 2, two players. Trick 1 is FINISHED (P1 led K♥, P2 answered 9♥ → P1 won it); the next
// trick has BEGUN (P1, the winner, led 7♦). So the table holds only the open trick's card and
// the finished trick belongs to the history (REQ-013 AC1/AC2).
const FINISHED_TRICK: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(13, "H") },
    { player: Player2, card: card(9, "H") },
  ],
  winner: Player1,
};

const CLEARED_TABLE_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [card(8, "C")] },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(7, "D") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  deck: deckWithout([card(13, "H"), card(9, "H"), card(7, "D"), card(8, "C")]),
  roundTricks: [FINISHED_TRICK],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

// Round 1, the human leads K♥ against one bot card; the trick (and the round) completes when
// the human plays and the bot answers (REQ-007 AC3) — a LIVE resolution through the engine.
const LIVE_ROUND1: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(13, "H")], [Player2]: [card(9, "H")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(13, "H"), card(9, "H")]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

/** A bot "thinks" then plays; flush its pending timer (tests pass botMoveDelayMs=0). */
async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

/** Play a card through the deliberate two-step interaction (RVW-116): select, then play. */
function playCard(name: string): void {
  const button = screen.getByRole("button", { name });
  fireEvent.click(button); // select
  fireEvent.click(button); // play
}

/**
 * A History record whose text content contains a card label (e.g. `K♥`).
 *
 * NOTE (TASK-067): a suit glyph is now its own coloured `<span>` (so ♥/♦ are red), which means
 * `getByText(/K♥/)` no longer matches — testing-library only sees an element's DIRECT text, not
 * text crossing an element boundary. The record is matched through its `textContent` instead.
 */
function historyRecordWith(label: string): string {
  const history = screen.getByRole("region", { name: "History" });
  const match = within(history)
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "")
    .find((text) => text.includes(label));
  expect(match, `a history record must contain ${label}`).toBeTruthy();
  return match as string;
}

afterEach(cleanup);

describe("REQ-013 AC1/AC2 (TST-073) — the table clears and the finished trick is recorded", () => {
  it("TST-073 clears the finished trick off the table and lists it (cards + winner) in History", () => {
    render(<PlayPage createSession={() => CLEARED_TABLE_SESSION} botMoveDelayMs={100000} />);

    // the table holds ONLY the open trick's card — the finished trick has cleared (AC1)
    const table = screen.getByRole("region", { name: "Table" });
    expect(within(table).getByText("7♦")).toBeTruthy();
    expect(within(table).queryByText("K♥")).toBeNull();
    expect(within(table).queryByText("9♥")).toBeNull();

    // the finished trick is recorded in History, cards and winner (AC1/AC2)
    expect(historyRecordWith("K♥")).toBeTruthy();
    expect(historyRecordWith("9♥")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "History" })).getByText(/You take the trick/i)).toBeTruthy();
  });

  it("TST-073 a LIVE trick resolution is appended to History with its winner", async () => {
    render(<PlayPage createSession={() => LIVE_ROUND1} botMoveDelayMs={0} />);

    // no finished trick yet — the history lists nothing
    const before = screen.getByRole("region", { name: "History" });
    expect(within(before).queryByText(/take the trick/i)).toBeNull();

    playCard("K♥"); // the human leads
    await flushBot(); // the bot answers 9♥ — the trick resolves

    const after = screen.getByRole("region", { name: "History" });
    // NOTE (TASK-067): the glyph is its own coloured element — match through textContent.
    expect(historyRecordWith("K♥")).toBeTruthy();
    expect(historyRecordWith("9♥")).toBeTruthy();
    expect(within(after).getByText(/You take the trick/i)).toBeTruthy();
  });
});

describe("REQ-013 AC3 (TST-073, TASK-073) — the trick count lives in the compact pane, not the panel", () => {
  it("TST-073 the points panel is a lean leaderboard — no Tricks column or disclosure (TASK-073)", () => {
    render(<PlayPage createSession={() => CLEARED_TABLE_SESSION} botMoveDelayMs={100000} />);

    // TASK-073 (user directive): the tricks are no longer duplicated in the points panel — there
    // is no "Tricks" disclosure and the panel carries only the Seat + Points columns.
    expect(screen.queryByRole("button", { name: "Tricks" })).toBeNull();
    const scoreboard = screen.getByRole("table", { name: /scoreboard/i });
    const headers = within(scoreboard)
      .getAllByRole("columnheader")
      .map((head) => (head.textContent ?? "").trim());
    expect(headers).toEqual(["Player", "Points"]);
  });

  it("TST-073 shows each opponent's trick count in the compact pane (REQ-007 AC10)", () => {
    render(<PlayPage createSession={() => CLEARED_TABLE_SESSION} botMoveDelayMs={100000} />);

    // Player1 won the single finished trick; the hidden Player2 pane shows its own (0) tricks.
    const pane = screen.getByLabelText("Player2 hand");
    expect(pane.querySelector<HTMLElement>('[data-pane="tricks"]')?.textContent).toContain("0 tricks");
  });
});
