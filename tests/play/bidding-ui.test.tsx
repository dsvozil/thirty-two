// @vitest-environment jsdom
// Acceptance tests (atdd) for TASK-007 — the bidding step (REQ-010 AC1, REQ-007 AC2, RVW-400/401)
// and the TST-072 definition in docs/sprints/sprint-05/test-strategy.md.
//
// The bidding step shows the human's hand, offers ONLY legal bid values, and — when the human
// bids last — a context line explains the removed equalising value. Bots bid one at a time in
// seat order (the engine advances one bot per step). These are written BEFORE the bidding UI
// exists (Step 3.1): they fail while PlayPage renders the play table for a bidding session.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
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

/** A round-1 2-seat bidding fixture; overrides set the bidding state under test. */
function biddingSession(overrides: Partial<MatchSession> = {}): MatchSession {
  const base: MatchSession = {
    players: [Player1, Player2],
    human: Player1,
    round: 1,
    roundFirstLeader: Player2, // P2 leads -> bidding order [P1 (human), P2]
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
  return { ...base, ...overrides };
}

/** The single role="status" region (there must be exactly one). */
function statusRegion(): HTMLElement {
  const regions = screen.getAllByRole("status");
  expect(regions).toHaveLength(1);
  return regions[0]!;
}

async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

afterEach(cleanup);

describe("TST-072 — the bidding step shows the hand and only legal bids (REQ-010 AC1, REQ-007 AC2)", () => {
  it("TST-072 the round-1 blind reveal shows the opponents' hands, not the player's own", () => {
    render(<PlayPage createSession={() => biddingSession()} botMoveDelayMs={0} />);

    // TASK-050 (REQ-020, multiplayer): in round 1 the opponents' hands are REVEALED — Player2's
    // 9♥ is shown face-up in its own seat area — and the player's own hand (K♥) is hidden.
    expect(screen.getByRole("img", { name: "9♥" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "K♥" })).toBeNull();
    // the player's own hand is hidden this round (a blind-round note stands in for it)
    expect(screen.getByRole("note")).toBeTruthy();

    // a bid group is offered with every legal value 0..r (r = 1 -> 0 and 1, the human bids first)
    const group = screen.getByRole("group", { name: "Your bid" });
    expect(within(group).getByRole("button", { name: "Bid 0" })).toBeTruthy();
    expect(within(group).getByRole("button", { name: "Bid 1" })).toBeTruthy();
  });

  it("TST-072 when the human bids LAST only the legal values are offered, with a context line", () => {
    // leader P1 -> bidding order [P2, P1]; P2 has bid 1 -> the equalising value 0 is removed
    render(
      <PlayPage
        createSession={() =>
          biddingSession({ roundFirstLeader: Player1, actor: Player1, bids: [bid(Player2, 1)] })
        }
        botMoveDelayMs={100000}
      />,
    );

    // the removed equalising value (0) is NOT offered; the legal value (1) is
    const group = screen.getByRole("group", { name: "Your bid" });
    expect(within(group).queryByRole("button", { name: "Bid 0" })).toBeNull();
    expect(within(group).getByRole("button", { name: "Bid 1" })).toBeTruthy();

    // a context line explains why a value is missing
    expect(screen.getByText(/bid last/i)).toBeTruthy();
    expect(screen.getByText(/total/i)).toBeTruthy();
  });

  it("TST-072 bots bid one at a time in seat order; the human bids once it is their turn", async () => {
    // leader P1 -> bidding order [P2 (bot), P1 (human)]: the bot bids first
    render(
      <PlayPage
        createSession={() => biddingSession({ roundFirstLeader: Player1, actor: Player2 })}
        botMoveDelayMs={0}
      />,
    );

    // before the bot bids, the human has no bid controls
    expect(screen.queryByRole("group", { name: "Your bid" })).toBeNull();

    await flushBot(); // the bot places its bid

    // the bot's bid is announced, and now the human's bid controls appear
    expect(statusRegion().textContent).toMatch(/Player2 (bid|bids)/i);
    expect(screen.getByRole("group", { name: "Your bid" })).toBeTruthy();
  });

  it("TST-072 clicking a legal bid places it (the status announces the human's bid)", () => {
    render(<PlayPage createSession={() => biddingSession()} botMoveDelayMs={100000} />);

    const group = screen.getByRole("group", { name: "Your bid" });
    fireEvent.click(within(group).getByRole("button", { name: "Bid 1" }));

    expect(statusRegion().textContent).toMatch(/you bid 1/i);
  });
});
