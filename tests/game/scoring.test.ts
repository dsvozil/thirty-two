// Acceptance tests for TASK-003 / REQ-003 (round and match scoring, draws included).
// Derived from REQ-003's Given/When/Then acceptance criteria and the
// TST-009/010/011 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  BOT,
  HUMAN,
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
  return { leader: HUMAN, leaderCard: card(1, "H"), followerCard: card(1, "D"), winner };
}

/** A finished round with its recorded trick outcomes. */
function round(number: 1 | 2 | 3, winner: string, tricks: Trick[]): Round {
  return { number, winner, tricks };
}

describe("round scoring (REQ-003)", () => {
  it("TST-009 the player with the most tricks wins the round (REQ-003 AC1)", () => {
    expect(scoreRound([won(HUMAN), won(HUMAN), won(BOT)])).toBe(HUMAN);
    expect(scoreRound([won(BOT), won(BOT), won(BOT)])).toBe(BOT);
    expect(scoreRound([won(HUMAN)])).toBe(HUMAN);
  });

  it("TST-009b an equal-tricks round is drawn and awards no point (REQ-003 AC1)", () => {
    expect(scoreRound([won(HUMAN), won(BOT)])).toBe("draw");
    expect(scoreRound([won(HUMAN), won(BOT), won(HUMAN), won(BOT)])).toBe("draw");
    // a round with no recorded trick is also drawn (nothing won)
    expect(scoreRound([])).toBe("draw");
  });
});

describe("match scoring (REQ-003)", () => {
  it("TST-010 the player with the most rounds wins the match (REQ-003 AC2)", () => {
    const rounds = [
      round(1, HUMAN, [won(HUMAN)]),
      round(2, HUMAN, [won(HUMAN), won(BOT)]),
      round(3, BOT, [won(BOT), won(BOT), won(HUMAN)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ human: 2, bot: 1 });
    expect(result.tricksWon).toEqual({ human: 3, bot: 2 });
    expect(result.result).toBe(HUMAN);
  });

  it("TST-010b equal rounds are broken by the most tricks (REQ-003 AC2)", () => {
    const rounds = [
      round(1, HUMAN, [won(HUMAN)]),
      round(2, BOT, [won(BOT)]),
      round(3, "draw", [won(HUMAN), won(HUMAN), won(BOT)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ human: 1, bot: 1 });
    expect(result.tricksWon).toEqual({ human: 3, bot: 2 });
    expect(result.result).toBe(HUMAN);
  });

  it("TST-010c equal rounds and equal tricks is a drawn match (REQ-003 AC2)", () => {
    const rounds = [
      round(1, "draw", [won(HUMAN), won(BOT)]),
      round(2, HUMAN, [won(HUMAN), won(HUMAN)]),
      round(3, BOT, [won(BOT), won(BOT)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ human: 1, bot: 1 });
    expect(result.tricksWon).toEqual({ human: 3, bot: 3 });
    expect(result.result).toBe("draw");
  });

  it("TST-011 the worked example is a drawn match (REQ-003 AC3)", () => {
    // human wins round 1, round 2 is drawn 1–1, human loses round 3 1–2
    const rounds = [
      round(1, HUMAN, [won(HUMAN)]),
      round(2, "draw", [won(HUMAN), won(BOT)]),
      round(3, BOT, [won(HUMAN), won(BOT), won(BOT)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ human: 1, bot: 1 });
    expect(result.tricksWon).toEqual({ human: 3, bot: 3 });
    expect(result.result).toBe("draw");
  });
});
