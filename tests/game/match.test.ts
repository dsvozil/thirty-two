// Acceptance test for TASK-001 / REQ-001 AC3 (each player plays 6 distinct cards).
// TST-003 names src/game/match.ts as its component, but the *trick engine* is TASK-002.
// So this test uses a minimal deal-level match simulation: it deals all three rounds from a
// single shuffled deck and models each player playing every card they are dealt (round r has
// r tricks, so all r cards are played). Winner/trick resolution is deliberately out of scope.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  RuleError,
  cardId,
  createDeck,
  createRng,
  dealRound,
  firstLeader,
  nextLeader,
  roundFirstLeader,
  shuffle,
  type Card,
  type MatchState,
  type PlayerId,
  type Trick,
} from "../../src/game";

function playMatch(deck: readonly Card[]): { player1Played: Card[]; player2Played: Card[] } {
  let remaining = deck;
  const player1Played: Card[] = [];
  const player2Played: Card[] = [];
  for (const r of [1, 2, 3] as const) {
    const deal = dealRound(remaining, r);
    player1Played.push(...deal.Player1);
    player2Played.push(...deal.Player2);
    remaining = deal.remaining;
  }
  return { player1Played, player2Played };
}

describe("a full match (REQ-001)", () => {
  it("TST-003 each player plays exactly 6 distinct cards over a match (REQ-001 AC3)", () => {
    const { player1Played, player2Played } = playMatch(shuffle(createDeck(), createRng(7)));
    expect(player1Played).toHaveLength(6);
    expect(player2Played).toHaveLength(6);
    expect(new Set(player1Played.map(cardId)).size).toBe(6);
    expect(new Set(player2Played.map(cardId)).size).toBe(6);
  });
});

// Acceptance tests for TASK-003 / REQ-005 (turn order: random first leader,
// alternating round leaders, trick winner leads next). Derived from REQ-005's
// Given/When/Then acceptance criteria and TST-012/013/014 in test-strategy.md.
describe("turn order (REQ-005)", () => {
  const freshState = (): MatchState => ({ deck: [], round: 1, history: [] });

  it("TST-012 the first leader is random — deterministic per seed, both values across seeds (REQ-005 AC1)", () => {
    const leaders = new Set<PlayerId>();
    for (let seed = 0; seed < 64; seed++) {
      const first = firstLeader(freshState(), createRng(seed));
      // deterministic for a fixed seed: the same seed always yields the same leader
      expect(firstLeader(freshState(), createRng(seed))).toBe(first);
      expect([Player1, Player2]).toContain(first);
      leaders.add(first);
    }
    // randomness is real: across seeds both players lead sometimes
    expect(leaders.size).toBe(2);
  });

  it("TST-013 the first leader alternates each round (REQ-005 AC2)", () => {
    expect(roundFirstLeader(1, Player1)).toBe(Player1);
    expect(roundFirstLeader(2, Player1)).toBe(Player2);
    expect(roundFirstLeader(3, Player1)).toBe(Player1);
    expect(roundFirstLeader(4, Player1)).toBe(Player2);
    expect(roundFirstLeader(1, Player2)).toBe(Player2);
    expect(roundFirstLeader(2, Player2)).toBe(Player1);
    expect(roundFirstLeader(3, Player2)).toBe(Player2);
    expect(roundFirstLeader(4, Player2)).toBe(Player1);
  });

  it("TST-014 the winner of a trick leads the next trick (REQ-005 AC3)", () => {
    const player1Won: Trick = {
      leader: Player1,
      leaderCard: { rank: 13, suit: "H" }, // K♥
      followerCard: { rank: 10, suit: "C" }, // 10♣
      winner: Player1,
    };
    expect(nextLeader(player1Won)).toBe(Player1);

    const player2Won: Trick = {
      leader: Player1,
      leaderCard: { rank: 8, suit: "C" }, // 8♣
      followerCard: { rank: 14, suit: "H" }, // A♥
      winner: Player2,
    };
    expect(nextLeader(player2Won)).toBe(Player2);
  });

  it("TST-014b an unresolved trick has no next leader; an unknown alias cannot lead a round (boundary)", () => {
    const unresolved: Trick = { leader: Player1, leaderCard: { rank: 9, suit: "S" } }; // 9♠
    expect(() => nextLeader(unresolved)).toThrow(RuleError);
    expect(() => roundFirstLeader(1, "alice")).toThrow(RuleError);
    expect(() => roundFirstLeader(2, "alice")).toThrow(RuleError);
  });
});
