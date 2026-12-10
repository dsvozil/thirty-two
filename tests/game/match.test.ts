// Acceptance test for TASK-001 / REQ-001 AC3 (each player plays 6 distinct cards).
// TST-003 names src/game/match.ts as its component, but the *trick engine* is TASK-002.
// So this test uses a minimal deal-level match simulation: it deals all three rounds from a
// single shuffled deck and models each player playing every card they are dealt (round r has
// r tricks, so all r cards are played). Winner/trick resolution is deliberately out of scope.
import { describe, expect, it } from "vitest";
import {
  BOT,
  HUMAN,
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

function playMatch(deck: readonly Card[]): { humanPlayed: Card[]; botPlayed: Card[] } {
  let remaining = deck;
  const humanPlayed: Card[] = [];
  const botPlayed: Card[] = [];
  for (const r of [1, 2, 3] as const) {
    const deal = dealRound(remaining, r);
    humanPlayed.push(...deal.human);
    botPlayed.push(...deal.bot);
    remaining = deal.remaining;
  }
  return { humanPlayed, botPlayed };
}

describe("a full match (REQ-001)", () => {
  it("TST-003 each player plays exactly 6 distinct cards over a match (REQ-001 AC3)", () => {
    const { humanPlayed, botPlayed } = playMatch(shuffle(createDeck(), createRng(7)));
    expect(humanPlayed).toHaveLength(6);
    expect(botPlayed).toHaveLength(6);
    expect(new Set(humanPlayed.map(cardId)).size).toBe(6);
    expect(new Set(botPlayed.map(cardId)).size).toBe(6);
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
      expect([HUMAN, BOT]).toContain(first);
      leaders.add(first);
    }
    // randomness is real: across seeds both players lead sometimes
    expect(leaders.size).toBe(2);
  });

  it("TST-013 the first leader alternates each round (REQ-005 AC2)", () => {
    expect(roundFirstLeader(1, HUMAN)).toBe(HUMAN);
    expect(roundFirstLeader(2, HUMAN)).toBe(BOT);
    expect(roundFirstLeader(3, HUMAN)).toBe(HUMAN);
    expect(roundFirstLeader(4, HUMAN)).toBe(BOT);
    expect(roundFirstLeader(1, BOT)).toBe(BOT);
    expect(roundFirstLeader(2, BOT)).toBe(HUMAN);
    expect(roundFirstLeader(3, BOT)).toBe(BOT);
    expect(roundFirstLeader(4, BOT)).toBe(HUMAN);
  });

  it("TST-014 the winner of a trick leads the next trick (REQ-005 AC3)", () => {
    const humanWon: Trick = {
      leader: HUMAN,
      leaderCard: { value: 7, suit: "H" },
      followerCard: { value: 4, suit: "C" },
      winner: HUMAN,
    };
    expect(nextLeader(humanWon)).toBe(HUMAN);

    const botWon: Trick = {
      leader: HUMAN,
      leaderCard: { value: 2, suit: "C" },
      followerCard: { value: 8, suit: "H" },
      winner: BOT,
    };
    expect(nextLeader(botWon)).toBe(BOT);
  });

  it("TST-014b an unresolved trick has no next leader; an unknown alias cannot lead a round (boundary)", () => {
    const unresolved: Trick = { leader: HUMAN, leaderCard: { value: 3, suit: "S" } };
    expect(() => nextLeader(unresolved)).toThrow(RuleError);
    expect(() => roundFirstLeader(1, "alice")).toThrow(RuleError);
    expect(() => roundFirstLeader(2, "alice")).toThrow(RuleError);
  });
});
