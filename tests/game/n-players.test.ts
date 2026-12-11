// Acceptance tests (atdd) for TASK-025 — the engine generalised IN PLACE to 2–5 players
// (DEC-028 / DES-014). Derived from REQ-001 (deal a match, 2–5 players), REQ-002 (resolve a
// trick over 2–5 played cards), REQ-005 (turn order: random first leader, a rotating round
// leader, the trick winner leads next) and REQ-012 (a match of 2 to 5 players), and the
// TST-062 / TST-064 / TST-070 definitions in docs/sprints/sprint-05/test-strategy.md.
//
// These are written BEFORE the engine holds N players (Step 3.1): they fail while `dealRound`
// deals two hands, `firstLeader`/`roundFirstLeader` assume a two-player duel and `startMatch`
// takes a human alias, and pass once the per-seat deal map, the rotating turn order and the
// N-seat session land.
import { describe, expect, it } from "vitest";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  Player1,
  Player2,
  Player3,
  Player4,
  Player5,
  ROUNDS,
  actingSide,
  botStep,
  cardId,
  createDeck,
  createRng,
  dealRound,
  firstLeader,
  isBidding,
  legalBids,
  lowestCardOf,
  nextLeader,
  placeBid,
  playerPlay,
  roundFirstLeader,
  seats,
  shuffle,
  startMatch,
  type Card,
  type MatchSession,
  type MatchState,
  type PlayerId,
  type Trick,
} from "../../src/game";

const freshState = (): MatchState => ({ deck: [], round: 1, history: [] });

// The requirement's bounds, as literals, so a vacuous loop cannot hide a missing export
// (the exported MIN_PLAYERS/MAX_PLAYERS are asserted separately below).
const N_MIN = 2;
const N_MAX = 5;
const N_RANGE = [2, 3, 4, 5] as const;

/** The card ids and per-seat hands of a whole match's deal (rounds 1..3). */
function dealWholeMatch(seed: number, playerCount: number) {
  const players = seats(playerCount);
  let deck = shuffle(createDeck(), createRng(seed));
  const ids: string[] = [];
  const hands: Record<PlayerId, Card[]> = {};
  for (const player of players) hands[player] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    const deal = dealRound(deck, round, players);
    for (const player of players) {
      const hand = deal[player]!;
      expect(hand).toHaveLength(round);
      hands[player]!.push(...hand);
      ids.push(...hand.map(cardId));
    }
    deck = deck.slice(round * players.length);
  }
  return { ids, hands, players };
}

describe("TST-062 — a match deals r cards per seat for 2–5 players, distinct (REQ-001 AC1–4)", () => {
  it("TST-062 seats(n) is the n-player table Player1..PlayerN; a bad count is rejected", () => {
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBe(5);
    for (const n of N_RANGE) {
      const players = seats(n);
      expect(players).toHaveLength(n);
      expect(players[0]).toBe(Player1);
      expect(players[1]).toBe(Player2);
      expect(new Set(players).size).toBe(n);
    }
    expect(() => seats(1)).toThrow();
    expect(() => seats(6)).toThrow();
    expect(() => seats(2.5)).toThrow();
  });

  it("TST-062 each of the N seats holds exactly r cards in round r", () => {
    for (const n of N_RANGE) {
      const players = seats(n);
      const deck = shuffle(createDeck(), createRng(100 + n));
      for (let r = 1; r <= 3; r++) {
        const deal = dealRound(deck, r, players);
        for (const player of players) {
          expect(deal[player], `n=${n} round=${r} seat ${player}`).toHaveLength(r);
        }
      }
    }
  });

  it("TST-062 a full 3-round match deals 6N distinct cards, and 6N ≤ 32 (REQ-001 AC1/AC2)", () => {
    for (const n of N_RANGE) {
      const { ids, hands } = dealWholeMatch(7, n);
      expect(ids).toHaveLength(6 * n);
      expect(new Set(ids).size).toBe(6 * n); // every dealt card is distinct
      expect(6 * n).toBeLessThanOrEqual(32);
      for (const player of Object.keys(hands)) {
        expect(new Set(hands[player]!.map(cardId)).size).toBe(6); // 1+2+3 per seat
      }
    }
  });

  it("TST-062 over 1 000 simulated matches (N = 2..5) every hand size is r and no card id repeats (REQ-001 AC4)", () => {
    const rng = createRng(987654321);
    for (let match = 0; match < 1000; match++) {
      const n = N_MIN + (match % (N_MAX - N_MIN + 1));
      const players = seats(n);
      let deck = shuffle(createDeck(), rng);
      const ids: string[] = [];
      for (let r = 1; r <= ROUNDS; r++) {
        const deal = dealRound(deck, r, players);
        for (const player of players) {
          expect(deal[player]!).toHaveLength(r);
          ids.push(...deal[player]!.map(cardId));
        }
        deck = deck.slice(r * players.length);
      }
      expect(ids).toHaveLength(6 * n);
      expect(new Set(ids).size).toBe(6 * n);
    }
  });
});

describe("TST-064 — turn order rotates around N players (REQ-005)", () => {
  it("TST-064 the match's first leader is random among the N seats (REQ-005 AC1)", () => {
    const players = seats(5);
    const seen = new Set<PlayerId>();
    for (let seed = 0; seed < 128; seed++) {
      const leader = firstLeader(freshState(), createRng(seed), players);
      expect(players).toContain(leader);
      // deterministic for a fixed seed
      expect(firstLeader(freshState(), createRng(seed), players)).toBe(leader);
      seen.add(leader);
    }
    // randomness is real: across seeds more than one seat leads
    expect(seen.size).toBeGreaterThan(1);
  });

  it("TST-064 the round's first leader ROTATES around the table (REQ-005 AC2)", () => {
    for (const n of N_RANGE) {
      const players = seats(n);
      for (let start = 0; start < n; start++) {
        const matchFirstLeader = players[start]!;
        for (let round = 1; round <= 2 * n + 1; round++) {
          const expected = players[(start + (round - 1)) % n]!;
          expect(
            roundFirstLeader(round, matchFirstLeader, players),
            `n=${n} start=${matchFirstLeader} round=${round}`,
          ).toBe(expected);
        }
      }
    }
  });

  it("TST-064 the winner of a trick leads the next trick (REQ-005 AC3)", () => {
    const trick: Trick = {
      leader: Player3,
      plays: [
        { player: Player3, card: { rank: 8, suit: "C" } },
        { player: Player4, card: { rank: 14, suit: "H" } },
        { player: Player5, card: { rank: 10, suit: "D" } },
      ],
      winner: Player4,
    };
    expect(nextLeader(trick)).toBe(Player4);
    const unresolved: Trick = { leader: Player1, plays: [{ player: Player1, card: { rank: 9, suit: "S" } }] };
    expect(() => nextLeader(unresolved)).toThrow();
  });
});

describe("TST-070 — a full 5-player match runs end to end (REQ-012)", () => {
  /** Drive a match to its end: the human bids/plays its lowest card, every bot uses the engine. */
  function driveFull(playerCount: number, seed: number): MatchSession {
    let session = startMatch(createRng(seed), playerCount, Player1);
    for (let guard = 0; guard < 2000 && session.phase !== "matchOver"; guard++) {
      const actor = actingSide(session);
      if (actor === null) break;
      const isHuman = actor === session.human;
      if (isBidding(session)) {
        session = isHuman ? placeBid(session, legalBids(session)[0]!) : botStep(session);
      } else {
        session = isHuman
          ? playerPlay(session, lowestCardOf(session.hands[session.human]!))
          : botStep(session);
      }
    }
    return session;
  }

  it("TST-070 a 5-player 3-round match finishes with a valid result and 6 distinct cards per seat", () => {
    const session = driveFull(5, 2026);
    expect(session.phase).toBe("matchOver");
    expect(session.history).toHaveLength(ROUNDS);
    expect(session.players).toHaveLength(5);
    expect(session.result).not.toBeNull();

    // every seat played exactly 6 distinct cards (rounds 1+2+3 = six tricks × five seats)
    const playedBySeat: Record<PlayerId, string[]> = {};
    for (const player of session.players) playedBySeat[player] = [];
    for (const round of session.history) {
      for (const trick of round.tricks) {
        expect(trick.winner, "every trick is resolved").toBeDefined();
        for (const play of trick.plays) playedBySeat[play.player]!.push(cardId(play.card));
      }
    }
    for (const player of session.players) {
      expect(playedBySeat[player], `seat ${player}`).toHaveLength(6);
      expect(new Set(playedBySeat[player]!).size).toBe(6);
    }

    // a valid MatchResult: the points decide the winner (REQ-011); a full tie is a draw
    const result = session.result!;
    expect(["draw", ...session.players]).toContain(result.result);
    const total = session.players.reduce((sum, p) => sum + (result.tricksWon[p] ?? 0), 0);
    expect(total).toBe(6); // 1 + 2 + 3 tricks
  });

  it("TST-070 the same seed replays the identical 5-player match (DEC-002 determinism)", () => {
    const a = driveFull(5, 42);
    const b = driveFull(5, 42);
    expect(a.result).toEqual(b.result);
    expect(a.history.map((r) => r.scores)).toEqual(b.history.map((r) => r.scores));
  });

  it("TST-070 every N from 2..5 runs a full match end to end", () => {
    for (const n of N_RANGE) {
      const session = driveFull(n, 11 + n);
      expect(session.phase, `n=${n}`).toBe("matchOver");
      expect(session.history).toHaveLength(ROUNDS);
    }
  });
});
