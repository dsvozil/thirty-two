// @vitest-environment jsdom
// Sprint-8 acceptance test (atdd) for TASK-054 — the **seat-coloured points panel**
// (REQ-014 AC4 / DES-026 / REQ-103, TST-104 in docs/sprints/sprint-08/test-strategy.md).
//
// Written BEFORE the panel is changed (Step 3.1): the assertions below fail while the Scoreboard
// still renders a **"Winner" column**, a **green winner marker** and **no `(Pn)` seat tag**.
//
// TST-104 — mid-match the points panel, when it renders, then:
//   * each row is marked by that player's **seat colour** (`theme.seatColors`) AND carries a
//     **non-colour cue** — a compact `(P1)`..`(P5)` tag plus the seat name (never colour alone);
//   * there is **no "winner" column** and **no green winner marker**;
//   * rows are sorted by points ("winner-first") throughout;
//   * the **winner is named only at match end** (mid-match shows no winner cue).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { seatColor } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  cardId,
  createDeck,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

// Four seats, round 2, mid-match. The running points deliberately differ from seat order so the
// "sorted by points (winner-first)" rule is observable: Player2 leads, then Player3, Player4, You.
const MID_MATCH: MatchSession = {
  players: [Player1, Player2, Player3, Player4],
  human: Player1,
  round: 2,
  roundFirstLeader: Player1,
  hands: {
    [Player1]: [],
    [Player2]: [card(8, "C")],
    [Player3]: [card(7, "C")],
    [Player4]: [card(9, "C")],
  },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(7, "D") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  deck: deckWithout([card(7, "D"), card(8, "C"), card(7, "C"), card(9, "C")]),
  roundTricks: [],
  bids: [bid(Player1, 0), bid(Player2, 1), bid(Player3, 0), bid(Player4, 0)],
  roundScores: { [Player1]: 5, [Player2]: 20, [Player3]: 12, [Player4]: 8 },
  difficulty: "expected",
};

// The match is over: Player2 is the engine-declared winner (most points).
const MATCH_OVER: MatchSession = {
  ...MID_MATCH,
  round: 3,
  trick: null,
  actor: null,
  phase: "matchOver",
  hands: { [Player1]: [], [Player2]: [], [Player3]: [], [Player4]: [] },
  roundTricks: [],
  result: {
    points: { [Player1]: 5, [Player2]: 20, [Player3]: 12, [Player4]: 8 },
    tricksWon: { [Player1]: 1, [Player2]: 4, [Player3]: 2, [Player4]: 1 },
    result: Player2,
  },
};

afterEach(cleanup);

/** The points panel's `<table>`. */
function scoreboard(): HTMLElement {
  return screen.getByRole("table", { name: /scoreboard/i });
}

/** The scoreboard's column headers (trimmed), in order. */
function headers(): string[] {
  return within(scoreboard())
    .getAllByRole("columnheader")
    .map((head) => (head.textContent ?? "").trim());
}

/** The rendered (sorted) seat names, with the `(Pn)` tag stripped. */
function rowNames(): string[] {
  return within(scoreboard())
    .getAllByRole("rowheader")
    .map((head) => (head.textContent ?? "").replace(/\(P\d\)/g, "").trim());
}

/** The `<th scope="row">` (the seat's identity cell) for a seat, by its displayed name. */
function seatHead(seat: string): HTMLElement {
  return within(scoreboard()).getByRole("rowheader", { name: seat }) as HTMLElement;
}

/** jsdom normalises a hex `background` to `rgb(...)`; compare in the same form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

describe("REQ-014 AC4 (TST-104) — the points panel marks players by seat colour + (Pn) tag", () => {
  it("TST-104 each row carries its seat tint AND a (Pn) tag with the seat name (never colour alone)", () => {
    render(<PlayPage createSession={() => MID_MATCH} botMoveDelayMs={100000} />);

    // The expected identity per seat, derived from the SAME 0-based seat index as the mapping
    // (seat order: Player1=0, Player2=1, Player3=2, Player4=3).
    const expected: readonly { seat: string; index: number }[] = [
      { seat: "Player2", index: 1 },
      { seat: "Player3", index: 2 },
      { seat: "Player4", index: 3 },
      { seat: "You", index: 0 },
    ];

    for (const { seat, index } of expected) {
      const head = seatHead(seat);
      // the seat tint is exposed and applied to the identity cell
      expect(head.dataset.seatColor).toBe(seatColor(index));
      expect(head.style.background).toBe(toRgb(seatColor(index)));
      // a NON-COLOUR cue: the compact (Pn) tag AND the seat name (REQ-103 — never colour alone)
      expect(head.textContent).toContain(`(P${index + 1})`);
      expect(head.textContent).toContain(seat);
      // RVW-940: the seat SWATCH is present in the row header (the same element the overlay uses)
      const swatch = head.querySelector<HTMLElement>(".seat-swatch");
      expect(swatch).not.toBeNull();
      expect(swatch!.style.background).toBe(toRgb(seatColor(index)));
      // RVW-939: the name is wrapped in `.pname` so the phone breakpoint can hide it
      expect(head.querySelector(".pname")?.textContent).toBe(seat);
    }
  });

  it("TST-104 has no 'winner' column and no green winner marker", () => {
    render(<PlayPage createSession={() => MID_MATCH} botMoveDelayMs={100000} />);

    // no "winner" column header
    expect(headers().some((head) => /winner/i.test(head))).toBe(false);

    // no green winner marker anywhere in the panel (every body cell is a declared seat tint)
    const allowed = new Set([...MID_MATCH.players.map((_, index) => toRgb(seatColor(index))), ""]);
    for (const cell of Array.from(scoreboard().querySelectorAll<HTMLElement>("tbody td, tbody th"))) {
      expect(allowed.has(cell.style.background)).toBe(true);
    }

    // no winner cue (text or trophy) mid-match
    const panel = scoreboard().closest(".scoreboard-wrap") as HTMLElement;
    expect(within(panel).queryByText(/winner/i)).toBeNull();
    expect(within(panel).queryByText(/🏆/)).toBeNull();
  });

  it("TST-104 sorts the rows by points (winner-first) throughout", () => {
    render(<PlayPage createSession={() => MID_MATCH} botMoveDelayMs={100000} />);
    // points: P2 20 > P3 12 > P4 8 > You 5 — a different order from the seat order.
    expect(rowNames()).toEqual(["Player2", "Player3", "Player4", "You"]);
  });

  it("TST-104 names the winner only at match end (mid-match shows no winner cue)", () => {
    const mid = render(<PlayPage createSession={() => MID_MATCH} botMoveDelayMs={100000} />);
    const midPanel = scoreboard().closest(".scoreboard-wrap") as HTMLElement;
    expect(within(midPanel).queryByText(/wins?\b/i)).toBeNull();
    mid.unmount();

    render(<PlayPage createSession={() => MATCH_OVER} botMoveDelayMs={100000} />);
    const panel = scoreboard().closest(".scoreboard-wrap") as HTMLElement;
    // the winner is NAMED at match end (the engine's result), with a non-colour cue
    expect(within(panel).getByText(/Player2 wins/i)).toBeTruthy();
  });
});
