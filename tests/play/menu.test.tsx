// @vitest-environment jsdom
// Acceptance tests for TASK-020 / REQ-008 (menu overlay) + REQ-103 (accessibility) and
// REQ-009 AC3 (Back to menu). Derived from REQ-008 AC1..AC7, REQ-009 AC3, REQ-103, DES-010
// (the overlay over a preserved board) and the TST-046..049, 053, 054, 058 definitions in
// docs/sprints/sprint-04/test-strategy.md.
//
// These are written BEFORE the overlay exists (atdd, Step 3.1): they render the real <App/>
// over deterministic fixture sessions and assert by role / accessible name. The match state
// is pinned by the injected `createSession` (and its call count, which is how TST-058 proves
// PlayPage is not remounted when the overlay opens and closes).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type CardValue,
  type MatchSession,
  type Suit,
} from "../../src/game";

const card = (value: CardValue, suit: Suit): Card => ({ value, suit });

/** The 32 cards minus the given cards — a valid remaining deck for later rounds. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** Round 1, the player leads a single 7♥ while the bot holds 3♥ (human's turn). */
const SESSION_A: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(7, "H")], [Player2]: [card(3, "H")] },
  trick: null,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(7, "H"), card(3, "H")]),
  roundTricks: [],
};

/** A distinct fresh deal: the player leads 2♣ instead of 7♥ — used to see a NEW match. */
const SESSION_B: MatchSession = {
  ...SESSION_A,
  hands: { [Player1]: [card(2, "C")], [Player2]: [card(3, "H")] },
  deck: deckWithout([card(2, "C"), card(3, "H")]),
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
  it("TST-046 opens on the menu with Start match + How to play, no hand and no turn line; Start match begins", () => {
    render(<App createSession={() => SESSION_A} botMoveDelayMs={0} />);

    // the menu is the entry screen (AC1)
    expect(screen.getByRole("button", { name: "Start match" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "How to play" })).toBeTruthy();
    // no match yet: no hand and no role="status" turn line
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("button", { name: "7♥" })).toBeNull();

    // Start match renders the play page and begins a match (AC2)
    startMatch();
    expect(statusText()).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "7♥" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start match" })).toBeNull();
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
    // the mid-match context line (RVW-153): round + whose turn
    expect(within(dialog).getByText(/Match in progress/)).toBeTruthy();
    expect(within(dialog).getByText(/Round 1 of 3/)).toBeTruthy();

    // Resume closes the overlay and the SAME match continues (AC4)
    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(statusText()).toBe(before);
    expect(screen.getByRole("button", { name: "7♥" })).toBeTruthy();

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
    expect(document.body.textContent).toContain("7♥"); // the paused match is untouched
    const confirm = screen.getByRole("button", { name: "Start new match" });

    // once confirmed, a FRESH match begins (a new deal)
    fireEvent.click(confirm);
    expect(calls).toBe(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(statusText()).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "2♣" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "7♥" })).toBeNull();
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
    expect(screen.getByRole("button", { name: "7♥" })).toBeTruthy();
  });
});
