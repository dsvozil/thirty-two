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
  return ctx.leaderCard
    ? { hand: [...hand], unseen, playedCard: ctx.leaderCard }
    : { hand: [...hand], unseen };
}

describe("bot heuristic (REQ-006 / TASK-004)", () => {
  it("TST-020 playing second: returns the lowest card that beats the played card (REQ-006 AC1)", () => {
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // TST-020 worked example: hand [8♠, 6♥, 2♦] vs 5♥ → 6♥ (8♠ also beats, but 6♥ is lower)
    expect(decideCard({ hand: [...hand], unseen, playedCard: card(5, "H") })).toEqual(card(6, "H"));
    // value beats suit: against 5♥ only 6♥ and 8♠ qualify; the lowest of them is 6♥
    expect(decideCard({ hand: [...hand], unseen, playedCard: card(7, "H") })).toEqual(card(8, "S"));
  });

  it("TST-021 playing second: falls back to the lowest card when nothing beats it (REQ-006 AC1)", () => {
    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // 8♣ is the strongest card of the deck: nothing in the hand can beat it
    expect(decideCard({ hand: [...hand], unseen, playedCard: card(8, "C") })).toEqual(card(2, "D"));
    // 7♣ beats 6♥ and 2♦, but 8♠ beats it — so the lowest beating card is 8♠
    expect(decideCard({ hand: [...hand], unseen, playedCard: card(7, "C") })).toEqual(card(8, "S"));
  });

  it("TST-022 leading: returns the lowest card whose value beats the unseen average (REQ-006 AC2)", () => {
    const hand = [card(8, "S"), card(2, "D"), card(6, "H")];
    const unseen = unseenFor(hand);
    // mean(unseen) = (144 - 16) / 29 = 128 / 29 ≈ 4.41 (REQ-006 definition "beats the average")
    expect(meanValue(unseen)).toBeGreaterThan(4.4);
    expect(meanValue(unseen)).toBeLessThan(4.5);
    // 2♦ (2) does not beat 4.41; 6♥ and 8♠ do — the lowest of them is 6♥
    expect(decideCard({ hand: [...hand], unseen })).toEqual(card(6, "H"));
  });

  it("TST-023 leading: falls back to the lowest card when nothing beats the average (REQ-006 AC2)", () => {
    const hand = [card(4, "S"), card(3, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // mean(unseen) = (144 - 9) / 29 = 135 / 29 ≈ 4.66; every card in hand is ≤ 4
    expect(meanValue(unseen)).toBeGreaterThan(4.6);
    expect(decideCard({ hand: [...hand], unseen })).toEqual(card(2, "D"));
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
      const lead = decideCard({ hand: [...hand], unseen });
      expect(hand.map(cardId)).toContain(cardId(lead));
      // playing second, against a card the bot does not hold
      const played = unseen[0]!;
      const follow = decideCard({ hand: [...hand], unseen, playedCard: played });
      expect(hand.map(cardId)).toContain(cardId(follow));
    }
  });

  it("TST-025 the choice is a pure function of hand + unseen (+ playedCard); the opponent's hand is never an input (REQ-006 AC3)", () => {
    // structural: a single argument — there is no slot for the opponent's hand
    expect(decideCard.length).toBe(1);

    const hand = [card(8, "S"), card(6, "H"), card(2, "D")];
    const unseen = unseenFor(hand);
    // two different ways the unseen set could split between the opponent's hand and the deck
    const opponentHandA = [card(7, "H")];
    const opponentHandB = [card(1, "C"), card(1, "D")];
    for (const opponentHand of [opponentHandA, opponentHandB]) {
      // both are plausible opponent hands drawn from the same public unseen set
      for (const held of opponentHand) expect(unseen.map(cardId)).toContain(cardId(held));
    }
    // the bot only ever receives the unseen set, so both situations give the same decision
    const fromA = decideCard({ hand, unseen, playedCard: card(5, "H") });
    const fromB = decideCard({ hand, unseen, playedCard: card(5, "H") });
    expect(fromA).toEqual(fromB);
    // determinism: identical inputs, identical output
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
