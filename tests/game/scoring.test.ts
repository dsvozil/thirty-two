// Acceptance tests for TASK-003 / REQ-003 (round and match scoring, draws included).
// Derived from REQ-003's Given/When/Then acceptance criteria and the
// TST-009/010/011 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  RuleError,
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

/**
 * A finished round whose recorded `winner` is **derived from its own tricks** with
 * `scoreRound` (RVW-033) — so a fixture can never label a round with a winner its tricks
 * contradict. (Note: `scoreMatch` trusts `Round.winner` and does not cross-check it against
 * `Round.tricks`; deriving here keeps the fixtures honest without changing that contract.)
 */
function round(number: 1 | 2 | 3, tricks: Trick[]): Round {
  return { number, winner: scoreRound(tricks), tricks };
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
      round(1, [won(Player1)]),
      round(2, [won(Player1), won(Player2), won(Player1)]),
      round(3, [won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 2, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe(Player1);
  });

  it("TST-010b equal rounds are broken by the most tricks (REQ-003 AC2)", () => {
    const rounds = [
      round(1, [won(Player1), won(Player1)]),
      round(2, [won(Player2)]),
      round(3, [won(Player1), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 2 });
    expect(result.result).toBe(Player1);
  });

  it("TST-010c equal rounds and equal tricks is a drawn match (REQ-003 AC2)", () => {
    const rounds = [
      round(1, [won(Player1), won(Player2)]),
      round(2, [won(Player1), won(Player1)]),
      round(3, [won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw");
  });

  it("TST-011 the worked example is a drawn match (REQ-003 AC3)", () => {
    // Player1 wins round 1, round 2 is drawn 1–1, Player1 loses round 3 1–2
    const rounds = [
      round(1, [won(Player1)]),
      round(2, [won(Player1), won(Player2)]),
      round(3, [won(Player1), won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.roundsWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw");
  });
});

// Negative paths for the typed scoring boundary (RVW-030). Rounds are built as plain
// literals rather than through the `round()` helper so the invalid shapes can be expressed.
describe("scoring boundary errors (RVW-030)", () => {
  /** A trick already played but not yet resolved (no `winner`). */
  const open = (): Trick => ({ leader: Player1, leaderCard: card(2, "C"), followerCard: card(4, "D") });

  it("scoreRound rejects a trick that is not resolved (RVW-030)", () => {
    expect(() => scoreRound([open()])).toThrow(RuleError);
    expect(() => scoreRound([won(Player1), open()])).toThrow(RuleError);
  });

  it("scoreRound rejects a winner outside the duel — the fixed defect (RVW-030)", () => {
    // before the fix this returned "alice" (an alias outside the duel)
    expect(() => scoreRound([won("alice")])).toThrow(RuleError);
    expect(() => scoreRound([won(Player1), won("alice")])).toThrow(RuleError);
  });

  it("scoreMatch rejects an unresolved trick, a round won outside the duel, and a trick won outside the duel (RVW-030)", () => {
    const unresolved: Round[] = [
      { number: 1, winner: Player1, tricks: [won(Player1)] },
      { number: 2, winner: Player2, tricks: [open()] },
    ];
    expect(() => scoreMatch(unresolved)).toThrow(RuleError);

    const alienRound: Round[] = [{ number: 1, winner: "alice", tricks: [won(Player1)] }];
    expect(() => scoreMatch(alienRound)).toThrow(RuleError);

    const alienTrick: Round[] = [{ number: 1, winner: Player1, tricks: [won("alice")] }];
    expect(() => scoreMatch(alienTrick)).toThrow(RuleError);
  });
});
