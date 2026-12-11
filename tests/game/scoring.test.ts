// Acceptance tests for TASK-003 — round scoring (REQ-003, generalised to N players in
// TASK-025 / DEC-028). The match scoring here exercises the **transitional** model
// (most total tricks — TASK-025); the points model replaces it in TASK-007 (REQ-011).
// Derived from the TST-009/010/011 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  Player3,
  RuleError,
  scoreMatch,
  scoreRound,
  type Card,
  type PlayerId,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** A resolved trick won by `winner` (the cards themselves are irrelevant to scoring). */
function won(winner: PlayerId): Trick {
  return {
    leader: Player1,
    plays: [
      { player: Player1, card: card(7, "H") },
      { player: Player2, card: card(7, "D") },
    ],
    winner,
  };
}

/**
 * A finished round whose recorded `winner` is **derived from its own tricks** with
 * `scoreRound` (RVW-033) — so a fixture can never label a round with a winner its tricks
 * contradict.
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

  it("TST-009c three-way ties at the top are drawn (DEC-028)", () => {
    expect(scoreRound([won(Player1), won(Player2), won(Player3)])).toBe("draw");
  });
});

describe("match scoring — the transitional most-total-tricks model (TASK-025)", () => {
  it("TST-010 the player with the most total tricks wins the match (transitional)", () => {
    const rounds = [
      round(1, [won(Player1)]),
      round(2, [won(Player1), won(Player2), won(Player1)]),
      round(3, [won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw"); // 3–3 total tricks
    // a decisive example
    const decisive = scoreMatch([round(1, [won(Player1)]), round(2, [won(Player1), won(Player2)])]);
    expect(decisive.tricksWon).toEqual({ Player1: 2, Player2: 1 });
    expect(decisive.result).toBe(Player1);
  });

  it("TST-010b equal total tricks is a drawn match (transitional)", () => {
    const rounds = [
      round(1, [won(Player1), won(Player1)]),
      round(2, [won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.tricksWon).toEqual({ Player1: 2, Player2: 2 });
    expect(result.result).toBe("draw");
  });

  it("TST-011 the worked example sums the total tricks (transitional)", () => {
    // Player1 takes 1 + 1 + 1 = 3 tricks; Player2 takes 0 + 1 + 2 = 3 → drawn
    const rounds = [
      round(1, [won(Player1)]),
      round(2, [won(Player1), won(Player2)]),
      round(3, [won(Player1), won(Player2), won(Player2)]),
    ];
    const result = scoreMatch(rounds);
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3 });
    expect(result.result).toBe("draw");
  });
});

// Negative paths for the typed scoring boundary (RVW-030). Rounds are built as plain
// literals rather than through the `round()` helper so the invalid shapes can be expressed.
describe("scoring boundary errors (RVW-030)", () => {
  /** A trick already played but not yet resolved (no `winner`). */
  const open = (): Trick => ({
    leader: Player1,
    plays: [
      { player: Player1, card: card(8, "C") },
      { player: Player2, card: card(10, "D") },
    ],
  });

  it("scoreRound rejects a trick that is not resolved (RVW-030)", () => {
    expect(() => scoreRound([open()])).toThrow(RuleError);
    expect(() => scoreRound([won(Player1), open()])).toThrow(RuleError);
  });

  it("scoreRound rejects a winner outside the table — the fixed defect (RVW-030)", () => {
    // before the fix this returned "alice" (an alias outside the table)
    expect(() => scoreRound([won("alice")])).toThrow(RuleError);
    expect(() => scoreRound([won(Player1), won("alice")])).toThrow(RuleError);
  });

  it("scoreMatch rejects an unresolved trick and a trick won outside the table (RVW-030)", () => {
    const unresolved: Round[] = [
      { number: 1, winner: Player1, tricks: [won(Player1)] },
      { number: 2, winner: Player2, tricks: [open()] },
    ];
    expect(() => scoreMatch(unresolved)).toThrow(RuleError);

    const alienTrick: Round[] = [{ number: 1, winner: Player1, tricks: [won("alice")] }];
    expect(() => scoreMatch(alienTrick)).toThrow(RuleError);
  });
});
