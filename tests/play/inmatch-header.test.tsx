// @vitest-environment jsdom
// Acceptance test for TASK-056 / REQ-008 AC8 — the in-match header controls — plus REQ-009
// (the help overlay) and REQ-103 / REQ-018 (keyboard operability + the >= 44px touch floor).
// Defined as TST-102 in docs/sprints/sprint-08/test-strategy.md, shaped by DES-029 and the
// preview (docs/sprints/sprint-08/preview_ui_now.html, section A: Menu · How to play · New
// match in one row).
//
// Written BEFORE the header control exists (atdd, Step 3.1): today the play header renders
// Menu + New match only, so the "How to play" control is MISSING in the same header — this
// test fails on that assertion until the control is added. The pre-existing pause-menu /
// resume behaviour is exercised by the unchanged TST-046..049/058 suite.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** The 32 cards minus the given cards — a valid remaining deck for later rounds. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** A live match in play: the human leads round 1 with K♥ while the bot holds 9♥. */
const IN_MATCH: MatchSession = {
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

/** Render the app, start a match, and return the play page's header element. */
function startMatch(): HTMLElement {
  const { container } = render(<App createSession={() => IN_MATCH} botMoveDelayMs={0} />);
  fireEvent.click(screen.getByRole("button", { name: "Start match" }));
  const header = container.querySelector<HTMLElement>("header.game-header");
  expect(header).not.toBeNull();
  return header!;
}

afterEach(cleanup);

describe("REQ-008 AC8 (TST-102) — the in-match header offers Menu, How to play and New match", () => {
  it("TST-102 all three controls are in the same header (same role/type, adjacent); How to play opens the help", () => {
    const header = startMatch();

    // the three controls are all present IN THE SAME HEADER (REQ-008 AC8)
    const menu = within(header).getByRole("button", { name: "Menu" });
    const howToPlay = within(header).getByRole("button", { name: "How to play" });
    const newMatch = within(header).getByRole("button", { name: "New match" });

    // same control type / role (DES-029)
    expect(menu.tagName).toBe("BUTTON");
    expect(howToPlay.tagName).toBe("BUTTON");
    expect(newMatch.tagName).toBe("BUTTON");
    expect(howToPlay.getAttribute("type")).toBe("button");

    // adjacent — they share the header's single actions row
    expect(menu.parentElement).toBe(newMatch.parentElement);
    expect(howToPlay.parentElement).toBe(newMatch.parentElement);

    // reachable by keyboard (REQ-103) and keeping the >= 44px touch floor (REQ-018 AC2)
    howToPlay.focus();
    expect(document.activeElement).toBe(howToPlay);
    expect(Number.parseFloat(howToPlay.style.minHeight)).toBeGreaterThanOrEqual(44);

    // activating the header's How to play opens the help overlay (REQ-009)
    expect(screen.queryByRole("dialog", { name: "How to play" })).toBeNull();
    fireEvent.click(howToPlay);
    expect(screen.getByRole("dialog", { name: "How to play" })).toBeTruthy();
  });

  it("RVW-948 the header shows the 'Round N of M · trick x/y' progress meta", () => {
    const header = startMatch();
    // the IN_MATCH fixture is round 1 of a 16-round 2-player pyramid, on its first (1-card) trick
    expect(within(header).getByText(/Round 1 of 16 · trick 1\/1/)).toBeTruthy();
  });

  // RVW-1015 (REQ-007 / REQ-103): the lean match UI removed the only VISIBLE "whose turn" cue, so
  // a disabled hand read as broken. A SHORT turn cue rides the always-visible progress line; the
  // sr-only live region (StatusRegion) still announces for AT, so this cue is visual only.
  it("RVW-1015 shows a short VISIBLE turn cue on the header progress line", () => {
    const header = startMatch();
    const cue = header.querySelector<HTMLElement>(".game-header-turn");
    expect(cue, "the header must carry the visible turn cue").not.toBeNull();
    // the IN_MATCH fixture: the human leads the opening trick
    expect(cue!.textContent).toBe("You lead");
    // VISIBLE — never the sr-only clip pattern the StatusRegion uses
    expect(cue!.style.position).not.toBe("absolute");
    expect(within(header).getByText("You lead")).toBeTruthy();
  });
});
