// Acceptance tests (atdd) for TASK-007 — the points model (DEC-029 / DES-015). Derived from
// REQ-011 (score the match by prediction points) and the TST-067 definition in
// docs/sprints/sprint-05/test-strategy.md. This REPLACES the retired REQ-003 tests
// (TST-009/010/011) — the transitional "most total tricks" model is gone.
//
// A hit (bid == tricks) scores 10 + tricks; a miss scores only the tricks. The match is won
// by the most points; among players tied on points, the most total tricks wins; if still
// tied, those players draw.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  Player3,
  RuleError,
  roundBonus,
  scoreMatch,
  scoreRound,
  type Bid,
  type Card,
  type PlayerId,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";
import { card } from "./fixtures";

const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** A resolved trick won by `winner` (the cards themselves are irrelevant to scoring). */
function won(winner: PlayerId): Trick {
  return {
    leader: winner,
    plays: [{ player: winner, card: card(7, "H") }],
    winner,
  };
}

/** A player's round: `take` tricks won by `player` in a round where `player` bid `amount`. */
function bidsAndTricks(
  entries: readonly { player: PlayerId; amount: number; take: number }[],
): { bids: Bid[]; tricksWon: Record<PlayerId, number> } {
  const bids: Bid[] = [];
  const tricksWon: Record<PlayerId, number> = {};
  for (const entry of entries) {
    bids.push(bid(entry.player, entry.amount));
    tricksWon[entry.player] = entry.take;
  }
  return { bids, tricksWon };
}

/** A finished round whose `scores` are derived from its bids + tricks won (self-consistent). */
function roundOf(
  number: 1 | 2 | 3,
  entries: readonly { player: PlayerId; amount: number; take: number }[],
): Round {
  const { bids, tricksWon } = bidsAndTricks(entries);
  const tricks: Trick[] = [];
  for (const entry of entries) {
    for (let i = 0; i < entry.take; i++) tricks.push(won(entry.player));
  }
  return { number, tricks, bids, scores: scoreRound(bids, tricksWon) };
}

/** A round with explicit `scores`/`wins` — used to pin the tie-break chain (REQ-011 AC2/AC4). */
function scoredRound(
  number: 1 | 2 | 3,
  wins: readonly PlayerId[],
  scores: Record<PlayerId, number>,
): Round {
  return { number, tricks: wins.map(won), bids: [], scores };
}

describe("TST-067 — round scoring: a hit is 10 + tricks, a miss is tricks (REQ-011 AC1)", () => {
  it("TST-067 a hit (bid == tricks) scores 10 + tricks", () => {
    expect(scoreRound([bid(Player1, 1)], { Player1: 1 })).toEqual({ Player1: 11 });
    expect(scoreRound([bid(Player1, 2)], { Player1: 2 })).toEqual({ Player1: 12 });
    expect(scoreRound([bid(Player1, 0)], { Player1: 0 })).toEqual({ Player1: 10 });
    expect(scoreRound([bid(Player1, 3)], { Player1: 3 })).toEqual({ Player1: 13 });
  });

  it("TST-067 a miss (bid != tricks) scores only the tricks", () => {
    expect(scoreRound([bid(Player1, 1)], { Player1: 0 })).toEqual({ Player1: 0 });
    expect(scoreRound([bid(Player1, 0)], { Player1: 2 })).toEqual({ Player1: 2 });
    expect(scoreRound([bid(Player1, 2)], { Player1: 1 })).toEqual({ Player1: 1 });
    // a player absent from the tally took nothing
    expect(scoreRound([bid(Player1, 1)], {})).toEqual({ Player1: 0 });
  });

  it("TST-067 scores every bidder in the round (a 2-player round of 1 trick)", () => {
    // P1 bids 1 and takes it (hit -> 11); P2 bids 0 and takes nothing (hit -> 10)
    expect(scoreRound([bid(Player1, 1), bid(Player2, 0)], { Player1: 1, Player2: 0 })).toEqual({
      Player1: 11,
      Player2: 10,
    });
  });
});

describe("TST-067 — the match is won by points (REQ-011 AC2/AC3)", () => {
  it("TST-067 the worked example sums the points: bid 1 / take 1 (11) then bid 0 / take 2 (2) -> 13", () => {
    const rounds = [
      roundOf(1, [{ player: Player1, amount: 1, take: 1 }]),
      roundOf(2, [{ player: Player1, amount: 0, take: 2 }]),
    ];
    const result = scoreMatch(rounds);
    expect(result.points[Player1]).toBe(13);
    expect(result.result).toBe(Player1);
  });

  it("TST-067 the winner has the most points summed over the rounds", () => {
    const rounds = [
      roundOf(1, [
        { player: Player1, amount: 1, take: 1 }, // 11
        { player: Player2, amount: 0, take: 0 }, // 10
      ]),
      roundOf(2, [
        { player: Player1, amount: 0, take: 0 }, // 10
        { player: Player2, amount: 2, take: 2 }, // 12
      ]),
    ];
    const result = scoreMatch(rounds);
    expect(result.points).toEqual({ Player1: 21, Player2: 22 });
    expect(result.result).toBe(Player2);
  });

  it("TST-067 among players tied on points, the most total tricks wins (REQ-011 AC2)", () => {
    // Both tie on 10 points; P1 took 4 tricks, P2 took 1 -> P1 wins on the trick tie-break
    const rounds = [
      scoredRound(1, [Player1], { Player1: 5, Player2: 5 }),
      scoredRound(2, [Player1, Player1, Player1, Player2], { Player1: 5, Player2: 5 }),
    ];
    const result = scoreMatch(rounds);
    expect(result.points).toEqual({ Player1: 10, Player2: 10 });
    expect(result.tricksWon).toEqual({ Player1: 4, Player2: 1 });
    expect(result.result).toBe(Player1);
  });

  it("TST-067 a full points tie with equal tricks is a draw", () => {
    const rounds = [
      scoredRound(1, [Player1, Player2], { Player1: 11, Player2: 11 }),
    ];
    const result = scoreMatch(rounds);
    expect(result.points).toEqual({ Player1: 11, Player2: 11 });
    expect(result.tricksWon).toEqual({ Player1: 1, Player2: 1 });
    expect(result.result).toBe("draw");
  });
});

describe("TST-067 — a three-way points tie ranks by total tricks (REQ-011 AC4)", () => {
  it("TST-067 the most total tricks wins the three-way tie", () => {
    const rounds = [scoredRound(1, [Player1, Player1, Player1, Player1, Player2, Player2, Player3], {
      Player1: 6,
      Player2: 6,
      Player3: 6,
    })];
    const result = scoreMatch(rounds);
    expect(result.points).toEqual({ Player1: 6, Player2: 6, Player3: 6 });
    expect(result.tricksWon).toEqual({ Player1: 4, Player2: 2, Player3: 1 });
    expect(result.result).toBe(Player1);
  });

  it("TST-067 two still tied on tricks draw, and the third ranks below", () => {
    const rounds = [scoredRound(1, [Player1, Player1, Player1, Player2, Player2, Player2, Player3], {
      Player1: 6,
      Player2: 6,
      Player3: 6,
    })];
    const result = scoreMatch(rounds);
    expect(result.tricksWon).toEqual({ Player1: 3, Player2: 3, Player3: 1 });
    // P1 and P2 are tied on BOTH points and tricks -> they draw; P3 ranks below
    expect(result.result).toBe("draw");
  });
});

describe("TST-067 — the scoring boundary (RVW-030)", () => {
  it("TST-067 scoreMatch rejects a match with an unresolved trick", () => {
    const open: Trick = { leader: Player1, plays: [{ player: Player1, card: card(9, "S") }] };
    const rounds: Round[] = [
      { number: 1, tricks: [won(Player1)], bids: [], scores: { Player1: 11 } },
      { number: 2, tricks: [open], bids: [], scores: { Player1: 0 } },
    ];
    expect(() => scoreMatch(rounds)).toThrow(RuleError);
  });

  it("TST-067 scoreMatch rejects a trick won outside the table", () => {
    const rounds: Round[] = [
      { number: 1, tricks: [won("alice")], bids: [], scores: { alice: 11 } },
    ];
    expect(() => scoreMatch(rounds)).toThrow(RuleError);
  });
});

describe("RVW-503 — a seat with no points entry is still ranked", () => {
  it("RVW-503 a seat present only through its bid counts as 0, so the top spot ties instead of going to the sole scored seat", () => {
    // Player1 is scored 0; Player2 appears only as a bidder (no points entry) and is also 0.
    // Both are top with 0 points and 0 tricks, so the match is a DRAW — a seat absent from the
    // points tally must not be dropped from the tie detection (the pre-RVW-503 behaviour).
    const round: Round = {
      number: 1,
      tricks: [],
      bids: [bid(Player2, 0)],
      scores: { [Player1]: 0 },
    };
    const result = scoreMatch([round]);
    expect(result.points).toEqual({ [Player1]: 0 });
    expect(result.result).toBe("draw");
  });

  it("RVW-503 a genuinely higher score still wins over a 0-ranked absent seat", () => {
    const round: Round = {
      number: 1,
      tricks: [],
      bids: [bid(Player2, 0)],
      scores: { [Player1]: 11 },
    };
    const result = scoreMatch([round]);
    expect(result.points).toEqual({ [Player1]: 11 });
    expect(result.result).toBe(Player1);
  });
});

// RVW-953: the hit/miss BONUS is a single engine rule (`roundBonus`), consumed by `scoreRound`
// and read by the trick-result overlay for its `bonus + tricks = score` equation — so the
// equation is NOT re-derived in the view.
describe("roundBonus (REQ-011 / RVW-953)", () => {
  it("adds the flat 10 bonus on a hit (bid === tricks)", () => {
    expect(roundBonus(2, 2)).toBe(10);
    expect(roundBonus(0, 0)).toBe(10);
  });

  it("adds no bonus on a miss or before a bid is placed", () => {
    expect(roundBonus(2, 1)).toBe(0);
    expect(roundBonus(0, 3)).toBe(0);
    expect(roundBonus(null, 0)).toBe(0);
  });

  it("is consistent with scoreRound (score = roundBonus + tricks)", () => {
    const { bids, tricksWon } = bidsAndTricks([{ player: Player1, amount: 3, take: 3 }]);
    const scores = scoreRound(bids, tricksWon);
    expect(scores[Player1]).toBe(roundBonus(3, 3) + 3);
  });
});
