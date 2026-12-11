// Unit tests (TASK-060) for the bid-vs-max selector — the single home of the running total of
// the round's bids against its cards *r* (REQ-010 AC7 / REQ-007 AC6). The view renders this and
// derives nothing itself.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  bidVsMax,
  bidVsMaxFromBids,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** A minimal 2-seat bidding session at pyramid round 3 (r = 3), M = 8 -> a 16-round match. */
function session(bids: readonly Bid[]): MatchSession {
  return {
    players: [Player1, Player2],
    human: Player1,
    round: 3,
    rounds: 16,
    roundFirstLeader: Player2,
    hands: { [Player1]: [card(14, "H"), card(13, "H"), card(12, "H")], [Player2]: [card(9, "C"), card(8, "C"), card(7, "C")] },
    trick: null,
    actor: Player1,
    phase: "bidding",
    history: [],
    result: null,
    roundTricks: [],
    bids,
    roundScores: {},
    difficulty: "expected",
  };
}

describe("bidVsMaxFromBids — the total vs r (REQ-010 AC7)", () => {
  it("reports 'below' with the gap when the total is under r", () => {
    // total 1 of r = 3 -> gap 2 below
    expect(bidVsMaxFromBids([bid(Player1, 1)], 3)).toEqual({
      total: 1,
      max: 3,
      gap: 2,
      direction: "below",
    });
  });

  it("reports 'above' with the gap when the total is over r", () => {
    // total 5 of r = 3 -> gap 2 above
    expect(bidVsMaxFromBids([bid(Player1, 3), bid(Player2, 2)], 3)).toEqual({
      total: 5,
      max: 3,
      gap: 2,
      direction: "above",
    });
  });

  it("reports 'equal' with a zero gap when the total is level with r (mid-bid only)", () => {
    // the no-total-hits rule makes this unreachable once every bid is in (REQ-010 AC3)
    expect(bidVsMaxFromBids([bid(Player1, 2), bid(Player2, 1)], 3)).toEqual({
      total: 3,
      max: 3,
      gap: 0,
      direction: "equal",
    });
  });

  it("reports an empty bid list as below r (nothing bid yet)", () => {
    expect(bidVsMaxFromBids([], 1)).toEqual({ total: 0, max: 1, gap: 1, direction: "below" });
  });
});

describe("bidVsMax(session) — reads the round's bids and r (REQ-010 AC7)", () => {
  it("sums the session's bids and compares them with roundSize", () => {
    // round 3 -> r = 3; bids total 0 -> below
    expect(bidVsMax(session([]))).toEqual({ total: 0, max: 3, gap: 3, direction: "below" });
    // bids total 4 -> above by 1
    expect(bidVsMax(session([bid(Player1, 2), bid(Player2, 2)]))).toEqual({
      total: 4,
      max: 3,
      gap: 1,
      direction: "above",
    });
  });
});
