// @vitest-environment jsdom
// Acceptance tests for TASK-020 / REQ-008 (menu overlay) + REQ-103 (accessibility) and
// REQ-009 AC3 (Back to menu), updated for the N-seat session (TASK-025 / DEC-028) and the
// new player-count selector (REQ-008 AC1 / REQ-012).
// Derived from REQ-008 AC1..AC7, REQ-009 AC3, REQ-103, DES-010 and the TST-046..049, 053,
// 054, 058 definitions in docs/sprints/sprint-04/test-strategy.md.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type Rank,
  type MatchSession,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** The 32 cards minus the given cards — a valid remaining deck for later rounds. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** Round 1, the player leads a single K♥ while the bot holds 9♥ (human's turn). */
const SESSION_A: MatchSession = {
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

/** A distinct fresh deal: the player leads 8♣ instead of K♥ — used to see a NEW match. */
const SESSION_B: MatchSession = {
  ...SESSION_A,
  hands: { [Player1]: [card(8, "C")], [Player2]: [card(9, "H")] },
  deck: deckWithout([card(8, "C"), card(9, "H")]),
};

/** The status region's rendered text (the turn / result line). */
function statusText(): string {
  return screen.getByRole("status").textContent ?? "";
}

/** Start a match on the rendered <App/>, returning nothing (the play page mounts). */
function startMatch(): void {
  fireEvent.click(screen.getByRole("button", { name: "Start match" }));
}

afterEach(cleanup);

describe("REQ-008 AC1/AC2 (TST-046) — the app opens on the menu; Start match begins a match", () => {
  it("TST-046 opens on the menu with a player-count selector, Start match + How to play, no hand and no turn line", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);

    // the menu is the entry screen (AC1)
    expect(screen.getByRole("button", { name: "Start match" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "How to play" })).toBeTruthy();
    // the player-count selector offers 2–5 and defaults to 2 (AC1) — a compact dropdown (TASK-047)
    const group = screen.getByRole("group", { name: "Players" });
    const select = within(group).getByRole("combobox", { name: "Players" }) as HTMLSelectElement;
    for (const count of [2, 3, 4, 5]) {
      expect(within(select).getByRole("option", { name: `${count} players` })).toBeTruthy();
    }
    expect(select.value).toBe("2");
    // no match yet: no hand and no role="status" turn line
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("button", { name: "K♥" })).toBeNull();

    // Start match renders the play page and begins a match (AC2)
    startMatch();
    expect(statusText()).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "K♥" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start match" })).toBeNull();
  });

  it("TST-046 the player-count selector starts a match with that many seats (REQ-012)", () => {
    // no injected session: the real startMatch uses the chosen player count
    render(<App botMoveDelayMs={100000} />);

    const group = screen.getByRole("group", { name: "Players" });
    fireEvent.change(within(group).getByRole("combobox", { name: "Players" }), {
      target: { value: "4" },
    });
    startMatch();

    // 4 seats: the human plus three bots. Round 1 is the blind reveal (TASK-050), so the three
    // bots' single cards are shown FACE-UP (role="img") and the human's own hand is hidden.
    expect(screen.getAllByRole("img", { name: /[♥♦♠♣]/ })).toHaveLength(3);
    const scoreboard = screen.getByRole("table", { name: /score/i });
    expect(within(scoreboard).getAllByRole("rowheader")).toHaveLength(4);
    expect(within(scoreboard).getByRole("rowheader", { name: "Player4" })).toBeTruthy();
  });
});

describe("REQ-008 AC3/AC4 (TST-047) — the Menu opener + Resume preserve a live match", () => {
  it("TST-047 the Menu control opens the pause menu (Resume + context line); Resume/Esc close it and the match continues", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={100000} />);
    startMatch();
    const before = statusText();
    expect(before).toMatch(/you lead/i);

    // the play page's Menu opener shows the pause menu over the live match (AC3)
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(within(dialog).getByRole("button", { name: "Resume" })).toBeTruthy();
    // the mid-match context line (RVW-153): round + whose turn. RVW-801/806: the total is the
    // match's real round count (the full pyramid 2·M = 16 for 2 players), not the retired "3".
    expect(within(dialog).getByText(/Match in progress/)).toBeTruthy();
    expect(within(dialog).getByText(/Round 1 of 16/)).toBeTruthy();

    // Resume closes the overlay and the SAME match continues (AC4)
    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(statusText()).toBe(before);
    expect(screen.getByRole("button", { name: "K♥" })).toBeTruthy();

    // Esc on the pause menu also closes it (AC4)
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Menu" }), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(statusText()).toBe(before);
  });
});

describe("REQ-008 AC6 (TST-048) — New match over a live match requires confirmation", () => {
  it("TST-048 New match asks first; until confirmed the paused match is untouched, then a fresh match begins", () => {
    let calls = 0;
    const createSession = (): MatchSession => (calls++ === 0 ? SESSION_A : SESSION_B);
    render(<App createSession={createSession} botMoveDelayMs={100000} />);
    startMatch(); // PlayPage mounts -> createSession call #1
    expect(calls).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    fireEvent.click(within(dialog).getByRole("button", { name: "New match" }));

    // a confirmation is required — nothing has been discarded yet
    expect(calls).toBe(1);
    expect(document.body.textContent).toContain("K♥"); // the paused match is untouched
    const confirm = screen.getByRole("button", { name: "Start new match" });

    // once confirmed, a FRESH match begins (a new deal)
    fireEvent.click(confirm);
    expect(calls).toBe(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(statusText()).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "8♣" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "K♥" })).toBeNull();
  });
});

describe("REQ-008 AC5 / REQ-009 AC3 (TST-049) — the menu ↔ help cycle works both ways", () => {
  it("TST-049 How to play opens the help overlay; Back to menu returns; and round again", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);

    fireEvent.click(screen.getByRole("button", { name: "How to play" }));
    const help = screen.getByRole("dialog", { name: "How to play" });
    expect(within(help).getByRole("heading", { name: "How to play" })).toBeTruthy();

    fireEvent.click(within(help).getByRole("button", { name: "Back to menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(within(menu).getByRole("button", { name: "Start match" })).toBeTruthy();

    // the cycle works the other way too
    fireEvent.click(within(menu).getByRole("button", { name: "How to play" }));
    expect(screen.getByRole("dialog", { name: "How to play" })).toBeTruthy();
  });
});

describe("REQ-103 (TST-053) — the menu and help are keyboard-operable", () => {
  it("TST-053 every menu/help control is reachable and its activation runs the handler", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);

    const start = screen.getByRole("button", { name: "Start match" });
    const howToPlay = screen.getByRole("button", { name: "How to play" });

    // reachable by focus
    start.focus();
    expect(document.activeElement).toBe(start);
    howToPlay.focus();
    expect(document.activeElement).toBe(howToPlay);

    // activation runs the handler (jsdom runs no default Enter/Space action — TST-037 note)
    fireEvent.click(howToPlay);
    const back = screen.getByRole("button", { name: "Back to menu" });
    back.focus();
    expect(document.activeElement).toBe(back);
    fireEvent.click(back);
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeTruthy();
  });

  it("TST-053 (RVW-158) the overlay controls keep the play page's >= 44px touch floor", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);
    const controls = [
      screen.getByRole("button", { name: "Start match" }),
      screen.getByRole("button", { name: "How to play" }),
    ];
    for (const control of controls) {
      expect(Number.parseFloat(control.style.minHeight)).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("REQ-103 / DES-010 (TST-054) — the overlay is a modal surface over an inert background", () => {
  it("TST-054 role=dialog + aria-modal + name, focus moves in, background inert, focus returns to the opener", () => {
    const { container } = render(<App createSession={() => SESSION_A} botMoveDelayMs={100000} />);
    startMatch();

    const opener = screen.getByRole("button", { name: "Menu" });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    // focus moved INTO the overlay (RVW-154)
    expect(dialog.contains(document.activeElement)).toBe(true);
    // the play page behind is inert, so a covered control cannot be operated (RVW-148)
    expect(container.querySelector("[inert]")).not.toBeNull();

    // closing returns focus to the control that opened it (RVW-154)
    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

describe("DES-010 / DEC-023 (TST-058) — the overlay does not remount the board", () => {
  it("TST-058 opening and closing the overlay never remounts PlayPage (the match is the same)", () => {
    let calls = 0;
    const createSession = (): MatchSession => {
      calls += 1;
      return SESSION_A;
    };
    render(<App createSession={createSession} botMoveDelayMs={100000} />);
    startMatch();
    expect(calls).toBe(1);

    for (let i = 0; i < 2; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Menu" }));
      const dialog = screen.getByRole("dialog", { name: "Menu" });
      fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    }

    // a remount would call createSession again — it was never called a second time
    expect(calls).toBe(1);
    // and the match is still the same deal
    expect(screen.getByRole("button", { name: "K♥" })).toBeTruthy();
  });
});

describe("REQ-008 (TST-078) — the menu credits the game's origin", () => {
  it("TST-078 the entry menu shows the credit line naming its inspiration", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    // the credit line (TASK-030, moreideas #10): the game and its inspiration
    expect(dialog.textContent).toContain("inspired by Neanderthaler, dsvozil");
  });
});

// RVW-166 — the menu's context line must not read "Match in progress … the match is over"
// once the paused match is finished.
const MATCH_OVER: MatchSession = {
  ...SESSION_A,
  round: 3,
  phase: "matchOver",
  actor: null,
  trick: null,
  hands: { [Player1]: [], [Player2]: [] },
};

describe("RVW-166 — the menu's context line branches on match over", () => {
  it("shows 'Match over' (never 'Match in progress') when the paused match is finished", () => {
    render(<App createSession={() => MATCH_OVER} botMoveDelayMs={100000} />);
    startMatch();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(within(dialog).getByText(/Match over/)).toBeTruthy();
    expect(within(dialog).queryByText(/Match in progress/)).toBeNull();
  });
});

// RVW-801/806 — the pause menu's round total is DERIVED from the running session, so a shorter
// match (an explicit `rounds`) shows its own count, never the retired fixed "3".
describe("RVW-801/806 — the pause menu derives its round total from the session", () => {
  it("a 3-round session shows 'Round 1 of 3' (derived, not the pyramid default)", () => {
    const threeRounds: MatchSession = { ...SESSION_A, rounds: 3 };
    render(<App createSession={() => threeRounds} botMoveDelayMs={100000} />);
    startMatch();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(within(dialog).getByText(/Round 1 of 3\b/)).toBeTruthy();
  });
});
