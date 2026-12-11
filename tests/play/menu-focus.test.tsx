// @vitest-environment jsdom
// Regression tests for the modal focus behaviour of TASK-020 (DES-010 / RVW-148/154),
// updated for the N-seat session (TASK-025 / DEC-028): the Tab trap keeps focus inside the
// dialog, and Esc is a no-op on the on-load menu (there is no match to return to).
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

function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

const SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(13, "H")], [Player2]: [card(9, "H")] }, // K♥, 9♥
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

afterEach(cleanup);

describe("DES-010 focus trap / Esc semantics (RVW-148/RVW-154)", () => {
  it("Tab wraps focus inside the open dialog (first <-> last)", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={100000} />);
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    const resume = within(dialog).getByRole("button", { name: "Resume" });
    const howToPlay = within(dialog).getByRole("button", { name: "How to play" });

    // Tab from the last control wraps to the first
    howToPlay.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(document.activeElement).toBe(resume);

    // Shift+Tab from the first control wraps to the last
    resume.focus();
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(howToPlay);
  });

  it("Esc is a no-op on the on-load menu — there is no match to return to", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={0} />);
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeTruthy();
  });
});

// RVW-161 — the sprint-4 review found the menu→help→back→resume path lost focus to <body>:
// `handleHelp` overwrote the single gameplay opener with the Menu's own (soon-unmounted)
// "How to play" button. The gameplay opener must survive the whole cycle.
describe("RVW-161 focus survives the menu → help → back → resume cycle", () => {
  it("returning through the help keeps the gameplay opener and restores focus on Resume", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={100000} />);
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));

    const opener = screen.getByRole("button", { name: "Menu" });
    opener.focus();
    fireEvent.click(opener);

    // menu → help
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Menu" })).getByRole("button", { name: "How to play" }),
    );
    // help → back to menu: focus lands on the way back (How to play), not <body>
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "How to play" })).getByRole("button", { name: "Back to menu" }),
    );
    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(document.activeElement).toBe(within(menu).getByRole("button", { name: "How to play" }));

    // Resume → focus returns to the gameplay opener (never <body>)
    fireEvent.click(within(menu).getByRole("button", { name: "Resume" }));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(opener);
  });
});
