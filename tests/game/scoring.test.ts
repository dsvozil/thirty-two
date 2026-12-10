// Acceptance tests for TASK-003 / REQ-003 (round and match scoring, draws included).
// Derived from REQ-003's Given/When/Then acceptance criteria and the
// TST-009/010/011 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  scoreMatch,
  scoreRound,
  type Card,
  type CardValue,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (value: CardValue, suit: Suit): Card => ({ value, suit });

/** A resolved trick won by `winner` (the cards themselves are irrelevant to scoring). */
function won(winner: string): Trick {
  return { leader: Player1, leaderCard: card(1, "H"), followerCard: card(1, "D"), winner };
}

/** A finished round with its recorded trick outcomes. */
function round(number: 1 | 2 | 3, winner: string, tricks: Trick[]): Round {
  return { number, winner, tricks };
}

describe("round scoring (REQ-003)", () => {
  it("TST-009 the player with the most tricks wins the round (REQ-003 AC1)", () => {
    expect(scoreRound([won(Player1), won(Player1), won(Player2)])).toBe(Player1);
    expect(scoreRound([won(Player2), won(Player2), won(Player2)])).toBe(Player2);
    expect(scoreRound([won(Player1)])).toBe(Player1);
  });

  it("TST-009b an equal-tricks round is drawn and awards no point (REQ-003 AC1)", () => {
    expect(scoreRound([won(Player1), won(Player2)])).toBe("draw");
    expect(scoreRound([won(Player1), won(Player2), won(Player1), won(Player2)])).toBe("draw");
    // a round with no recorded trick is also drawn (nothing won)
    expect(scoreRound([])).toBe("draw");
  });
});

describe("match scoring (REQ-003)", () => {
  it("TST-010 the player with the most rounds wins the match (REQ-003 AC2)", () => {
    const rounds = [
      round(1, Player1, [won(Player1)]),
      round(2, Player1, [won(Player1), won(Player2)]),
      round(3, Player2, [won(Player2), won(Player2), won(Player1)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 2, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe(Player1);
  });

  it("TST-010b equal rounds are broken by the most tricks (REQ-003 AC2)", () => {
    const rounds = [
      round(1, Player1, [won(Player1)]),
      round(2, Player2, [won(Player2)]),
      round(3, "draw", [won(Player1), won(Player1), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 2 });
    expect(result.result).toBe(Player1);
  });

  it("TST-010c equal rounds and equal tricks is a drawn match (REQ-003 AC2)", () => {
    const rounds = [
      round(1, "draw", [won(Player1), won(Player2)]),
      round(2, Player1, [won(Player1), won(Player1)]),
      round(3, Player2, [won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw");
  });

  it("TST-011 the worked example is a drawn match (REQ-003 AC3)", () => {
    // Player1 wins round 1, round 2 is drawn 1–1, Player1 loses round 3 1–2
    const rounds = [
      round(1, Player1, [won(Player1)]),
      round(2, "draw", [won(Player1), won(Player2)]),
      round(3, Player2, [won(Player1), won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw");
  });
});
