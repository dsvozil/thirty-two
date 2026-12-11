// TST-017 — a full match runs end-to-end through the engine (level: integration),
// generalised to N seats in TASK-025 / DEC-028.
// Source: docs/sprints/sprint-01/test-strategy.md (TST-017). Validates REQ-001,
// REQ-002 and REQ-005 by composing the *real* helpers — deal → trick → leader hand-off →
// score — instead of inspecting them in isolation. The follower's card is chosen from a
// scripted policy after seeing the leader's card (REQ-002 AC4); the random side (shuffle,
// first leader) is driven by a seeded RNG (DEC-002).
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
  nextSeat,
  playMatch,
  resolveTrick,
  roundFirstLeader,
  scoreMatch,
  seats,
  shuffle,
  type PlayerId,
  type Round,
} from "../../src/game";

const TWO = seats(2);

/** The distinct card ids played by a seat across the whole match. */
function playedIds(rounds: readonly Round[], player: PlayerId): string[] {
  const ids: string[] = [];
  for (const round of rounds) {
    for (const trick of round.tricks) {
      const play = trick.plays.find((candidate) => candidate.player === player);
      if (play !== undefined) ids.push(cardId(play.card));
    }
  }
  return ids;
}

describe("full match integration (TST-017 / REQ-001, REQ-002, REQ-005)", () => {
  it("TST-017 plays a whole 3-round match through the real engine (deal → trick → leader → score)", () => {
    const seed = 2026;
    const { result, rounds, state } = playMatch(createRng(seed), TWO, undefined, 3);

    // ---- REQ-001 AC1/AC2: three rounds, round r has r tricks, each seat plays r cards
    expect(rounds).toHaveLength(ROUNDS);
    expect(state.history).toHaveLength(ROUNDS);
    for (const round of rounds) {
      expect([1, 2, 3]).toContain(round.number);
      expect(round.tricks).toHaveLength(round.number);
      for (const trick of round.tricks) {
        expect(trick.plays, "each seat plays once per trick").toHaveLength(TWO.length);
      }
    }
    // 1 + 2 + 3 = 6 tricks; each seat plays one card per trick
    const allTricks = rounds.flatMap((r) => r.tricks);
    expect(allTricks).toHaveLength(6);
    expect(playedIds(rounds, Player1)).toHaveLength(6);
    expect(playedIds(rounds, Player2)).toHaveLength(6);

    // TASK-044: every round is dealt from a freshly shuffled full deck, so a card MAY recur
    // across rounds — the invariant is PER-ROUND distinctness (r·seats distinct cards).
    const perRound = (round: Round): string[] =>
      round.tricks.flatMap((t) => t.plays.map((p) => cardId(p.card)));
    for (const round of rounds) {
      const ids = perRound(round);
      expect(ids).toHaveLength(round.number * TWO.length);
      expect(new Set(ids).size, `round ${round.number} deal is distinct`).toBe(round.number * TWO.length);
    }

    // each dealt hand matched its round size; the last round's deck is a fresh deck minus its deal
    for (const round of rounds) {
      const deal = dealRound(createDeck(), round.number, TWO);
      expect(deal[Player1]).toHaveLength(round.number);
      expect(deal[Player2]).toHaveLength(round.number);
    }
    const lastRound = rounds[rounds.length - 1]!;
    expect(state.deck).toHaveLength(DECK_SIZE - TWO.length * lastRound.number);

    // ---- REQ-002: every trick is resolved to exactly one winner, by the strongest card
    for (const trick of allTricks) {
      expect(trick.winner, "every trick must be resolved").toBeDefined();
      // re-derive the winner independently of the engine's stored value
      expect(resolveTrick(trick.plays)).toBe(trick.winner);
      // the trick is won by one of the table's seats
      expect(TWO).toContain(trick.winner);
    }

    // ---- REQ-005 AC2: the first leader rotates around the table each round
    const firstLeaderOfRound1 = rounds[0]!.tricks[0]!.leader;
    expect(TWO).toContain(firstLeaderOfRound1);
    for (const round of rounds) {
      expect(round.tricks[0]!.leader).toBe(roundFirstLeader(round.number, firstLeaderOfRound1, TWO));
    }
    // for a two-player table this is the old "alternates" rule
    expect(rounds[1]!.tricks[0]!.leader).toBe(nextSeat(firstLeaderOfRound1, TWO));
    expect(rounds[2]!.tricks[0]!.leader).toBe(firstLeaderOfRound1);

    // ---- REQ-005 AC3: the winner of a trick leads the next one
    for (const round of rounds) {
      for (let i = 1; i < round.tricks.length; i++) {
        expect(round.tricks[i]!.leader).toBe(round.tricks[i - 1]!.winner);
      }
    }

    // ---- the match is scored by points (REQ-011). `playMatch` is the low-level composition
    // and does not bid, so its rounds carry no bids and score zero points; `scoreMatch` ranks
    // every seat at 0 (RVW-503) and therefore decides on the trick tie-break — the
    // deal→trick→leader→score path this test exercises (the RVW-500 documented contract).
    for (const round of rounds) {
      expect(round.bids).toEqual([]);
      expect(round.scores).toEqual({});
    }
    expect(scoreMatch(rounds)).toEqual(result);
    const totalTricks = TWO.reduce((sum, player) => sum + (result.tricksWon[player] ?? 0), 0);
    expect(totalTricks).toBe(6);

    // RVW-500/623: the honest contract — no bids means no prediction points, so the result is
    // decided purely by the tricks taken (never a fabricated points total). Seed 2026 under the
    // lowest-card policy: Player2 takes 5 of the 6 tricks and wins on the trick tie-break.
    expect(result.points).toEqual({});
    expect(result.tricksWon).toEqual({ [Player1]: 1, [Player2]: 5 });
    expect(result.result).toBe(Player2);

    // MatchResult shape: tallies per seat + a valid outcome, consistent with the rule
    for (const player of Object.keys(result.tricksWon)) {
      expect(TWO).toContain(player);
    }
    expect([...TWO, "draw"]).toContain(result.result);
  });

  it("TST-017b the same seed replays the identical match (DEC-002 determinism)", () => {
    const a = playMatch(createRng(7), TWO, undefined, 3);
    const b = playMatch(createRng(7), TWO, undefined, 3);
    expect(a.rounds.map((r) => r.tricks.map((t) => t.winner))).toEqual(
      b.rounds.map((r) => r.tricks.map((t) => t.winner)),
    );
    expect(a.result).toEqual(b.result);
  });
});
