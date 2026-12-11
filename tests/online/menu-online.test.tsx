// @vitest-environment jsdom
// TST-083 — the menu offers a separate, keyboard-accessible "Play online" mode (TASK-038 /
// REQ-017). Source: docs/sprints/sprint-06/test-strategy.md (TST-083), REQ-017, REQ-008.
//
// The online mode must sit BESIDE the local match and leave the local mode untouched: opening
// the lobby never starts a local match, and returning to the menu restores a working
// "Start match".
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

function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

const SESSION: MatchSession = {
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

afterEach(cleanup);

describe("TST-083 the menu offers a separate Play-online mode (REQ-017)", () => {
  it("TST-083 renders a Play online control beside Start match (REQ-017 AC1)", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={0} />);
    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(within(menu).getByRole("button", { name: "Start match" })).toBeTruthy();
    expect(within(menu).getByRole("button", { name: "Play online" })).toBeTruthy();
  });

  it("TST-083 activating Play online opens the lobby; the local match does not start (REQ-017 AC2)", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={0} />);
    fireEvent.click(screen.getByRole("button", { name: "Play online" }));

    // the online lobby is shown…
    const dialog = screen.getByRole("dialog", { name: "Play online" });
    expect(within(dialog).getByRole("button", { name: "Create room" })).toBeTruthy();
    expect(within(dialog).getByLabelText("Room code")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Join room" })).toBeTruthy();
    // …and no local match was started (no turn line, no hand)
    expect(screen.queryByRole("button", { name: "Start match" })).toBeNull();
    expect(screen.queryByRole("button", { name: "K♥" })).toBeNull();
  });

  it("TST-083 Play online is keyboard-operable and Back to menu restores the local mode (REQ-017 AC3, REQ-103)", () => {
    render(<App createSession={() => SESSION} botMoveDelayMs={0} />);
    const online = screen.getByRole("button", { name: "Play online" });
    online.focus();
    expect(document.activeElement).toBe(online);
    fireEvent.click(online);

    const dialog = screen.getByRole("dialog", { name: "Play online" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Back to menu" }));

    // back on the menu, the local mode still works
    const menu = screen.getByRole("dialog", { name: "Menu" });
    fireEvent.click(within(menu).getByRole("button", { name: "Start match" }));
    expect(screen.getByRole("status").textContent).toMatch(/you lead/i);
  });
});
