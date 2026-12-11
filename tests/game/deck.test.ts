// Acceptance tests for TASK-001 / REQ-001 (deck, shuffle, dealing), generalised to the
// N-player per-seat deal in TASK-025 / DEC-028.
// These are derived from REQ-001's Given/When/Then acceptance criteria and the
// TST-001/002/004/015 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  createDeck,
  createRng,
  dealRound,
  seats,
  shuffle,
  cardId,
  DECK_SIZE,
  RuleError,
  type Card,
} from "../../src/game";

const TWO = seats(2);

describe("deck, shuffle and dealing (REQ-001)", () => {
  it("TST-001 dealRound deals r cards to each seat (REQ-001 AC1)", () => {
    const deck = createDeck();
    for (const r of [1, 2, 3] as const) {
      const deal = dealRound(deck, r, TWO);
      expect(deal[Player1]).toHaveLength(r);
      expect(deal[Player2]).toHaveLength(r);
      // the caller advances the deck by r cards per seat
      expect(deck.slice(r * TWO.length)).toHaveLength(DECK_SIZE - 2 * r);
    }
  });

  it("TST-002 a full match deals 12 distinct cards out of 32 (REQ-001 AC2)", () => {
    let remaining = shuffle(createDeck(), createRng(42));
    const dealt: Card[] = [];
    for (const r of [1, 2, 3] as const) {
      const deal = dealRound(remaining, r, TWO);
      dealt.push(...deal[Player1]!, ...deal[Player2]!);
      remaining = remaining.slice(r * TWO.length);
    }
    expect(dealt).toHaveLength(12);
    expect(new Set(dealt.map(cardId)).size).toBe(12);
  });

  it("TST-004 over 1000 matches every hand size is r and no card id repeats (REQ-001 AC4)", () => {
    const rng = createRng(123456789);
    for (let match = 0; match < 1000; match++) {
      let remaining = shuffle(createDeck(), rng);
      const dealtIds: string[] = [];
      for (const r of [1, 2, 3] as const) {
        const deal = dealRound(remaining, r, TWO);
        expect(deal[Player1]).toHaveLength(r);
        expect(deal[Player2]).toHaveLength(r);
        dealtIds.push(...deal[Player1]!.map(cardId), ...deal[Player2]!.map(cardId));
        remaining = remaining.slice(r * TWO.length);
      }
      expect(dealtIds).toHaveLength(12);
      expect(new Set(dealtIds).size).toBe(12);
    }
  });

  it("TST-004b shuffle only permutes the deck (no card created or lost)", () => {
    const deck = createDeck();
    const shuffled = shuffle(deck, createRng(1));
    expect(new Set(shuffled.map(cardId)).size).toBe(DECK_SIZE);
    // the input is not mutated (pure function)
    expect(deck.map(cardId)).toEqual(createDeck().map(cardId));
  });

  it("TST-004c shuffle is position-uniform over many seeded shuffles (bucket χ², DES-002 / RVW-029)", () => {
    // DES-002 promises a shuffle-uniformity test (RVW-029): a permutation check alone cannot
    // tell a real Fisher–Yates from a biased (naive-modulo) pass. We bucket the landing
    // position of a few tracked cards over T seeded shuffles and run a chi-square
    // goodness-of-fit test (df = 31). Out of 32 positions the uniform shuffle sits near df
    // (measured ≈ 28–30); a modulo-biased shuffle collapses the distribution and explodes
    // the statistic (measured ≈ 1.3e5), so the ceiling below is generous yet discriminating.
    const TRACKED = ["7H", "AC", "KS"] as const; // valid common-deck ids (ranks 7..A)
    const trials = 32000;
    const buckets = new Map<string, number[]>(TRACKED.map((id) => [id, new Array(DECK_SIZE).fill(0)]));
    for (let t = 0; t < trials; t++) {
      const shuffled = shuffle(createDeck(), createRng(t));
      for (let position = 0; position < shuffled.length; position++) {
        const slot = buckets.get(cardId(shuffled[position]!));
        if (slot) slot[position]++;
      }
    }
    const expected = trials / DECK_SIZE;
    for (const id of TRACKED) {
      const counts = buckets.get(id)!;
      const chiSquare = counts.reduce(
        (acc, observed) => acc + (observed - expected) ** 2 / expected,
        0,
      );
      // χ²(31) at p ≈ 0.001 is ~63.7; 100 leaves a wide, non-flaky margin for the uniform
      // shuffle while a biased one cannot get anywhere near it.
      expect(chiSquare, `${id} position distribution is biased (χ²=${chiSquare.toFixed(1)})`).toBeLessThan(100);
    }
  });

  it("TST-015 dealing is a smoke ceiling, not a performance baseline (REQ-101 / RVW-034)", () => {
    // RVW-034: < 100 ms around a microsecond call is a tautology, not a performance baseline.
    // REQ-101's substantive half ("no network round-trip at any point") is enforced by the
    // TST-018 policy scan (tests/game/policy.test.ts). This only smoke-checks that dealing
    // returns promptly instead of hanging or blocking.
    const deck = shuffle(createDeck(), createRng(99));
    const start = performance.now();
    dealRound(deck, 3, seats(5));
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });
});

// Negative paths for the typed deal boundary (RVW-030).
describe("dealRound boundary errors (RVW-030)", () => {
  it("dealRound rejects a round that is not a positive integer (RVW-030 / TASK-008)", () => {
    const deck = createDeck();
    for (const bad of [0, 3.5, -1, Number.NaN]) {
      expect(() => dealRound(deck, bad, TWO), `round=${bad}`).toThrow(RuleError);
    }
    // TASK-008: the round count is configurable, so a round beyond 3 is valid while the deck
    // can supply it (the old fixed `1..3` bound is gone; the deck length is the real bound).
    const deal = dealRound(deck, 4, TWO);
    expect(deal[Player1]).toHaveLength(4);
    expect(deal[Player2]).toHaveLength(4);
  });

  it("dealRound rejects an exhausted deck (RVW-030)", () => {
    // round 3 needs 6 cards; five are not enough
    expect(() => dealRound(createDeck().slice(0, 5), 3, TWO)).toThrow(RuleError);
    expect(() => dealRound([], 1, TWO)).toThrow(RuleError);
  });

  it("dealRound rejects an empty or duplicated table (DEC-028)", () => {
    const deck = createDeck();
    expect(() => dealRound(deck, 1, [])).toThrow(RuleError);
    expect(() => dealRound(deck, 1, [Player1, Player1])).toThrow(RuleError);
  });
});
