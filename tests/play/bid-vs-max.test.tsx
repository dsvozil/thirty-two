// @vitest-environment jsdom
// Acceptance tests (atdd) for TASK-060 — the bid-vs-max indicator (REQ-010 AC7, TST-111),
// written BEFORE the badge exists (Step 3.1): the bidding step renders no total-vs-r badge yet,
// so the `getByRole("img", …)` lookups below fail for the right reason.
//
// While bidding, a badge shows the running TOTAL of the bids against the round's cards r:
//   * BELOW r -> a blue "+" badge carrying the gap (r - total);
//   * ABOVE r -> a red "−" badge carrying the gap (total - r);
//   * EQUAL r -> unreachable once bidding completes (the no-total-hits rule, REQ-010 AC3).
// The sign (+/−) is the non-colour cue (REQ-103). The total comes from the session's bids; the
// view re-implements no rule (REQ-007 AC6).
import { cleanup, render, screen } from "@testing-library/react";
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
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** A 3-seat bidding fixture (M = 8 -> a 16-round match). */
function threeSeatSession(overrides: Partial<MatchSession> = {}): MatchSession {
  const base: MatchSession = {
    players: [Player1, Player2, Player3],
    human: Player1,
    round: 2,
    rounds: 16,
    roundFirstLeader: Player1, // bidding order [Player2, Player3, Player1] — the human bids LAST
    hands: {
      [Player1]: [card(14, "H"), card(13, "H")],
      [Player2]: [card(9, "C"), card(8, "C")],
      [Player3]: [card(11, "D"), card(10, "D")],
    },
    trick: null,
    actor: Player1, // the human bids — no bot timer fires
    phase: "bidding",
    history: [],
    result: null,
    roundTricks: [],
    bids: [],
    roundScores: {},
    difficulty: "expected",
  };
  return { ...base, ...overrides };
}

afterEach(cleanup);

describe("TST-111 — the bid-vs-max indicator (REQ-010 AC7)", () => {
  it("TST-111 shows a blue '+' badge with the gap when the total is BELOW r", () => {
    // r = 3 (round 3), no bids yet -> total 0, the gap is 3 below r
    render(
      <PlayPage
        createSession={() => threeSeatSession({ round: 3 })}
        botMoveDelayMs={100000}
      />,
    );

    const badge = screen.getByRole("img", { name: /bids total 0 of 3/i });
    expect(badge.textContent).toBe("+3");
    // the "+" sign is the non-colour cue (REQ-103)
    expect(badge.textContent).toContain("+");
  });

  it("TST-111 shows a red '−' badge with the gap when the total is ABOVE r", () => {
    // r = 2 (round 2): Player2 and Player3 each bid 2 -> total 4, the gap is 2 above r
    render(
      <PlayPage
        createSession={() =>
          threeSeatSession({ bids: [bid(Player2, 2), bid(Player3, 2)] })
        }
        botMoveDelayMs={100000}
      />,
    );

    const badge = screen.getByRole("img", { name: /bids total 4 of 2/i });
    expect(badge.textContent).toBe("−2");
    // the "−" sign is the non-colour cue (REQ-103)
    expect(badge.textContent).toContain("−");
  });

  it("TST-111 (RVW-941) keeps the badge visible while a BOT bids — not only on the human's turn", () => {
    // mid-bidding: it is a bot's turn, so the human's BiddingStep is not rendered. The badge must
    // still show the running total (which is exactly when it changes).
    render(
      <PlayPage
        createSession={() => threeSeatSession({ actor: Player2, bids: [bid(Player3, 1)] })}
        botMoveDelayMs={100000}
      />,
    );

    // r = 2 (round 2): Player3 bid 1 -> total 1, gap 1 below r
    const badge = screen.getByRole("img", { name: /bids total 1 of 2/i });
    expect(badge.textContent).toBe("+1");
    // the human's own bid controls are absent on the bot's turn
    expect(screen.queryByRole("group", { name: "Your bid" })).toBeNull();
  });

  it("TST-111 names the badge with the total and r so the cue is not colour alone (REQ-103)", () => {
    render(
      <PlayPage
        createSession={() => threeSeatSession({ round: 3 })}
        botMoveDelayMs={100000}
      />,
    );

    // the accessible name carries the total, r and the direction — the badge is not colour-only
    const badge = screen.getByRole("img", { name: /bids total 0 of 3.*below/i });
    expect(badge).toBeTruthy();
  });
});
