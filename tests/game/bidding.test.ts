// Acceptance tests (atdd) for TASK-007 — round prediction / bidding (DEC-029 / DES-015).
// Derived from REQ-010 (predict the round's tricks) and the TST-065 / TST-066 definitions in
// docs/sprints/sprint-05/test-strategy.md.
//
// These are written BEFORE the bidding rule exists (Step 3.1): they fail while the engine has
// no `biddingOrder` / `legalBids` / `validateBid` and pass once the no-total-hits bidding
// lands. The bidding order runs from the LEADER'S LEFT to the leader (the leader bids last);
// the last bidder may not make the total of all bids equal r (Oh Hell / Wizard).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  Player5,
  RuleError,
  biddingOrder,
  legalBids,
  nextSeat,
  seats,
  validateBid,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
} from "../../src/game";

const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** A minimal 2-seat session fixture in the bidding phase (view/engine wiring is TST-072). */
function biddingSession(roundFirstLeader: PlayerId, bids: Bid[]): MatchSession {
  const card: Card = { rank: 14, suit: "H" };
  return {
    players: [Player1, Player2],
    human: Player1,
    round: 1,
    roundFirstLeader,
    hands: { [Player1]: [card], [Player2]: [card] },
    trick: null,
    actor: bids.length === 0 ? roundFirstLeader : nextSeat(roundFirstLeader, [Player1, Player2]),
    phase: "bidding",
    history: [],
    result: null,
    deck: [],
    roundTricks: [],
    bids,
    roundScores: {},
    difficulty: "expected",
  };
}

describe("TST-065 — the bidding order runs from the leader's left to the leader (REQ-010 AC2)", () => {
  it("TST-065 a 5-player round starts at the leader's left and ends with the leader", () => {
    expect(biddingOrder(Player3, [Player1, Player2, Player3, Player4, Player5])).toEqual([
      Player4,
      Player5,
      Player1,
      Player2,
      Player3,
    ]);
    // the wrap: a lead seat wraps to the first seat
    expect(biddingOrder(Player5, [Player1, Player2, Player3, Player4, Player5])).toEqual([
      Player1,
      Player2,
      Player3,
      Player4,
      Player5,
    ]);
    // a two-seat duel: the opponent bids first, the leader last
    expect(biddingOrder(Player1, [Player1, Player2])).toEqual([Player2, Player1]);
  });

  it("TST-065 for every N (2..5) and every leader the order is a permutation ending with the leader", () => {
    for (let n = 2; n <= 5; n++) {
      const players = seats(n);
      for (const leader of players) {
        const order = biddingOrder(leader, players);
        expect(order, `n=${n} leader=${leader}`).toHaveLength(n);
        expect(new Set(order).size).toBe(n); // a permutation — every seat exactly once
        expect(order[order.length - 1]).toBe(leader); // the leader bids LAST
        expect(order[0]).toBe(nextSeat(leader, players)); // the leader's left bids FIRST
        // consecutive seats follow the table order (wrapping)
        for (let i = 1; i < order.length; i++) {
          expect(order[i - 1]).toBeDefined();
          expect(order[i]).toBe(nextSeat(order[i - 1]!, players));
        }
      }
    }
  });
});

describe("TST-066 — the no-total-hits constraint holds, incl. the r = 1 boundary (REQ-010 AC3/AC6)", () => {
  it("TST-066 legalBids excludes the value that would make the total equal r", () => {
    const soFar = [bid(Player1, 1), bid(Player2, 1)]; // sum 2, r = 3 -> the equaliser is 1
    expect(legalBids(3, soFar)).toEqual([0, 2, 3]);
    // and validateBid rejects that value with the engine's RuleError
    expect(() => validateBid(3, soFar, 1, true)).toThrow(RuleError);
    // a different legal value is accepted
    expect(() => validateBid(3, soFar, 2, true)).not.toThrow();
    expect(() => validateBid(3, soFar, 0, true)).not.toThrow();
  });

  it("TST-066 r = 1 boundary: the first bid forces the leader, and a legal value always remains", () => {
    // first bidder bids 0 -> the equaliser is 1 -> the leader is forced to 0 (1 is banned)
    expect(legalBids(1, [bid(Player1, 0)])).toEqual([0]);
    expect(() => validateBid(1, [bid(Player1, 0)], 1, true)).toThrow(RuleError);
    expect(() => validateBid(1, [bid(Player1, 0)], 0, true)).not.toThrow();
    // first bidder bids 1 -> the equaliser is 0 -> the leader is forced to 1
    expect(legalBids(1, [bid(Player1, 1)])).toEqual([1]);
    expect(() => validateBid(1, [bid(Player1, 1)], 0, true)).toThrow(RuleError);
    expect(() => validateBid(1, [bid(Player1, 1)], 1, true)).not.toThrow();
  });

  it("TST-066 a non-last bidder has no such restriction; the range boundary still applies", () => {
    // the equalising value is only forbidden for the LAST bidder
    expect(() => validateBid(1, [], 1, false)).not.toThrow();
    expect(() => validateBid(1, [], 1, true)).toThrow(RuleError); // equaliser = 1 - 0 = 1
    // every bidder must still bid an integer in 0..r
    expect(() => validateBid(2, [], 3, false)).toThrow(RuleError);
    expect(() => validateBid(2, [], -1, false)).toThrow(RuleError);
    expect(() => validateBid(2, [], 1.5, false)).toThrow(RuleError);
  });

  it("TST-066 the session selector offers the full range when the human is not last", () => {
    // leader P2: the human (P1) bids FIRST — no restriction, both values offered
    expect(legalBids(biddingSession(Player2, []))).toEqual([0, 1]);
    // leader P1: the human (P1) bids LAST; P2 already bid 1, so the equaliser 0 is removed
    expect(legalBids(biddingSession(Player1, [bid(Player2, 1)]))).toEqual([1]);
  });
});
