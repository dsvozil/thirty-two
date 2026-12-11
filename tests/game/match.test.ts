// Acceptance test for TASK-001 / REQ-001 AC3 (each player plays 6 distinct cards).
// The *trick engine* is TASK-002. This test uses a minimal deal-level match simulation: it
// deals all three rounds from a single shuffled deck and models each player playing every
// card they are dealt (round r has r tricks, so all r cards are played). Winner/trick
// resolution is deliberately out of scope.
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
  seats,
  shuffle,
  type Card,
  type MatchState,
  type PlayerId,
  type Trick,
} from "../../src/game";

const TWO = seats(2);

function playMatch(deck: readonly Card[]): { player1Played: Card[]; player2Played: Card[] } {
  let remaining = deck;
  const player1Played: Card[] = [];
  const player2Played: Card[] = [];
  for (const r of [1, 2, 3] as const) {
    const deal = dealRound(remaining, r, TWO);
    player1Played.push(...deal[Player1]!);
    player2Played.push(...deal[Player2]!);
    remaining = remaining.slice(r * TWO.length);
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

// Acceptance tests for TASK-003 / REQ-005 (turn order: random first leader, rotating round
// leaders, trick winner leads next), generalised to N players in TASK-025 / DEC-028.
describe("turn order (REQ-005)", () => {
  const freshState = (): MatchState => ({ deck: [], round: 1, history: [] });

  it("TST-012 the first leader is random among the seats — deterministic per seed, spread across seeds (REQ-005 AC1)", () => {
    const leaders = new Set<PlayerId>();
    for (let seed = 0; seed < 64; seed++) {
      const first = firstLeader(freshState(), createRng(seed), TWO);
      // deterministic for a fixed seed: the same seed always yields the same leader
      expect(firstLeader(freshState(), createRng(seed), TWO)).toBe(first);
      expect([Player1, Player2]).toContain(first);
      leaders.add(first);
    }
    // randomness is real: across seeds both players lead sometimes
    expect(leaders.size).toBe(2);
  });

  it("TST-012b firstLeader guards an out-of-range rng like shuffle (RVW-808 shared drawIndex)", () => {
    // A value outside [0, 1) would index `undefined` off the table; the shared guarded draw
    // fails loudly instead (the same boundary `shuffle` enforces — RVW-048).
    expect(() => firstLeader(freshState(), () => 1, TWO)).toThrow(RuleError);
    expect(() => firstLeader(freshState(), () => -0.5, TWO)).toThrow(RuleError);
  });

  it("TST-013 the first leader ROTATES each round — two players alternate (REQ-005 AC2)", () => {
    expect(roundFirstLeader(1, Player1, TWO)).toBe(Player1);
    expect(roundFirstLeader(2, Player1, TWO)).toBe(Player2);
    expect(roundFirstLeader(3, Player1, TWO)).toBe(Player1);
    expect(roundFirstLeader(4, Player1, TWO)).toBe(Player2);
    expect(roundFirstLeader(1, Player2, TWO)).toBe(Player2);
    expect(roundFirstLeader(2, Player2, TWO)).toBe(Player1);
    expect(roundFirstLeader(3, Player2, TWO)).toBe(Player2);
    expect(roundFirstLeader(4, Player2, TWO)).toBe(Player1);
  });

  it("TST-013b the round leader rotates around a 3- and 5-player table (DEC-028)", () => {
    const three = seats(3);
    expect(roundFirstLeader(1, Player1, three)).toBe(Player1);
    expect(roundFirstLeader(2, Player1, three)).toBe(Player2);
    expect(roundFirstLeader(3, Player1, three)).toBe("Player3");
    expect(roundFirstLeader(4, Player1, three)).toBe(Player1); // wraps
    const five = seats(5);
    expect(roundFirstLeader(1, "Player5", five)).toBe("Player5");
    expect(roundFirstLeader(2, "Player5", five)).toBe(Player1); // wraps to the first seat
  });

  it("TST-014 the winner of a trick leads the next trick (REQ-005 AC3)", () => {
    const player1Won: Trick = {
      leader: Player1,
      plays: [
        { player: Player1, card: { rank: 13, suit: "H" } }, // K♥
        { player: Player2, card: { rank: 10, suit: "C" } }, // 10♣
      ],
      winner: Player1,
    };
    expect(nextLeader(player1Won)).toBe(Player1);

    const player2Won: Trick = {
      leader: Player1,
      plays: [
        { player: Player1, card: { rank: 8, suit: "C" } }, // 8♣
        { player: Player2, card: { rank: 14, suit: "H" } }, // A♥
      ],
      winner: Player2,
    };
    expect(nextLeader(player2Won)).toBe(Player2);
  });

  it("TST-014b an unresolved trick has no next leader; an unknown alias cannot lead a round (boundary)", () => {
    const unresolved: Trick = {
      leader: Player1,
      plays: [{ player: Player1, card: { rank: 9, suit: "S" } }], // 9♠
    };
    expect(() => nextLeader(unresolved)).toThrow(RuleError);
    expect(() => roundFirstLeader(1, "alice", TWO)).toThrow(RuleError);
    expect(() => roundFirstLeader(2, "alice", TWO)).toThrow(RuleError);
  });
});
