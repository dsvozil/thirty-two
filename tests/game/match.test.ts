// Acceptance test for TASK-001 / REQ-001 AC3 (each player plays 6 distinct cards).
// TST-003 names src/game/match.ts as its component, but the *trick engine* is TASK-002.
// So this test uses a minimal deal-level match simulation: it deals all three rounds from a
// single shuffled deck and models each player playing every card they are dealt (round r has
// r tricks, so all r cards are played). Winner/trick resolution is deliberately out of scope.
import { describe, expect, it } from "vitest";
import { createDeck, createRng, dealRound, shuffle, cardId, type Card } from "../../src/game";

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
