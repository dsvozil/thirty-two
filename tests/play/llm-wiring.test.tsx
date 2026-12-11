// @vitest-environment jsdom
// REQ-019 AC2 — with a chooser, a bot's PLAY turn is driven by the LLM (TASK-009).
// The rule-based path is the control: without a chooser the bot leads its lowest card.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type CardChooser,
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

/**
 * Round 2, the BOT leads with [9♥, 10♣]. The rule-based `decideCard` (leading) returns 9♥
 * (its lowest — neither rank beats the unseen mean ≈ 10.57), so a chooser that returns 10♣
 * PROVES the LLM drove the play.
 */
const BOT_LEADS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  roundFirstLeader: Player2,
  hands: {
    [Player1]: [card(14, "H"), card(8, "C")],
    [Player2]: [card(9, "H"), card(10, "C")],
  },
  trick: null,
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  deck: deckWithout([card(14, "H"), card(8, "C"), card(9, "H"), card(10, "C")]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

/** Let the bot effect + a resolved chooser promise settle. */
async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

afterEach(cleanup);

describe("REQ-019 AC2 — an LLM chooser drives a bot's play turn (TASK-009)", () => {
  it("the bot plays the card the chooser returns, not the rule-based default", async () => {
    const chooser: CardChooser = async () => card(10, "C"); // 10♣ — not the rule-based 9♥
    render(<PlayPage createSession={() => BOT_LEADS} botMoveDelayMs={0} llm={chooser} />);
    await flush();

    expect(screen.getAllByText("10♣").length).toBeGreaterThanOrEqual(1);
    // the rule-based default was NOT played
    expect(screen.queryByText("9♥")).toBeNull();
    // and the human's turn follows (the bot led)
    expect(screen.getByRole("button", { name: "A♥" })).toBeTruthy();
  });

  it("without a chooser the rule-based bot leads its lowest card (control)", async () => {
    render(<PlayPage createSession={() => BOT_LEADS} botMoveDelayMs={0} />);
    await flush();

    expect(screen.getAllByText("9♥").length).toBeGreaterThanOrEqual(1);
  });
});
