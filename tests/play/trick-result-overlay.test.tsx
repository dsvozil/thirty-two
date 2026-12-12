// @vitest-environment jsdom
// Sprint-8 acceptance tests (atdd) for TASK-053 — the trick-result overlay (REQ-007 AC9 / REQ-011
// scoring / DES-024). Written BEFORE the overlay exists (Step 3.1): the assertions below fail
// while PlayPage renders no `role="dialog"` trick-result overlay.
//
//   * TST-097 — after the last card of a trick, a `role="dialog"` overlay shows the cards played
//     (each tinted by the player's seat colour), the trick winner, and, per player, the round
//     points and tricks taken.
//   * TST-098 — the round-points column ALWAYS shows the equation `bonus + tricks = score`
//     (a hit: `10 + 2 = 12`; a miss: `0 + 1 = 1`).
//   * TST-099 — the overlay dismisses on any click (the scrim), Continue or Esc, moving focus
//     into it on open and restoring it on dismiss.
//
// The overlay reads EXISTING session selectors only — no rule logic in the view (REQ-007 AC6).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  Player3,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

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

afterEach(cleanup);

// ---------------------------------------------------------------------------
// Fixture: 3 players, round 4 (r = 4). Two tricks are already resolved (both won by Player1);
// the third trick is open — Player2 led K♠, Player3 answered 9♣, and the HUMAN (Player1) is to
// answer with 7♣. Player2 wins it (K♠). Bids: P1 bid 2 (a HIT: 10 + 2 = 12), P2 bid 0 (a MISS
// with 1 trick: 0 + 1 = 1), P3 bid 0 (0 + 0 = 0). After the human plays, the round is unfinished
// (3 tricks of 4) so the trick-result overlay is shown.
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

// ---------------------------------------------------------------------------
// Fixture: 2 players, round 3 (r = 3). One trick resolved (Player1); the current trick is open —
// Player1 led 8♣ and the BOT (Player2) answers K♣, winning it. A bot completes the trick, so no
// human-play focus move interferes with the focus-restoration assertions of TST-099.
// ---------------------------------------------------------------------------
const RESOLVED_TRICK_A: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "S") }, // A♠
    { player: Player2, card: card(7, "D") }, // 7♦
  ],
  winner: Player1,
};

const BOT_COMPLETES: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  rounds: 16,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(9, "H")], [Player2]: [card(13, "C")] },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(8, "C") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  roundTricks: [RESOLVED_TRICK_A],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  roundScores: {},
  difficulty: "expected",
};

/** The trick-result dialog, once it is open. */
function resultDialog(): HTMLElement {
  return screen.getByRole("dialog", { name: /trick won by/i });
}

describe("REQ-007 AC9 (TST-097) — the trick-result overlay shows cards, winner and round points", () => {
  it("TST-097 after the last card a role=dialog overlay shows the played cards, the winner and per-player round points + tricks", async () => {
    render(<PlayPage createSession={() => HUMAN_COMPLETES} botMoveDelayMs={0} />);
    // the overlay is not up before the trick resolves
    expect(screen.queryByRole("dialog", { name: /trick won by/i })).toBeNull();

    playCard("7♣"); // the human answers; Player2 wins the trick (K♠)
    await flushBot();

    const dialog = resultDialog();
    expect(dialog.getAttribute("aria-modal")).toBe("true");

    // (a) the cards played are shown inside the overlay, each in its own seat area
    expect(within(dialog).getByText("K♠")).toBeTruthy();
    expect(within(dialog).getByText("9♣")).toBeTruthy();
    expect(within(dialog).getByText("7♣")).toBeTruthy();
    // each played-card slot is tinted by its seat's colour (theme.seatColors)
    expect(dialog.querySelectorAll("[data-seat-color]").length).toBe(3);

    // (b) the trick winner is named
    expect(within(dialog).getByText(/winner/i)).toBeTruthy();

    // (c) per player, the round points and the tricks taken (one row per seat)
    expect(within(dialog).getByText(/round points/i)).toBeTruthy();
    expect(within(dialog).getByText("Tricks this round")).toBeTruthy();
    for (const seat of ["You", "Player2", "Player3"]) {
      expect(within(dialog).getAllByText(seat).length).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("REQ-007 AC9 / REQ-011 (TST-098) — the round-points column is gated to a complete round", () => {
  // TASK-068 (before: TST-098 asserted the equation `10 + 2 = 12` MID-ROUND — the defect: the
  // +10 bonus was applied to the PARTIAL, in-progress tricks. After: the equation appears only
  // when the round is complete; mid-round the column shows the running tricks + a "not final" note.)
  it("TST-098 mid-round shows NO equation (no premature +10), only running tricks + the not-final note", async () => {
    render(<PlayPage createSession={() => HUMAN_COMPLETES} botMoveDelayMs={0} />);
    playCard("7♣");
    await flushBot();

    const dialog = resultDialog();
    // the equation is NOT present while the round is incomplete — no bonus is applied
    expect(within(dialog).queryAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(0);
    expect(within(dialog).queryByText("10 + 2 = 12")).toBeNull();
    // the running tricks are shown, with the "points not final yet" note
    expect(within(dialog).getAllByText(/so far/i).length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText(/in progress/i)).toBeTruthy();
    expect(within(dialog).getByText(/not final/i)).toBeTruthy();
  });
});

describe("REQ-007 AC9 (TST-099) — the overlay is dismissible and moves/restores focus", () => {
  it("TST-099 Esc closes the overlay and restores focus to the control that opened it", async () => {
    render(<PlayPage createSession={() => BOT_COMPLETES} botMoveDelayMs={0} />);
    const opener = screen.getByRole("button", { name: "Menu" });
    opener.focus(); // the control focused when the overlay opens

    await flushBot(); // the bot completes the trick -> the overlay opens

    const dialog = resultDialog();
    // focus moved INTO the overlay on open
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: /trick won by/i })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("TST-099 the Continue control closes the overlay and restores focus", async () => {
    render(<PlayPage createSession={() => BOT_COMPLETES} botMoveDelayMs={0} />);
    const opener = screen.getByRole("button", { name: "Menu" });
    opener.focus();
    await flushBot();

    const dialog = resultDialog();
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.click(within(dialog).getByRole("button", { name: "Continue" }));

    expect(screen.queryByRole("dialog", { name: /trick won by/i })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("TST-099 a click on the scrim closes the overlay and restores focus", async () => {
    render(<PlayPage createSession={() => BOT_COMPLETES} botMoveDelayMs={0} />);
    const opener = screen.getByRole("button", { name: "Menu" });
    opener.focus();
    await flushBot();

    const dialog = resultDialog();
    const scrim = dialog.parentElement!;
    fireEvent.click(scrim);

    expect(screen.queryByRole("dialog", { name: /trick won by/i })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

// ---------------------------------------------------------------------------
// RVW-928 / RVW-942 / RVW-938 — the round-FINAL trick still shows the overlay; the board is
// inert while it is open; the result panel is wider than the 360px menu/help cap.
// ---------------------------------------------------------------------------

/** A one-round, two-player match whose FIRST trick is also its LAST (the round completes and
 *  the match is over): the human leads A♥, the bot answers 9♥. */
const FINAL_TRICK_MATCH: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  rounds: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(14, "H")], [Player2]: [card(9, "H")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  roundTricks: [],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  roundScores: {},
  difficulty: "expected",
};

describe("RVW-928 — the overlay shows for a round's FINAL trick (REQ-007 AC9 is unconditional)", () => {
  it("RVW-928 opens the overlay for the last trick of a round (and reads as its round's last trick)", async () => {
    render(<PlayPage createSession={() => FINAL_TRICK_MATCH} botMoveDelayMs={0} />);
    expect(screen.queryByRole("dialog", { name: /trick won by/i })).toBeNull();

    playCard("A♥"); // the human leads the round's only trick
    await flushBot(); // the bot answers; the round — and the match — complete

    const dialog = resultDialog();
    expect(within(dialog).getByText("A♥")).toBeTruthy();
    // the final trick is the round's LAST trick, not "Trick 0"
    expect(within(dialog).getByText(/Trick 1 of round 1/)).toBeTruthy();
  });
});

describe("RVW-942 — the board is inert while the result overlay is open", () => {
  it("RVW-942 applies inert to the board only while the overlay is open (mirrors App)", async () => {
    const { container } = render(<PlayPage createSession={() => BOT_COMPLETES} botMoveDelayMs={0} />);
    const board = container.querySelector<HTMLElement>(".play-board");
    expect(board).not.toBeNull();
    // closed: the board is interactive (not inert)
    expect(board!.hasAttribute("inert")).toBe(false);

    await flushBot(); // the bot completes a trick -> the overlay opens
    resultDialog();

    // open: the covered board is inert, so it is neither focusable nor announced
    expect(board!.hasAttribute("inert")).toBe(true);
  });
});

describe("RVW-938 — the result panel is wider than the menu/help panel", () => {
  it("RVW-938 gives the result overlay a ~600px max-width (the menu/help stay at 360px)", async () => {
    render(<PlayPage createSession={() => BOT_COMPLETES} botMoveDelayMs={0} />);
    await flushBot();
    const panel = resultDialog();
    expect(Number.parseFloat(panel.style.maxWidth)).toBe(600);
  });
});
