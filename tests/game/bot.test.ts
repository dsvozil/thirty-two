// Acceptance tests for TASK-004 / REQ-006 (the bot plays legally and quickly).
// Derived from REQ-006's Definitions + Given/When/Then acceptance criteria (AC1-AC6)
// and the TST-020..028 definitions in docs/sprints/sprint-02/test-strategy.md.
//
// The bot is a *stateless pure function* (DES-004 / DEC-013): it is handed
// `{ hand, unseen, playedCard? }` and returns a card of its hand. It never sees the
// opponent's hand — the `unseen` set is the whole public information (REQ-006 AC3).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  cardId,
  createDeck,
  createRng,
  decideCard,
  lowestCard,
  meanValue,
  playMatch,
  shuffle,
  type BotInput,
  type Card,
  type CardValue,
  type ChooseCard,
  type PlayerId,
  type Suit,
} from "../../src/game";

const card = (value: CardValue, suit: Suit): Card => ({ value, suit });

/** The public unseen set implied by a hand: the 32 cards minus that hand (REQ-006). */
function unseenFor(hand: readonly Card[]): Card[] {
  const owned = new Set(hand.map(cardId));
  return createDeck().filter((c) => !owned.has(cardId(c)));
}

/** The unseen set the bot would compute while holding `hand` in a live match. */
function toBotInput(hand: readonly Card[], ctx: { leaderCard: Card | null }): BotInput {
  const unseen = unseenFor(hand);
  // `hand` is passed straight through: `BotInput.hand` is readonly, so no defensive copy is needed (RVW-077).
  return ctx.leaderCard ? { hand, unseen, playedCard: ctx.leaderCard } : { hand, unseen };
}

describe("bot heuristic (REQ-006 / TASK-004)", () => {
  it("TST-020 playing second: returns the lowest card that beats the played card (REQ-006 AC1)", () => {
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // TST-020 worked example: hand [8♠, 6♥, 2♦] vs 5♥ → 6♥ (8♠ also beats, but 6♥ is lower)
    expect(decideCard({ hand, unseen, playedCard: card(5, "H") })).toEqual(card(6, "H"));
    // value beats suit: against 5♥ only 6♥ and 8♠ qualify; the lowest of them is 6♥
    expect(decideCard({ hand, unseen, playedCard: card(7, "H") })).toEqual(card(8, "S"));
  });

  it("TST-021 playing second: falls back to the lowest card when nothing beats it (REQ-006 AC1)", () => {
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // 8♣ is the strongest card of the deck: nothing in the hand can beat it
    expect(decideCard({ hand, unseen, playedCard: card(8, "C") })).toEqual(card(2, "D"));
    // 7♣ beats 6♥ and 2♦, but 8♠ beats it — so the lowest beating card is 8♠
    expect(decideCard({ hand, unseen, playedCard: card(7, "C") })).toEqual(card(8, "S"));
  });

  it("TST-022 leading: returns the lowest card whose value beats the unseen average (REQ-006 AC2)", () => {
    const hand = [card(8, "S"), card(2, "D"), card(6, "H")];
    const unseen = unseenFor(hand);
    // mean(unseen) = (144 - 16) / 29 = 128 / 29 ≈ 4.41 (REQ-006 definition "beats the average")
    expect(meanValue(unseen)).toBeGreaterThan(4.4);
    expect(meanValue(unseen)).toBeLessThan(4.5);
    // 2♦ (2) does not beat 4.41; 6♥ and 8♠ do — the lowest of them is 6♥
    expect(decideCard({ hand, unseen })).toEqual(card(6, "H"));
  });

  it("TST-022 boundary — a card whose value equals the unseen mean does not qualify (strict >, REQ-006 AC2 / RVW-073)", () => {
    // A crafted, *non-dealable* hand: no real deal (sizes 1/2/3, distinct cards) yields it,
    // but `decideCard` accepts any hand. Four 1s (sum 4) plus a 5 (sum 5) remove 9 from the
    // deck's total 144, so the 27 unseen cards sum 135 → mean exactly 5 (an integer).
    // REQ-006 says a card beats the average only if its value is *strictly* greater: a
    // value-5 card equals the mean and must NOT qualify, so the bot falls back to its
    // lowest card (1♥). A `>`→`>=` mutation would wrongly return the 5♥ here.
    const hand = [card(1, "H"), card(1, "D"), card(1, "S"), card(1, "C"), card(5, "H")];
    const unseen = unseenFor(hand);
    expect(unseen).toHaveLength(27);
    expect(meanValue(unseen)).toBe(5);
    expect(decideCard({ hand, unseen })).toEqual(card(1, "H"));

    // One card fewer: [1,1,1,5] → unseen sum 136 / 28 ≈ 4.857, so the 5 now *strictly*
    // beats the mean and is chosen — the boundary is pinned from both sides.
    const justAbove = [card(1, "H"), card(1, "D"), card(1, "S"), card(5, "H")];
    const unseenAbove = unseenFor(justAbove);
    expect(meanValue(unseenAbove)).toBeGreaterThan(4.8);
    expect(meanValue(unseenAbove)).toBeLessThan(5);
    expect(decideCard({ hand: justAbove, unseen: unseenAbove })).toEqual(card(5, "H"));
  });

  it("TST-023 leading: falls back to the lowest card when nothing beats the average (REQ-006 AC2)", () => {
    const hand = [card(4, "S"), card(3, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // mean(unseen) = (144 - 9) / 29 = 135 / 29 ≈ 4.66; every card in hand is ≤ 4
    expect(meanValue(unseen)).toBeGreaterThan(4.6);
    expect(decideCard({ hand, unseen })).toEqual(card(2, "D"));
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
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);

    // (a) Type-level contract (the compile-time half of AC3): `BotInput` has no
    // opponent-hand slot. `@ts-expect-error` fails `npm run typecheck` if such a slot
    // is ever added — the type, not the comment, keeps the bot honest. (esbuild strips
    // these types at test time, so this half is enforced by `tsc`, not by the runner.)
    const wellFormed: BotInput = { hand, unseen, playedCard: card(5, "H") };
    void wellFormed;
    // @ts-expect-error — `opponentHand` is not part of BotInput: there is no slot for it
    const noOpponentSlot: BotInput = { hand, unseen, opponentHand: [card(7, "H")] };
    void noOpponentSlot;

    // (b) Runtime contract: even if a hidden opponent hand is smuggled into the argument,
    // the decision does not read it. Two views of the *same* public information, each
    // carrying a *different* `opponentHand` through a cast; if `decideCard` read that
    // property, the two outputs would differ. What this runtime check proves: the result
    // is invariant to a hidden opponent hand. (It does not, by itself, prove no slot
    // exists — (a) does that.)
    const viewedAsA = { hand, unseen, playedCard: card(5, "H"), opponentHand: [card(7, "H")] };
    const viewedAsB = {
      hand,
      unseen,
      playedCard: card(5, "H"),
      opponentHand: [card(1, "C"), card(1, "D"), card(4, "S")],
    };
    const fromA = decideCard(viewedAsA as unknown as BotInput);
    const fromB = decideCard(viewedAsB as unknown as BotInput);
    expect(fromA).toEqual(fromB);

    // determinism: identical public inputs, identical output
    expect(decideCard({ hand, unseen, playedCard: card(5, "H") })).toEqual(fromA);
    // pure: the inputs are never mutated
    expect(hand).toEqual([card(8, "S"), card(6, "H"), card(2, "D")]);
    expect(unseen).toHaveLength(29);
  });

  it("TST-026 an empty hand raises the engine's RuleError (REQ-006 AC5)", () => {
    expect(() => decideCard({ hand: [], unseen: createDeck() })).toThrow(RuleError);
    expect(() =>
      decideCard({ hand: [], unseen: createDeck(), playedCard: card(5, "H") }),
    ).toThrow(RuleError);
  });

  it("leading with an empty unseen set raises RuleError; meanValue([]) raises too (REQ-006 AC5 / RVW-071)", () => {
    // An empty set has no defined mean: a silent `0` would mask the boundary (RVW-071).
    expect(() => meanValue([])).toThrow(RuleError);
    // `decideCard` guards the same invariant explicitly when leading (REQ-006 AC5) ...
    expect(() => decideCard({ hand: [card(3, "H")], unseen: [] })).toThrow(RuleError);
    // ... but only when leading: playing second needs no average, so an empty unseen set
    // is harmless there and the bot just plays its lowest legal card.
    expect(decideCard({ hand: [card(3, "H")], unseen: [], playedCard: card(5, "H") })).toEqual(
      card(3, "H"),
    );
  });

  it("TST-027 10 000 decisions complete in under one second (REQ-006 AC6)", () => {
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) {
      // exercise both roles across the loop
      if (i % 2 === 0) decideCard({ hand, unseen });
      else decideCard({ hand, unseen, playedCard: card(5, "H") });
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
      const { result, rounds, state } = playMatch(createRng(seed), policy);
      // a valid MatchResult is produced at the end of the whole match
      const aliases: PlayerId[] = [Player1, Player2];
      expect([...aliases, "draw"]).toContain(result.result);
      expect(Object.keys(result.roundsWon).sort()).toEqual([...aliases].sort());
      expect(result.tricksWon[Player1] + result.tricksWon[Player2]).toBe(6);
      expect(rounds).toHaveLength(ROUNDS);
      expect(state.history).toHaveLength(ROUNDS);
    }

    // every bot decision is legal: it plays a card it actually holds (REQ-006 AC3a)
    let botLed = 0;
    let botFollowed = 0;
    for (const decision of recorded) {
      expect(decision.hand.map(cardId)).toContain(cardId(decision.chosen));
      // the recorded decision is exactly what decideCard yields on the same inputs
      expect(decideCard(decision.input)).toEqual(decision.chosen);
      if (decision.input.playedCard === undefined) botLed++;
      else botFollowed++;
    }
    // over the five matches the bot must have exercised both roles
    expect(botLed).toBeGreaterThan(0);
    expect(botFollowed).toBeGreaterThan(0);
  });
});
