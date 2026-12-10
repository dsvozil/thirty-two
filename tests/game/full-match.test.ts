// TST-017 — a full match runs end-to-end through the engine (level: integration).
// Source: docs/sprints/sprint-01/test-strategy.md (TST-017). Validates REQ-001,
// REQ-002, REQ-003 and REQ-005 by composing the *real* helpers — deal → trick →
// leader hand-off → score — instead of inspecting them in isolation. The opponent's
// card is chosen from a scripted policy after seeing the leader's card (REQ-002 AC3);
// the random side (shuffle, first leader) is driven by a seeded RNG (DEC-002).
import { describe, expect, it } from "vitest";
import {
  DECK_SIZE,
  Player1,
  Player2,
  ROUNDS,
  cardId,
  createDeck,
  createRng,
  dealRound,
  otherPlayer,
  playMatch,
  resolveTrick,
  roundFirstLeader,
  scoreMatch,
  scoreRound,
  shuffle,
  type PlayerId,
  type Round,
} from "../../src/game";

/** The distinct card ids played by a side across the whole match. */
function playedIds(rounds: readonly Round[], player: PlayerId): string[] {
  const ids: string[] = [];
  for (const round of rounds) {
    for (const trick of round.tricks) {
      ids.push(cardId(trick.leader === player ? trick.leaderCard : trick.followerCard!));
    }
  }
  return ids;
}

describe("full match integration (TST-017 / REQ-001, REQ-002, REQ-003, REQ-005)", () => {
  it("TST-017 plays a whole 3-round match through the real engine (deal → trick → leader → score)", () => {
    const seed = 2026;
    const { result, rounds, state } = playMatch(createRng(seed));

    // ---- REQ-001 AC1/AC2: three rounds, round r has r tricks, each side plays r cards
    expect(rounds).toHaveLength(ROUNDS);
    expect(state.history).toHaveLength(ROUNDS);
    for (const round of rounds) {
      expect([1, 2, 3]).toContain(round.number);
      expect(round.tricks).toHaveLength(round.number);
    }
    // 1 + 2 + 3 = 6 tricks; each side plays one card per trick
    const allTricks = rounds.flatMap((r) => r.tricks);
    expect(allTricks).toHaveLength(6);
    expect(playedIds(rounds, Player1)).toHaveLength(6);
    expect(playedIds(rounds, Player2)).toHaveLength(6);

    // every card played across the match is distinct (12 of the 32)
    const played = allTricks.flatMap((t) => [t.leaderCard, t.followerCard!]);
    expect(played).toHaveLength(12);
    expect(new Set(played.map(cardId)).size).toBe(12);
    expect(new Set(playedIds(rounds, Player1)).size).toBe(6);
    expect(new Set(playedIds(rounds, Player2)).size).toBe(6);

    // each dealt hand matched its round size, and the deck shrank round after round
    let remaining = shuffle(createDeck(), createRng(seed));
    for (const round of rounds) {
      const deal = dealRound(remaining, round.number);
      expect(deal.Player1).toHaveLength(round.number);
      expect(deal.Player2).toHaveLength(round.number);
      remaining = deal.remaining;
    }
    expect(state.deck).toHaveLength(
      rounds.reduce((left, round) => left - 2 * round.number, DECK_SIZE),
    );

    // ---- REQ-002: every trick is resolved to exactly one winner, by the stronger card
    for (const trick of allTricks) {
      expect(trick.followerCard, "every trick must have a follower card").toBeDefined();
      expect(trick.winner, "every trick must be resolved").toBeDefined();
      // re-derive the winner independently of the engine's stored value
      expect(resolveTrick(trick.leader, trick.leaderCard, trick.followerCard!)).toBe(trick.winner);
      // the trick is won by one of the two sides of the duel
      expect([trick.leader, otherPlayer(trick.leader)]).toContain(trick.winner);
    }

    // ---- REQ-005 AC2: the first leader alternates between the rounds
    const firstLeaderOfRound1 = rounds[0]!.tricks[0]!.leader;
    expect([Player1, Player2]).toContain(firstLeaderOfRound1);
    expect(rounds[1]!.tricks[0]!.leader).toBe(otherPlayer(firstLeaderOfRound1));
    expect(rounds[2]!.tricks[0]!.leader).toBe(firstLeaderOfRound1);
    for (const round of rounds) {
      expect(round.tricks[0]!.leader).toBe(roundFirstLeader(round.number, firstLeaderOfRound1));
    }

    // ---- REQ-005 AC3: the winner of a trick leads the next one
    for (const round of rounds) {
      for (let i = 1; i < round.tricks.length; i++) {
        expect(round.tricks[i]!.leader).toBe(round.tricks[i - 1]!.winner);
      }
    }

    // ---- REQ-003: round and match scoring agree with re-derivation
    for (const round of rounds) {
      expect(round.winner).toBe(scoreRound(round.tricks));
    }
    expect(scoreMatch(rounds)).toEqual(result);
    expect(result.tricksWon.Player1 + result.tricksWon.Player2).toBe(6);

    // MatchResult shape: tallies for both aliases + a valid outcome, consistent with the rule
    expect(Object.keys(result.roundsWon).sort()).toEqual([Player1, Player2].sort());
    if (result.roundsWon.Player1 !== result.roundsWon.Player2) {
      const expected = result.roundsWon.Player1 > result.roundsWon.Player2 ? Player1 : Player2;
      expect(result.result).toBe(expected);
    } else if (result.tricksWon.Player1 !== result.tricksWon.Player2) {
      const expected = result.tricksWon.Player1 > result.tricksWon.Player2 ? Player1 : Player2;
      expect(result.result).toBe(expected);
    } else {
      expect(result.result).toBe("draw");
    }
  });

  it("TST-017b the same seed replays the identical match (DEC-002 determinism)", () => {
    const a = playMatch(createRng(7));
    const b = playMatch(createRng(7));
    expect(a.rounds.map((r) => r.winner)).toEqual(b.rounds.map((r) => r.winner));
    expect(a.result).toEqual(b.result);
  });
});
