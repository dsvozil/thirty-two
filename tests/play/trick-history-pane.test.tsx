// @vitest-environment jsdom
// Sprint-8 acceptance tests (atdd) for TASK-057 — the **trick history panel** made
// **newest-first** and **scrollable** (REQ-013 AC2 / DES-028, TST-103 in
// docs/sprints/sprint-08/test-strategy.md).
//
// Written BEFORE the view change (Step 3.1): while `TrickHistory` still lists the finished
// tricks oldest-first in an unbounded `<ol>`, the assertions below fail — the first record is
// the OLDEST, and there is no scrollable, keyboard-reachable pane sized to five records.
//
// TST-103 — given a match with more than five finished tricks, when the history panel renders,
//   then (a) the most recent trick is first, (b) the pane shows at most five records at once
//   (bounded, scrollable, keyboard-reachable), and (c) the full history is retained.
//
// View-only (REQ-007 AC6 / DES-028): the order is a presentation of the session's own finished
// tricks — the page resolves no rule.
import { cleanup, render, screen, within } from "@testing-library/react";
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

/** One two-player trick the human (P1) leads and wins — cards kept distinct per trick. */
function trick(leader: Card, answer: Card): Trick {
  return {
    leader: Player1,
    plays: [
      { player: Player1, card: leader },
      { player: Player2, card: answer },
    ],
    winner: Player1,
  };
}

// SIX finished tricks, in play order (oldest first). Each trick's LEADER card is unique, so a
// rendered record is identifiable by its leader's card label (e.g. `7♣`, `9♣`, `J♣`, `K♣`,
// `7♠`, `9♠`) and the newest-first order is unambiguous.
const TRICKS_IN_PLAY_ORDER: readonly Trick[] = [
  trick(card(7, "C"), card(8, "C")),
  trick(card(9, "C"), card(10, "C")),
  trick(card(11, "C"), card(12, "C")),
  trick(card(13, "C"), card(14, "C")),
  trick(card(7, "S"), card(8, "S")),
  trick(card(9, "S"), card(10, "S")),
];

/** The leader cards in play order, oldest first. */
const LEADER_LABELS_IN_PLAY_ORDER = ["7♣", "9♣", "J♣", "K♣", "7♠", "9♠"] as const;

const HAND_CARD = card(11, "S");
const SIX_FINISHED_TRICKS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [HAND_CARD] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([...TRICKS_IN_PLAY_ORDER.flatMap((t) => t.plays.map((p) => p.card)), HAND_CARD]),
  roundTricks: [...TRICKS_IN_PLAY_ORDER],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

/** The rendered history records, in DOM order (as the pane lists them). */
function historyRecords(): string[] {
  const history = screen.getByRole("region", { name: "History" });
  return within(history)
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

afterEach(cleanup);

describe("REQ-013 AC2 (TST-103) — the history lists the finished tricks newest-first", () => {
  it("TST-103 the most recent finished trick is first and the oldest is last", () => {
    render(<PlayPage createSession={() => SIX_FINISHED_TRICKS} botMoveDelayMs={100000} />);

    const records = historyRecords();
    // the full history is retained (all six finished tricks)
    expect(records).toHaveLength(LEADER_LABELS_IN_PLAY_ORDER.length);

    // newest-first: the DOM order is the reverse of the play order
    const expected = [...LEADER_LABELS_IN_PLAY_ORDER].reverse();
    records.forEach((record, index) => {
      expect(record).toContain(expected[index]!);
    });

    // explicitly: the most recent (9♠) is first; the oldest (7♣) is last
    expect(records[0]).toContain("9♠");
    expect(records[records.length - 1]).toContain("7♣");
  });
});

describe("REQ-013 AC2 (TST-103) — the pane shows at most five records at once", () => {
  it("TST-103 the pane is scrollable, keyboard-reachable and sized to five records", () => {
    render(<PlayPage createSession={() => SIX_FINISHED_TRICKS} botMoveDelayMs={100000} />);

    // the scroll region is reachable by keyboard (REQ-103) and labelled for the user
    const pane = screen.getByRole("region", { name: /newest first, scrollable/i });
    expect(pane.tabIndex).toBe(0);

    // it scrolls rather than growing the page
    expect((pane as HTMLElement).style.overflowY).toBe("auto");

    // the visible window fits exactly five records (at most five at once)
    const bounded = Number.parseFloat((pane as HTMLElement).style.maxHeight);
    expect(bounded).toBeGreaterThan(0);
    const records = within(pane).getAllByRole("listitem");
    expect(records).toHaveLength(LEADER_LABELS_IN_PLAY_ORDER.length); // full history retained
    // RVW-946: a record uses a MIN height (a wrapped record grows), not a fixed line-height.
    const rowHeight = Number.parseFloat((records[0] as HTMLElement).style.minHeight);
    expect(rowHeight).toBeGreaterThan(0);
    expect(bounded / rowHeight).toBe(5);
  });

  it("TST-103 shows a 'scroll for older' hint when the history exceeds the visible window (RVW-946)", () => {
    render(<PlayPage createSession={() => SIX_FINISHED_TRICKS} botMoveDelayMs={100000} />);
    // more than HISTORY_VISIBLE_ROWS (5) records -> the reader is told to scroll for older ones
    expect(screen.getByText(/scroll for older tricks/i)).toBeTruthy();
  });
});
