// Unit tests for the TASK-062 hand helpers (REQ-002 / REQ-007 AC6): the value order, the
// "beats the trick" predicate and the current-trick-best selector. These are the pure engine
// rules the play page lays out — the splitter and sorted hand re-implement nothing.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  beatsCurrentTrick,
  cardId,
  createDeck,
  currentTrickBest,
  sortByValueDescending,
  type Card,
  type MatchSession,
  type PlayerId,
  type TrickPlay,
} from "../../src/game";

/** Build a card literal (rank 7..14, suit H/D/S/C). */
const card = (rank: Card["rank"], suit: Card["suit"]): Card => ({ rank, suit });

const ids = (hand: readonly Card[]): string[] => hand.map(cardId);

describe("sortByValueDescending (REQ-007 AC6)", () => {
  it("orders a hand by rank strength then suit, highest first", () => {
    const hand = [card(7, "D"), card(14, "C"), card(10, "S"), card(13, "H")];
    expect(ids(sortByValueDescending(hand))).toEqual(["AC", "10S", "KH", "7D"]);
  });

  it("breaks equal ranks by suit rank (D < H < C < S)", () => {
    const hand = [card(10, "H"), card(10, "C"), card(10, "D"), card(10, "S")];
    expect(ids(sortByValueDescending(hand))).toEqual(["10S", "10C", "10H", "10D"]);
  });

  it("does not mutate its input (pure)", () => {
    const hand = [card(7, "D"), card(14, "C")];
    const before = ids(hand);
    sortByValueDescending(hand);
    expect(ids(hand)).toEqual(before);
  });
});

describe("beatsCurrentTrick (REQ-002)", () => {
  it("is true for a strictly higher rank, false for a lower one", () => {
    expect(beatsCurrentTrick(card(14, "H"), card(13, "C"))).toBe(true);
    expect(beatsCurrentTrick(card(13, "H"), card(14, "C"))).toBe(false);
  });

  it("breaks equal ranks by suit rank", () => {
    expect(beatsCurrentTrick(card(10, "S"), card(10, "C"))).toBe(true);
    expect(beatsCurrentTrick(card(10, "C"), card(10, "S"))).toBe(false);
  });

  it("never reports a card as beating itself (total predicate, no throw)", () => {
    expect(beatsCurrentTrick(card(10, "H"), card(10, "H"))).toBe(false);
  });
});

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** A minimal two-seat session holding one open trick (no winner yet). */
function sessionWithTrick(plays: readonly TrickPlay[], winner?: PlayerId): MatchSession {
  const list = [...plays];
  const trick = winner === undefined ? { leader: Player2, plays: list } : { leader: Player2, plays: list, winner };
  return {
    players: [Player1, Player2],
    human: Player1,
    round: 2,
    roundFirstLeader: Player2,
    hands: { [Player1]: [card(7, "D")], [Player2]: [card(8, "H")] },
    trick,
    actor: Player1,
    phase: "playerTurn",
    history: [],
    result: null,
    roundTricks: [],
    bids: [],
    roundScores: {},
    rounds: 3,
    difficulty: "expected",
    deck: deckWithout([card(7, "D"), card(8, "H")]),
  };
}

describe("currentTrickBest (REQ-007 AC6)", () => {
  it("returns the strongest card of the open trick (rank, then suit)", () => {
    const session = sessionWithTrick([
      { player: Player2, card: card(9, "H") },
      { player: Player3, card: card(11, "D") },
      { player: Player4, card: card(14, "C") },
    ]);
    expect(cardId(currentTrickBest(session)!)).toBe("AC");
  });

  it("is null when the human is leading (no open trick)", () => {
    const session = { ...sessionWithTrick([], "P2"), trick: null };
    expect(currentTrickBest(session)).toBeNull();
  });

  it("is null once the trick is resolved", () => {
    const session = sessionWithTrick([{ player: Player2, card: card(9, "H") }], Player2);
    expect(currentTrickBest(session)).toBeNull();
  });
});
