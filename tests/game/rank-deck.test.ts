// Acceptance tests (atdd) for TASK-019 — the common deck, ranks 7–A (DEC-027 / DES-013).
// Derived from REQ-001 AC5 (the 32 common cards in the revised rank/suit strength order),
// REQ-002 (rank then suit) and the TST-061 / TST-063 definitions in
// docs/sprints/sprint-05/test-strategy.md.
//
// The rank model: a numeric rank 7..14 (10=10, J=11, Q=12, K=13, A=14); a `rankLabel`
// maps a rank to its display label; a card id is `rankLabel(rank) + suit` ("7H"…"AH").
// These are written BEFORE the engine holds ranks (Step 3.1): they fail while the deck
// still carries the abstract value 1..8 and passes once the rank model lands.
import { describe, expect, it } from "vitest";
import {
  SUITS,
  SUIT_RANK,
  cardId,
  compareCards,
  createDeck,
  rankLabel,
  type Card,
  type Rank,
  type Suit,
} from "../../src/game";

/** The expected display label of each rank (DEC-027). */
const RANK_LABELS: Readonly<Record<Rank, string>> = {
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};

/** The eight ranks of the common deck, low to high. */
const RANKS: readonly Rank[] = [7, 8, 9, 11, 12, 13, 10, 14];

describe("TST-061 — the deck is the 32 common cards, ranks 7–A (REQ-001 AC5, DEC-027)", () => {
  it("createDeck() returns exactly the 32 distinct common cards (ranks 7..14 × 4 suits)", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(32);
    // every (rank, suit) pair is present, and no other card exists
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        expect(deck).toContainEqual({ suit, rank });
      }
    }
    expect(new Set(deck.map(cardId)).size).toBe(32);

    // the rank set is exactly 7..14 — no abstract value 1..8 survives
    const ranks = [...new Set(deck.map((card) => (card as Card).rank))].sort((a, b) => a - b);
    expect(ranks).toEqual([7, 8, 9, 10, 11, 12, 13, 14]);
    expect(
      deck.some((card) => (card as unknown as { value?: number }).value !== undefined),
      "cards must carry a `rank`, never a legacy `value`",
    ).toBe(false);
  });

  it("exposes the requested rank and suit strength orders", () => {
    expect(RANKS.map(rankLabel)).toEqual(["7", "8", "9", "J", "Q", "K", "10", "A"]);
    expect(SUITS).toEqual(["D", "H", "S", "C"]);
    expect(SUIT_RANK).toEqual({ D: 1, H: 2, S: 3, C: 4 });
  });

  it("rankLabel maps numeric ranks to their display labels", () => {
    for (const rank of RANKS) {
      expect(rankLabel(rank)).toBe(RANK_LABELS[rank]);
    }
  });

  it('a card id is rankLabel + suit: 7♥ → "7H", A♥ → "AH", 10♠ → "10S"', () => {
    expect(cardId({ rank: 7, suit: "H" })).toBe("7H");
    expect(cardId({ rank: 14, suit: "H" })).toBe("AH");
    expect(cardId({ rank: 10, suit: "S" })).toBe("10S");
    expect(cardId({ rank: 11, suit: "D" })).toBe("JD");
  });
});

describe("TST-063 — a trick resolves by rank, then suit (REQ-002, DEC-027)", () => {
  it("between equal ranks the higher suit wins for every suit pair (♦<♥<♠<♣); never a tie", () => {
    let checked = 0;
    for (const rank of RANKS) {
      for (const a of SUITS) {
        for (const b of SUITS) {
          if (a === b) continue;
          const expected: 1 | -1 = SUIT_RANK[a] > SUIT_RANK[b] ? 1 : -1;
          expect(
            compareCards({ rank, suit: a }, { rank, suit: b }),
            `${rank}${a} vs ${rank}${b}`,
          ).toBe(expected);
          checked++;
        }
      }
    }
    // table-driven over all equal-rank pairs: 8 ranks × 12 ordered suit pairs
    expect(checked).toBe(RANKS.length * SUITS.length * (SUITS.length - 1));
  });

  it("rank strength dominates suit and follows 7<8<9<J<Q<K<10<A", () => {
    expect(compareCards({ rank: 8, suit: "H" }, { rank: 7, suit: "C" })).toBe(1);
    expect(compareCards({ rank: 7, suit: "C" }, { rank: 8, suit: "H" })).toBe(-1);
    expect(compareCards({ rank: 10, suit: "D" }, { rank: 13, suit: "S" })).toBe(1);
    expect(compareCards({ rank: 13, suit: "S" }, { rank: 11, suit: "D" })).toBe(1);
    expect(compareCards({ rank: 14, suit: "D" }, { rank: 10, suit: "S" })).toBe(1);
    // At equal rank, clubs outrank spades under the requested suit order.
    expect(compareCards({ rank: 8, suit: "H" }, { rank: 8, suit: "C" })).toBe(-1);
    expect(compareCards({ rank: 8, suit: "S" }, { rank: 8, suit: "C" })).toBe(-1);
    expect(compareCards({ rank: 8, suit: "C" }, { rank: 8, suit: "S" })).toBe(1);
  });
});

// A small guard: the test's own expectations use the rank type, so a compile-time slip
// (a legacy `value`) is visible here rather than only at `npm run typecheck`.
const _rankSample: Rank = 7;
const _suitSample: Suit = "H";
void _rankSample;
void _suitSample;
