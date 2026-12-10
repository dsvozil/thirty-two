// Acceptance tests for TASK-002 / REQ-002 (trick resolution — value first, then suit rank).
// Derived from REQ-002's Given/When/Then acceptance criteria and the TST-005/006/007/008
// definitions in docs/sprints/sprint-01/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  RuleError,
  SUITS,
  SUIT_RANK,
  VALUES,
  cardId,
  compareCards,
  createDeck,
  removeCard,
  resolveTrick,
  type Card,
  type CardValue,
  type Suit,
} from "../../src/game";

const card = (value: CardValue, suit: Suit): Card => ({ value, suit });

/**
 * The follower's policy used by TST-007 only: it answers AFTER seeing the leader's
 * card, so it takes the trick when it can (the bot itself is TASK-004, out of scope).
 */
function chooseLowestThatBeats(leaderCard: Card, hand: readonly Card[]): Card {
  const beating = hand.filter((c) => compareCards(c, leaderCard) === 1);
  const pool = beating.length > 0 ? beating : hand;
  return [...pool].sort((a, b) => compareCards(a, b))[0]!;
}

describe("trick resolution (REQ-002)", () => {
  it("TST-005 the higher value takes the trick (REQ-002 AC1)", () => {
    const leader = card(7, "H");
    const opponent = card(4, "C");
    expect(compareCards(leader, opponent)).toBe(1);
    // Player1 leads this trick: the owner of 7♥ takes it
    expect(resolveTrick(Player1, leader, opponent)).toBe(Player1);
    // value beats suit: 8♥ beats 2♣ even though clubs rank above hearts
    expect(compareCards(card(2, "C"), card(8, "H"))).toBe(-1);
    // the same trick led by Player2: the follower's 8♥ takes it, so Player1's alias comes back
    expect(resolveTrick(Player2, card(2, "C"), card(8, "H"))).toBe(Player1);
  });

  it("TST-005b a Player2-led trick Player2 wins returns Player2's alias (DEC-008 / REQ-005)", () => {
    // 7♥ beats 4♣, and Player2 led: the winner's alias is Player2's
    expect(resolveTrick(Player2, card(7, "H"), card(4, "C"))).toBe(Player2);
    expect(resolveTrick(Player2, card(7, "H"), card(4, "C"))).toBe("Player2");
  });

  it("TST-006 equal values: the higher suit wins for every suit pair (REQ-002 AC2)", () => {
    let checked = 0;
    for (const value of VALUES) {
      for (const a of SUITS) {
        for (const b of SUITS) {
          if (a === b) continue;
          const expected = SUIT_RANK[a] > SUIT_RANK[b] ? 1 : -1;
          expect(compareCards(card(value, a), card(value, b)), `${value}${a} vs ${value}${b}`).toBe(
            expected,
          );
          checked++;
        }
      }
    }
    // table-driven over all equal-value pairs: 8 values × 12 ordered suit pairs
    expect(checked).toBe(VALUES.length * SUITS.length * (SUITS.length - 1));
    // the worked example (REQ-002 / the preview): 5♣ beats 5♥ — equal value, higher suit
    expect(compareCards(card(5, "H"), card(5, "C"))).toBe(-1);
  });

  it("TST-007 the opponent answers knowing the leader's card; both hands shrink by one (REQ-002 AC3)", () => {
    const player1Hand = [card(7, "H"), card(3, "S")];
    const player2Hand = [card(4, "C"), card(8, "D")];
    const leaderCard = player1Hand[0]!;

    // the follower chooses after seeing the leader's card: the lowest card that beats it
    const reply = chooseLowestThatBeats(leaderCard, player2Hand);
    expect(reply).toEqual(card(8, "D")); // 4♣ cannot beat 7♥; 8♦ can — the leader's card drove the choice
    expect(resolveTrick(Player1, leaderCard, reply)).toBe(Player2);

    // per-trick bookkeeping: both hands have exactly one card fewer
    const player1After = removeCard(player1Hand, leaderCard);
    const player2After = removeCard(player2Hand, reply);
    expect(player1After.map(cardId)).not.toContain(cardId(leaderCard));
    expect(player2After.map(cardId)).not.toContain(cardId(reply));
    expect(player1After).toHaveLength(player1Hand.length - 1);
    expect(player2After).toHaveLength(player2Hand.length - 1);
    // pure: the hands passed in are untouched
    expect(player1Hand).toHaveLength(2);
    expect(player2Hand).toHaveLength(2);
  });

  it("TST-008 a trick is never a tie: any two distinct cards have exactly one winner (REQ-002 AC4)", () => {
    const deck = createDeck();
    let pairs = 0;
    for (let i = 0; i < deck.length; i++) {
      for (let j = i + 1; j < deck.length; j++) {
        const a = deck[i]!;
        const b = deck[j]!;
        const ab = compareCards(a, b);
        expect([1, -1]).toContain(ab); // never 0
        expect(compareCards(b, a)).toBe(-ab); // exactly one of the two is the winner
        const firstWins = ab === 1;
        expect(resolveTrick(Player1, a, b)).toBe(firstWins ? Player1 : Player2);
        expect(resolveTrick(Player2, b, a)).toBe(firstWins ? Player1 : Player2);
        pairs++;
      }
    }
    expect(pairs).toBe((32 * 31) / 2); // all distinct pairs of the 32-card deck
  });

  it("TST-008b comparing a card with itself is an error, not a tie (RVW-011)", () => {
    expect(() => compareCards(card(5, "C"), card(5, "C"))).toThrow(RuleError);
  });

  it("TST-008c only a known player alias can lead a trick (DEC-008)", () => {
    expect(() => resolveTrick("alice", card(7, "H"), card(4, "C"))).toThrow(RuleError);
  });

  it("TST-007b removeCard rejects a card that is not in the hand (RVW-030)", () => {
    const hand = [card(7, "H"), card(3, "S")];
    expect(() => removeCard(hand, card(5, "C"))).toThrow(RuleError);
    // the failed removal leaves the hand untouched (pure — no partial mutation)
    expect(hand.map(cardId)).toEqual([cardId(card(7, "H")), cardId(card(3, "S"))]);
  });

  it("TST-016 trick resolution is a smoke ceiling — single call plus a 10 000-call sum — not a performance baseline (REQ-101 / RVW-034)", () => {
    // RVW-034: the < 100 ms single-call ceiling is a tautology around a microsecond call; it
    // is a smoke check, not a performance baseline. REQ-101's "no network round-trip" clause
    // is enforced by TST-018 (tests/game/policy.test.ts). The amortised sum adds a cheap,
    // non-flaky upper bound on the real work.
    const start = performance.now();
    resolveTrick(Player1, card(7, "H"), card(4, "C"));
    expect(performance.now() - start).toBeLessThan(100);

    const batchStart = performance.now();
    for (let i = 0; i < 10_000; i++) resolveTrick(Player1, card(7, "H"), card(4, "C"));
    // measured ≈ 1.5 ms locally; 1000 ms leaves a very wide, non-flaky margin
    expect(performance.now() - batchStart).toBeLessThan(1000);
  });
});
