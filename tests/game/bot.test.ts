// Acceptance tests for TASK-004 / REQ-006 (the bot plays legally and quickly).
// Derived from REQ-006's Definitions + Given/When/Then acceptance criteria (AC1-AC6)
// and the TST-020..028 definitions in docs/sprints/sprint-02/test-strategy.md.
//
// The bot is a *stateless pure function* (DES-004 / DEC-013): it is handed
// `{ hand, unseen, playedCard? }` and returns a card of its hand. It never sees the
// opponent's hand — the `unseen` set is the whole public information (REQ-006 AC3).
//
// Sprint 5 (TASK-019 / DEC-027): the deck is the common ranks 7–A, so the mean is over
// **ranks**. Every old value v maps to the same-ordered rank v+6 (1→7 … 8→14); the rank
// sums below are recomputed (the full deck sums 336, mean 10.5 — was 144 / 4.5).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  cardId,
  compareCards,
  createDeck,
  createRng,
  decideBid,
  decideCard,
  lowestCard,
  meanRank,
  playMatch,
  seats,
  shuffle,
  strongestPlayed,
  type Bid,
  type BidInput,
  type BotInput,
  type Card,
  type ChooseCard,
  type PlayerId,
  type TrickPlay,
} from "../../src/game";
import { card } from "./fixtures";

/** The public unseen set implied by a hand: the 32 cards minus that hand (REQ-006). */
function unseenFor(hand: readonly Card[]): Card[] {
  const owned = new Set(hand.map(cardId));
  return createDeck().filter((c) => !owned.has(cardId(c)));
}

/** The unseen set the bot would compute while holding `hand` in a live match. */
function toBotInput(
  hand: readonly Card[],
  ctx: { playedCards: readonly Card[] },
): BotInput {
  const unseen = unseenFor(hand);
  // The bot beats the STRONGEST card played so far this trick (REQ-006 AC1); when it leads
  // there is no played card. `hand` is passed straight through: `BotInput.hand` is readonly,
  // so no defensive copy is needed (RVW-077).
  if (ctx.playedCards.length === 0) return { hand, unseen };
  const strongest = ctx.playedCards.reduce((best, card) =>
    compareCards(card, best) === 1 ? card : best,
  );
  return { hand, unseen, playedCard: strongest };
}

describe("bot heuristic (REQ-006 / TASK-004)", () => {
  it("TST-020 playing second: returns the lowest card that beats the played card (REQ-006 AC1)", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // A♠, Q♥, 8♦
    const unseen = unseenFor(hand);
    // TST-020 worked example: hand [A♠, Q♥, 8♦] vs J♥ → Q♥ (A♠ also beats, but Q♥ is lower)
    expect(decideCard({ hand, unseen, playedCard: card(11, "H") })).toEqual(card(12, "H"));
    // rank beats suit: against K♥ only Q♥ and A♠ qualify; the lowest of them is A♠
    expect(decideCard({ hand, unseen, playedCard: card(13, "H") })).toEqual(card(14, "S"));
  });

  it("TST-021 playing second: falls back to the lowest card when nothing beats it (REQ-006 AC1)", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // A♠, Q♥, 8♦
    const unseen = unseenFor(hand);
    // A♣ is the strongest card of the deck: nothing in the hand can beat it
    expect(decideCard({ hand, unseen, playedCard: card(14, "C") })).toEqual(card(8, "D"));
    // K♣ beats Q♥ and 8♦, but A♠ beats it — so the lowest beating card is A♠
    expect(decideCard({ hand, unseen, playedCard: card(13, "C") })).toEqual(card(14, "S"));
  });

  it("TST-022 leading: returns the lowest card whose rank beats the unseen average (REQ-006 AC2)", () => {
    const hand = [card(14, "S"), card(8, "D"), card(12, "H")]; // A♠, 8♦, Q♥
    const unseen = unseenFor(hand);
    // mean(unseen) = (336 - 34) / 29 = 302 / 29 ≈ 10.41 (REQ-006 definition "beats the average")
    expect(meanRank(unseen)).toBeGreaterThan(10.4);
    expect(meanRank(unseen)).toBeLessThan(10.5);
    // 8♦ (8) does not beat 10.41; Q♥ and A♠ do — the lowest of them is Q♥
    expect(decideCard({ hand, unseen })).toEqual(card(12, "H"));
  });

  it("TST-022 boundary — a card whose rank equals the unseen mean does not qualify (strict >, REQ-006 AC2 / RVW-073)", () => {
    // A crafted, *non-dealable* hand: no real deal (sizes 1/2/3, distinct cards) yields it,
    // but `decideCard` accepts any hand. Four 7s (sum 28) plus a J (11) remove 39 from the
    // deck's total 336, so the 27 unseen cards sum 297 → mean exactly 11 (an integer).
    // REQ-006 says a card beats the average only if its rank is *strictly* greater: a
    // rank-11 card equals the mean and must NOT qualify, so the bot falls back to its
    // lowest card (7♥). A `>`→`>=` mutation would wrongly return the J♥ here.
    const hand = [card(7, "H"), card(7, "D"), card(7, "S"), card(7, "C"), card(11, "H")];
    const unseen = unseenFor(hand);
    expect(unseen).toHaveLength(27);
    expect(meanRank(unseen)).toBe(11);
    expect(decideCard({ hand, unseen })).toEqual(card(7, "H"));

    // One card fewer: [7,7,7,11] → unseen sum 304 / 28 ≈ 10.857, so the J (11) now *strictly*
    // beats the mean and is chosen — the boundary is pinned from both sides.
    const justAbove = [card(7, "H"), card(7, "D"), card(7, "S"), card(11, "H")];
    const unseenAbove = unseenFor(justAbove);
    expect(meanRank(unseenAbove)).toBeGreaterThan(10.8);
    expect(meanRank(unseenAbove)).toBeLessThan(11);
    expect(decideCard({ hand: justAbove, unseen: unseenAbove })).toEqual(card(11, "H"));
  });

  it("TST-023 leading: falls back to the lowest card when nothing beats the average (REQ-006 AC2)", () => {
    const hand = [card(10, "S"), card(9, "H"), card(8, "D")]; // 10♠, 9♥, 8♦
    const unseen = unseenFor(hand);
    // mean(unseen) = (336 - 27) / 29 = 309 / 29 ≈ 10.66; every card in hand is ≤ 10
    expect(meanRank(unseen)).toBeGreaterThan(10.6);
    expect(decideCard({ hand, unseen })).toEqual(card(8, "D"));
  });

  it("TST-024 over many random hands and both roles, the returned card is always in the hand (REQ-006 AC3a)", () => {
    const rng = createRng(4242);
    const deck = createDeck();
    for (let i = 0; i < 500; i++) {
      const shuffled = shuffle(deck, rng);
      const size = 1 + Math.floor(rng() * 8);
      const hand = shuffled.slice(0, size);
      const unseen = shuffled.slice(size); // the 32 cards minus the hand
      // leading
      const lead = decideCard({ hand, unseen });
      expect(hand.map(cardId)).toContain(cardId(lead));
      // playing second, against a card the bot does not hold
      const played = unseen[0]!;
      const follow = decideCard({ hand, unseen, playedCard: played });
      expect(hand.map(cardId)).toContain(cardId(follow));
    }
  });

  it("TST-025 the choice is a pure function of hand + unseen (+ playedCard); the opponent's hand is never read (REQ-006 AC3)", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // A♠, Q♥, 8♦
    const unseen = unseenFor(hand);

    // (a) Type-level contract (the compile-time half of AC3): `BotInput` has no
    // opponent-hand slot. `@ts-expect-error` fails `npm run typecheck` if such a slot
    // is ever added — the type, not the comment, keeps the bot honest. (esbuild strips
    // these types at test time, so this half is enforced by `tsc`, not by the runner.)
    const wellFormed: BotInput = { hand, unseen, playedCard: card(11, "H") };
    void wellFormed;
    // @ts-expect-error — `opponentHand` is not part of BotInput: there is no slot for it
    const noOpponentSlot: BotInput = { hand, unseen, opponentHand: [card(13, "H")] };
    void noOpponentSlot;

    // (b) Runtime contract: even if a hidden opponent hand is smuggled into the argument,
    // the decision does not read it. Two views of the *same* public information, each
    // carrying a *different* `opponentHand` through a cast; if `decideCard` read that
    // property, the two outputs would differ. What this runtime check proves: the result
    // is invariant to a hidden opponent hand. (It does not, by itself, prove no slot
    // exists — (a) does that.)
    const viewedAsA = { hand, unseen, playedCard: card(11, "H"), opponentHand: [card(13, "H")] };
    const viewedAsB = {
      hand,
      unseen,
      playedCard: card(11, "H"),
      opponentHand: [card(7, "C"), card(7, "D"), card(10, "S")],
    };
    const fromA = decideCard(viewedAsA as unknown as BotInput);
    const fromB = decideCard(viewedAsB as unknown as BotInput);
    expect(fromA).toEqual(fromB);

    // determinism: identical public inputs, identical output
    expect(decideCard({ hand, unseen, playedCard: card(11, "H") })).toEqual(fromA);
    // pure: the inputs are never mutated
    expect(hand).toEqual([card(14, "S"), card(12, "H"), card(8, "D")]);
    expect(unseen).toHaveLength(29);
  });

  it("TST-026 an empty hand raises the engine's RuleError (REQ-006 AC5)", () => {
    expect(() => decideCard({ hand: [], unseen: createDeck() })).toThrow(RuleError);
    expect(() =>
      decideCard({ hand: [], unseen: createDeck(), playedCard: card(11, "H") }),
    ).toThrow(RuleError);
  });

  it("leading with an empty unseen set raises RuleError; meanRank([]) raises too (REQ-006 AC5 / RVW-071)", () => {
    // An empty set has no defined mean: a silent `0` would mask the boundary (RVW-071).
    expect(() => meanRank([])).toThrow(RuleError);
    // `decideCard` guards the same invariant explicitly when leading (REQ-006 AC5) ...
    expect(() => decideCard({ hand: [card(9, "H")], unseen: [] })).toThrow(RuleError);
    // ... but only when leading: playing second needs no average, so an empty unseen set
    // is harmless there and the bot just plays its lowest legal card.
    expect(decideCard({ hand: [card(9, "H")], unseen: [], playedCard: card(11, "H") })).toEqual(
      card(9, "H"),
    );
  });

  it("TST-027 10 000 decisions complete in under one second (REQ-006 AC6) — a smoke ceiling, not a performance baseline (RVW-080)", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // A♠, Q♥, 8♦
    const unseen = unseenFor(hand);
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) {
      // exercise both roles across the loop
      if (i % 2 === 0) decideCard({ hand, unseen });
      else decideCard({ hand, unseen, playedCard: card(11, "H") });
    }
    // measured ≈ a few ms locally; 1000 ms leaves a very wide, non-flaky margin
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("bot within a full match (TST-028 / REQ-006, REQ-002, REQ-005)", () => {
  it("TST-028 drives a seeded 3-round match with the bot as Player2's policy", () => {
    const recorded: { hand: Card[]; input: BotInput; chosen: Card }[] = [];

    // the bot's own policy: compute the public unseen set, then decideCard
    const botChoice: ChooseCard = (hand, ctx) => {
      const input = toBotInput(hand, ctx);
      const chosen = decideCard(input);
      recorded.push({ hand: [...hand], input, chosen });
      return chosen;
    };
    // Player2 is the bot; Player1 keeps the deterministic baseline policy
    const policy: ChooseCard = (hand, ctx) =>
      ctx.player === Player2 ? botChoice(hand, ctx) : lowestCard(hand, ctx);

    const seeds = [11, 22, 33, 44, 55];
    for (const seed of seeds) {
      const { result, rounds, state } = playMatch(createRng(seed), seats(2), policy, 3);
      // a valid MatchResult is produced at the end of the whole match
      const aliases: PlayerId[] = [Player1, Player2];
      expect([...aliases, "draw"]).toContain(result.result);
      for (const player of Object.keys(result.tricksWon)) {
        expect(aliases).toContain(player);
      }
      const total = aliases.reduce((sum, p) => sum + (result.tricksWon[p] ?? 0), 0);
      expect(total).toBe(6);
      expect(rounds).toHaveLength(ROUNDS);
      expect(state.history).toHaveLength(ROUNDS);
    }

    // every bot decision is legal: it plays a card it actually holds (REQ-006 AC3a). RVW-081:
    // determinism is already pinned by TST-025, so this does NOT re-evaluate decideCard on the
    // recorded input; it asserts the recorded hand + choice instead.
    let botLed = 0;
    let botFollowed = 0;
    for (const decision of recorded) {
      expect(decision.hand.map(cardId)).toContain(cardId(decision.chosen));
      if (decision.input.playedCard === undefined) botLed++;
      else botFollowed++;
    }
    // over the five matches the bot must have exercised both roles
    expect(botLed).toBeGreaterThan(0);
    expect(botFollowed).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// TASK-007 — the bot's BID (REQ-006 AC8, REQ-015 / DEC-030). Two deterministic policies:
// "expected" (the count of the bot's cards whose rank strictly beats the unseen mean) and
// "simple" (⌊r/2⌋); both clamp to 0..r and adjust off an equalising total when bidding last.
// ---------------------------------------------------------------------------
describe("TST-069 — the bot's bid follows the selected policy and the constraint (REQ-006 AC8, REQ-015)", () => {
  /** The public unseen set implied by a hand (REQ-006). */
  function unseenOf(hand: readonly Card[]): Card[] {
    const owned = new Set(hand.map(cardId));
    return createDeck().filter((c) => !owned.has(cardId(c)));
  }
  const bidsOf = (amounts: readonly number[]): Bid[] =>
    amounts.map((amount, index) => ({ player: `Player${index + 2}` as PlayerId, amount }));
  const input = (overrides: Partial<BidInput> & Pick<BidInput, "hand" | "r">): BidInput => ({
    unseen: unseenOf(overrides.hand),
    bidsSoFar: [],
    difficulty: "expected",
    isLast: false,
    ...overrides,
  });

  it('TST-069 expected: bids the count of its cards whose rank strictly beats the unseen mean', () => {
    // hand [A♠, 8♦, Q♥]: mean(unseen) ≈ 10.41; Q (12) and A (14) strictly beat it -> 2
    const hand = [card(14, "S"), card(8, "D"), card(12, "H")];
    expect(meanRank(unseenOf(hand))).toBeGreaterThan(10.4);
    expect(decideBid(input({ hand, r: 3, difficulty: "expected" }))).toBe(2);
    // hand [10♠, 9♥, 8♦]: mean ≈ 10.66; nothing strictly beats it -> 0
    const low = [card(10, "S"), card(9, "H"), card(8, "D")];
    expect(decideBid(input({ hand: low, r: 3, difficulty: "expected" }))).toBe(0);
  });

  it("TST-069 expected clamps the count to 0..r", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // 2 cards beat the mean
    // r = 1 -> the raw count 2 is clamped to 1
    expect(decideBid(input({ hand, r: 1, difficulty: "expected" }))).toBe(1);
  });

  it("TST-069 simple: bids a fixed ⌊r/2⌋, clamped to 0..r", () => {
    const hand = [card(14, "S"), card(8, "D")];
    expect(decideBid(input({ hand, r: 3, difficulty: "simple" }))).toBe(1);
    expect(decideBid(input({ hand, r: 2, difficulty: "simple" }))).toBe(1);
    expect(decideBid(input({ hand, r: 1, difficulty: "simple" }))).toBe(0);
  });

  it("TST-069 when bidding LAST it moves off an equalising total (bid−1, or 1 when the bid is 0)", () => {
    // simple r = 2 -> 1; earlier bids total 1, so the equaliser is 1 -> step down to 0
    const hand = [card(14, "S"), card(8, "D")];
    expect(
      decideBid(input({ hand, r: 2, difficulty: "simple", bidsSoFar: bidsOf([1]), isLast: true })),
    ).toBe(0);
    // simple r = 1 -> 0; earlier bids total 1, so the equaliser is 0 -> step up to 1
    expect(
      decideBid(input({ hand, r: 1, difficulty: "simple", bidsSoFar: bidsOf([1]), isLast: true })),
    ).toBe(1);
    // expected r = 3 -> 2; earlier bids total 1, equaliser 2 -> step down to 1
    const rich = [card(14, "S"), card(8, "D"), card(12, "H")];
    expect(
      decideBid(input({ hand: rich, r: 3, difficulty: "expected", bidsSoFar: bidsOf([1]), isLast: true })),
    ).toBe(1);
  });

  it("TST-069 the bid is legal, honours the last-bidder constraint, and is deterministic", () => {
    const hands = [
      [card(14, "S"), card(8, "D"), card(12, "H")],
      [card(10, "S"), card(9, "H"), card(8, "D")],
    ];
    for (const difficulty of ["expected", "simple"] as const) {
      for (const hand of hands) {
        for (const r of [1, 2, 3]) {
          for (const isLast of [false, true]) {
            const bidsSoFar = bidsOf(r === 1 ? [1] : [0]);
            const args = input({ hand, r, difficulty, bidsSoFar, isLast });
            const value = decideBid(args);
            expect(Number.isInteger(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThanOrEqual(r);
            if (isLast) {
              const equaliser = r - bidsSoFar.reduce((sum, b) => sum + b.amount, 0);
              expect(value, `must not equalise (r=${r})`).not.toBe(equaliser);
            }
            // deterministic: the same public input yields the same bid
            expect(decideBid(args)).toBe(value);
          }
        }
      }
    }
  });

  it("TST-069 an empty hand raises the engine's RuleError (no bid to make)", () => {
    expect(() => decideBid(input({ hand: [], r: 1 }))).toThrow(RuleError);
  });
});

// ---------------------------------------------------------------------------
// TST-068 — the bot's card choice generalises to the STRONGEST card played (REQ-006 AC1/AC2,
// DEC-028). The "playing second" rule was previously only pinned against a single played card
// (TST-020/021); with 2–5 players the reference is the strongest of the cards laid down so far
// (`strongestPlayed`), so both the helper and `decideCard` over 2–5 plays are asserted here.
// ---------------------------------------------------------------------------
describe("TST-068 — the bot's card choice generalises to the strongest card played (REQ-006 AC1/AC2)", () => {
  const play = (player: PlayerId, card: Card): TrickPlay => ({ player, card });

  it("TST-068 strongestPlayed returns the strongest of 2–5 played cards (rank, then suit)", () => {
    // 2 plays: the higher rank wins
    expect(
      strongestPlayed([play(Player1, card(9, "H")), play(Player2, card(12, "D"))]),
    ).toEqual(card(12, "D"));
    // 3 plays: a middling card between two lower ones is the strongest
    expect(
      strongestPlayed([play(Player1, card(7, "C")), play(Player2, card(12, "D")), play(Player1, card(10, "S"))]),
    ).toEqual(card(12, "D"));
    // 4 plays: the strongest need not be the last laid down
    expect(
      strongestPlayed([
        play(Player1, card(9, "H")),
        play(Player2, card(11, "S")),
        play(Player1, card(8, "C")),
        play(Player2, card(10, "D")),
      ]),
    ).toEqual(card(11, "S"));
    // 5 plays: equal rank -> the higher suit rank wins (♥ < ♦ < ♠ < ♣)
    expect(
      strongestPlayed([
        play(Player1, card(14, "H")),
        play(Player2, card(9, "C")),
        play(Player1, card(14, "D")),
        play(Player2, card(8, "S")),
        play(Player1, card(14, "C")),
      ]),
    ).toEqual(card(14, "C"));
  });

  it("TST-068 with ≥2 cards already played the bot beats the strongest, else plays its lowest", () => {
    const hand = [card(14, "S"), card(12, "H"), card(8, "D")]; // A♠, Q♥, 8♦
    const unseen = unseenFor(hand);

    // two cards played (9♥ then J♥): the strongest is J♥ -> the lowest card that beats it is Q♥
    const twoPlayed = [play(Player2, card(9, "H")), play(Player1, card(11, "H"))];
    expect(decideCard({ hand, unseen, playedCard: strongestPlayed(twoPlayed) })).toEqual(card(12, "H"));

    // three cards played, the strongest K♥ -> only A♠ beats it (Q♥ does not)
    const threePlayed = [
      play(Player2, card(9, "H")),
      play(Player2, card(13, "H")),
      play(Player1, card(10, "D")),
    ];
    expect(decideCard({ hand, unseen, playedCard: strongestPlayed(threePlayed) })).toEqual(card(14, "S"));

    // the strongest card played is A♣ -> nothing can beat it, so the bot plays its lowest (8♦)
    const strongPlayed = [play(Player2, card(14, "C")), play(Player1, card(12, "D"))];
    expect(decideCard({ hand, unseen, playedCard: strongestPlayed(strongPlayed) })).toEqual(card(8, "D"));
  });
});
