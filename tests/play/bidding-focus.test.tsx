// @vitest-environment jsdom
// TST-076 — the bidding step is accessible: it is named by purpose, focus moves INTO it when
// it opens, Tab is trapped inside it, and Esc is a no-op (bidding is required). It mirrors the
// real `keyDown` pattern of tests/play/menu-focus.test.tsx (RVW-148/154) onto the bidding step
// (REQ-103, RVW-401/406/502). TASK-066: the bidding step offers NO "How to play" control — the
// older bidding-step control (RVW-600/622) was a visible DUPLICATE of the header's control
// (TASK-056 / REQ-008 AC8), so it was removed and the header's control is the single in-match
// help entry.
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

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** Round 1, two seats; leader P2 -> bidding order [P1 (human), P2], so the human bids first. */
function biddingSession(): MatchSession {
  return {
    players: [Player1, Player2],
    human: Player1,
    round: 1,
    roundFirstLeader: Player2,
    hands: { [Player1]: [card(13, "H")], [Player2]: [card(9, "H")] }, // K♥, 9♥
    trick: null,
    actor: Player1,
    phase: "bidding",
    history: [],
    result: null,
    deck: deckWithout([card(13, "H"), card(9, "H")]),
    roundTricks: [],
    bids: [],
    roundScores: {},
    difficulty: "expected",
  };
}

/** Render <App/> on the bidding step (a match with the human to bid first). */
function startBidding(): HTMLElement {
  render(<App createSession={() => biddingSession()} botMoveDelayMs={100000} />);
  fireEvent.click(screen.getByRole("button", { name: "Start match" }));
  return screen.getByRole("region", { name: "Bidding" });
}

afterEach(cleanup);

describe("TST-076 — the bidding step is accessible (REQ-103, RVW-401/406)", () => {
  it("TST-076 focus moves into the bidding step when it opens", () => {
    const region = startBidding();
    // focus lands inside the stepped region (RVW-502) — never left on <body>
    expect(region.contains(document.activeElement)).toBe(true);
    // TASK-050 (REQ-020): round 1 is the blind round — the opponents' hands are revealed
    // (Player2's 9♥ shown face-up); the player's own hand is hidden.
    expect(screen.getByRole("img", { name: "9♥" })).toBeTruthy();
  });

  it("TST-076 Tab is trapped inside the step (last <-> first wrap)", () => {
    const region = startBidding();
    const controls = within(region).getAllByRole("button");
    expect(controls.length).toBeGreaterThan(1);
    const first = controls[0]!;
    const last = controls[controls.length - 1]!;

    // Tab from the last control wraps to the first
    last.focus();
    fireEvent.keyDown(region, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    // Shift+Tab from the first wraps to the last
    first.focus();
    fireEvent.keyDown(region, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("TST-076 Esc is a no-op during bidding — the step stays and nothing closes", () => {
    const region = startBidding();
    const before = document.activeElement;

    fireEvent.keyDown(region, { key: "Escape" });

    // the bidding step is still present and focus did not move (bidding is required)
    expect(screen.getByRole("region", { name: "Bidding" })).toBeTruthy();
    expect(document.activeElement).toBe(before);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("TASK-066 the play page shows exactly ONE How to play control — in the header, not the bidding step", () => {
    const region = startBidding();

    // the bidding step itself renders no How to play control (the duplicate is gone, TASK-066)
    expect(within(region).queryByRole("button", { name: "How to play" })).toBeNull();

    // exactly one How to play control remains on the page — the header's (REQ-008 AC8)
    const controls = screen.getAllByRole("button", { name: "How to play" });
    expect(controls.length).toBe(1);

    // and the surviving header control still opens the help overlay mid-bid (REQ-009)
    fireEvent.click(controls[0]!);
    expect(screen.getByRole("dialog", { name: "How to play" })).toBeTruthy();
  });
});
