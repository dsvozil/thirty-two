// Acceptance tests for TASK-001 / REQ-001 (deck, shuffle, dealing).
// These are derived from REQ-001's Given/When/Then acceptance criteria and the
// TST-001/002/004/015 definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  createDeck,
  createRng,
  dealRound,
  shuffle,
  cardId,
  DECK_SIZE,
  type Card,
} from "../../src/game";

describe("deck, shuffle and dealing (REQ-001)", () => {
  it("TST-001 dealRound deals r cards to each player (REQ-001 AC1)", () => {
    const deck = createDeck();
    for (const r of [1, 2, 3] as const) {
      const deal = dealRound(deck, r);
      expect(deal.Player1).toHaveLength(r);
      expect(deal.Player2).toHaveLength(r);
      expect(deal.remaining).toHaveLength(DECK_SIZE - 2 * r);
    }
  });

  it("TST-002 a full match deals 12 distinct cards out of 32 (REQ-001 AC2)", () => {
    let remaining = shuffle(createDeck(), createRng(42));
    const dealt: Card[] = [];
    for (const r of [1, 2, 3] as const) {
      const deal = dealRound(remaining, r);
      dealt.push(...deal.Player1, ...deal.Player2);
      remaining = deal.remaining;
    }
    expect(dealt).toHaveLength(12);
    expect(new Set(dealt.map(cardId)).size).toBe(12);
  });

  it("TST-004 over 1000 matches every hand size is (r, r) and no card id repeats (REQ-001 AC4)", () => {
    const rng = createRng(123456789);
    for (let match = 0; match < 1000; match++) {
      let remaining = shuffle(createDeck(), rng);
      const dealtIds: string[] = [];
      for (const r of [1, 2, 3] as const) {
        const deal = dealRound(remaining, r);
        expect(deal.Player1).toHaveLength(r);
        expect(deal.Player2).toHaveLength(r);
        dealtIds.push(...deal.Player1.map(cardId), ...deal.Player2.map(cardId));
        remaining = deal.remaining;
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

  it("TST-015 dealing is under the 100 ms timing ceiling (REQ-101)", () => {
    const deck = shuffle(createDeck(), createRng(99));
    const start = performance.now();
    dealRound(deck, 3);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });
});
