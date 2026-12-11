// Unit tests for the interactive session (TST-041..044) — DES-005 / DEC-017, generalised to
// 2–5 players in TASK-025 / DEC-028 and extended with the bidding phase + points (TASK-007 /
// DEC-029). Source: docs/sprints/sprint-03/test-strategy.md (TST-041..044). The session is a
// pure, framework-free state machine built on the engine; these tests drive it directly (no
// DOM). Sprint 5: a round now OPENS in `bidding` (REQ-010) and is scored by points (REQ-011).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  actingSide,
  biddingOrder,
  botStep,
  cardId,
  createDeck,
  createRng,
  isBidding,
  isLeading,
  lastResolvedTrick,
  legalBids,
  lowestCardOf,
  placeBid,
  playerPlay,
  resolveTrick,
  scoreMatch,
  startMatch,
  tricksWon,
  type Card,
  type MatchSession,
  type PlayerId,
} from "../../src/game";

/** A card certainly not held by `player` (used to exercise the not-in-hand boundary). */
function cardNotInHand(session: MatchSession, player = session.human): Card {
  const held = new Set((session.hands[player] ?? []).map(cardId));
  return createDeck().find((candidate) => !held.has(cardId(candidate)))!;
}

/** Act once for whichever seat is to act (bid or play). */
function step(session: MatchSession): MatchSession {
  const actor = actingSide(session);
  if (actor === null) return session;
  const isHuman = actor === session.human;
  if (isBidding(session)) {
    return isHuman ? placeBid(session, legalBids(session)[0]!) : botStep(session);
  }
  return isHuman
    ? playerPlay(session, lowestCardOf(session.hands[session.human]!))
    : botStep(session);
}

/** Drive a full match to its end with a deterministic human policy (bidding + play). */
function drive(seed: number, playerCount = 2): MatchSession {
  let session = startMatch(createRng(seed), playerCount, Player1, "expected", 3);
  for (let guard = 0; guard < 2000 && session.phase !== "matchOver"; guard++) {
    session = step(session);
  }
  return session;
}

/** Every card id each seat played across a finished match. */
function playedBySeat(session: MatchSession): Record<PlayerId, string[]> {
  const out: Record<PlayerId, string[]> = {};
  for (const player of session.players) out[player] = [];
  for (const round of session.history) {
    for (const trick of round.tricks) {
      for (const play of trick.plays) out[play.player]!.push(cardId(play.card));
    }
  }
  return out;
}

describe("TST-041 — startMatch deals round 1 and opens the bidding (DES-005)", () => {
  it("TST-041 deals r = 1 card to every seat, draws a leader, and opens the bidding", () => {
    const session = startMatch(createRng(11), 2, Player1, "expected", 3);
    expect(session.players).toEqual([Player1, Player2]);
    expect(session.round).toBe(1);
    expect(session.hands[session.human]).toHaveLength(1);
    expect(session.hands[Player2]).toHaveLength(1);
    expect(session.history).toEqual([]);
    expect(session.result).toBeNull();
    expect(session.trick).toBeNull();
    expect(session.bids).toEqual([]);

    // a first leader is drawn among the seats (REQ-005 AC1); the bidding opens with the seat
    // to the leader's LEFT (REQ-010 AC2) — the leader bids LAST
    expect(session.players).toContain(session.roundFirstLeader);
    expect(session.phase).toBe("bidding");
    expect(actingSide(session)).toBe(biddingOrder(session.roundFirstLeader, session.players)[0]);
    expect(session.difficulty).toBe("expected");
  });

  it("TST-041 builds N seats for 2–5 players (DEC-028)", () => {
    for (const playerCount of [2, 3, 4, 5]) {
      const session = startMatch(createRng(100 + playerCount), playerCount, Player1, "expected", 3);
      expect(session.players).toHaveLength(playerCount);
      for (const player of session.players) {
        expect(session.hands[player]).toHaveLength(1);
      }
    }
  });

  it("TST-041 is pure: the same seed yields an equal (but distinct) session and never mutates its input", () => {
    const a = startMatch(createRng(3), 2, Player1, "expected", 3);
    const b = startMatch(createRng(3), 2, Player1, "expected", 3);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);

    const session = startMatch(createRng(7), 3, Player1, "expected", 3);
    const snapshot = structuredClone(session);
    const next = step(session);
    expect(next).not.toBe(session);
    expect(session).toEqual(snapshot); // the source session was not mutated
  });
});

describe("TST-042 — the bidding completes, then a play resolves the trick (DES-005)", () => {
  it("TST-042 in a 3-player match the trick resolves after all three seats have played", () => {
    let session = startMatch(createRng(21), 3, Player1, "expected", 3);
    // first the bidding phase completes (one bid per seat)
    for (let guard = 0; guard < 10 && isBidding(session); guard++) session = step(session);
    expect(isBidding(session)).toBe(false);
    expect(session.bids).toHaveLength(3); // every seat bid

    // round 1 has one trick: three plays (one per seat), then the round rolls over
    for (let i = 0; i < 3; i++) session = step(session);

    const round = session.history[0]!;
    expect(round.tricks).toHaveLength(1);
    const trick = round.tricks[0]!;
    expect(trick.plays).toHaveLength(3);
    // the winner is what the engine's resolveTrick names (never re-derived by the session)
    expect(trick.winner).toBe(resolveTrick(trick.plays));
    // the round rolled over to round 2, at the ROUND BOUNDARY, bidding about to begin
    expect(session.round).toBe(2);
    expect(session.phase).toBe("roundOver");
    expect(session.bids).toEqual([]);
    expect(session.trick).toEqual(trick); // the resolved trick stays on the table
  });
});

describe("TST-043 — round and match roll-up (DES-005, REQ-005 AC2)", () => {
  it("TST-043 scores the round, deals the next with the rotating leader, then ends the match", () => {
    let session = startMatch(createRng(2026), 2, Player1, "expected", 3);
    const round1Leader = session.roundFirstLeader;

    for (let guard = 0; guard < 200 && session.history.length === 0; guard++) session = step(session);
    expect(session.history).toHaveLength(1);
    const round1 = session.history[0]!;
    // scores are per seat; the running points total matches (REQ-011)
    expect(Object.keys(round1.scores).sort()).toEqual([Player1, Player2].sort());
    expect(session.roundScores).toEqual(round1.scores);

    // the next round is dealt with the rotating first leader (REQ-005 AC2)
    expect(session.round).toBe(2);
    expect(session.roundFirstLeader).toBe(Player2 === round1Leader ? Player1 : Player2);
    expect(session.hands[session.human]).toHaveLength(2);
    expect(session.hands[Player2]).toHaveLength(2);

    for (let guard = 0; guard < 2000 && session.phase !== "matchOver"; guard++) session = step(session);
    expect(session.phase).toBe("matchOver");
    expect(session.history).toHaveLength(3);
    expect(session.result).toEqual(scoreMatch([...session.history]));
    const totalTricks = session.players.reduce((sum, p) => sum + (session.result!.tricksWon[p] ?? 0), 0);
    expect(totalTricks).toBe(6);
  });

  it("TST-043b a 4-player match runs end to end; each round deals distinct cards per seat (DEC-028 / TASK-044)", () => {
    const session = drive(77, 4);
    expect(session.phase).toBe("matchOver");
    expect(session.history).toHaveLength(ROUNDS);
    // TASK-044: a per-round reshuffle means a card may recur across rounds; the invariant is
    // per-ROUND distinctness — round r deals r distinct cards to each of the 4 seats.
    session.history.forEach((round, index) => {
      const ids = round.tricks.flatMap((trick) => trick.plays.map((play) => cardId(play.card)));
      expect(ids).toHaveLength(4 * (index + 1));
      expect(new Set(ids).size, `round ${index + 1}`).toBe(4 * (index + 1));
    });
  });
});

describe("TST-041d — the session's pure selectors (RVW-113)", () => {
  it("isLeading is true when a new trick is being led and false while a trick is open", () => {
    let session = startMatch(createRng(42), 2, Player1, "expected", 3);
    // start: no trick on the table -> the acting seat leads a new trick (here: still bidding)
    expect(session.trick).toBeNull();
    expect(isLeading(session)).toBe(true);

    // complete the bidding; the round's leader is about to open the first trick
    for (let guard = 0; guard < 10 && isBidding(session); guard++) session = step(session);
    expect(session.trick).toBeNull();

    // after the leader opens the trick it is open (winner undefined) -> not leading
    const opened = step(session);
    expect(opened.trick).not.toBeNull();
    expect(opened.trick!.winner).toBeUndefined();
    expect(isLeading(opened)).toBe(false);

    // once the trick is answered and resolved, the next trick is led again
    const resolved = step(opened);
    if (resolved.trick!.winner !== undefined) expect(isLeading(resolved)).toBe(true);
  });

  it("tricksWon reflects the live tally (history + the round in progress) and lastResolvedTrick names the visible trick", () => {
    let session = startMatch(createRng(2026), 2, Player1, "expected", 3);
    const start = tricksWon(session);
    expect(Object.keys(start).sort()).toEqual([Player1, Player2].sort());
    expect(start[Player1]).toBe(0);

    // drive until exactly one trick has resolved (bidding + the round's single trick)
    for (let guard = 0; guard < 50 && (tricksWon(session)[Player1]! + tricksWon(session)[Player2]!) < 1; guard++) {
      session = step(session);
    }
    const live = tricksWon(session);
    expect(live[Player1]! + live[Player2]!).toBe(1);
    expect(lastResolvedTrick(session)).toEqual(session.trick);

    const finished = drive(2026);
    const final = tricksWon(finished);
    expect(final[Player1]! + final[Player2]!).toBe(6);
    expect(final).toEqual(finished.result!.tricksWon);
  });
});

describe("TST-044 — session boundary: out-of-phase or card-not-in-hand throws (RVW-071)", () => {
  it("TST-044 throws a typed RuleError and leaves the session unchanged (fail-closed)", () => {
    let session = startMatch(createRng(5), 2, Player1, "expected", 3);
    // advance to the human's (non-bidding) turn
    for (let guard = 0; guard < 50 && (isBidding(session) || actingSide(session) !== session.human); guard++) {
      session = step(session);
    }
    expect(actingSide(session)).toBe(session.human);
    expect(isBidding(session)).toBe(false);
    const snapshot = structuredClone(session);

    // a bot cannot act out of turn
    expect(() => botStep(session)).toThrow(RuleError);
    // a card not in the human's hand is rejected
    expect(() => playerPlay(session, cardNotInHand(session))).toThrow(RuleError);
    expect(session).toEqual(snapshot);
  });

  it("TST-044 rejects a not-in-hand card even when it is the human's turn", () => {
    let session = startMatch(createRng(5), 2, Player1, "expected", 3);
    for (let guard = 0; guard < 50 && (isBidding(session) || actingSide(session) !== session.human); guard++) {
      session = step(session);
    }
    expect(actingSide(session)).toBe(session.human);

    expect(() => playerPlay(session, cardNotInHand(session))).toThrow(RuleError);
  });

  it("TST-044 an illegal bid (out of range) is rejected fail-closed (REQ-010 AC3)", () => {
    const session = startMatch(createRng(5), 2, Player1, "expected", 3);
    // reach a bidding phase where the human must bid
    let state = session;
    for (let guard = 0; guard < 10 && !(isBidding(state) && actingSide(state) === state.human); guard++) {
      state = step(state);
    }
    expect(isBidding(state)).toBe(true);
    expect(() => placeBid(state, state.round + 1)).toThrow(RuleError);
    expect(() => placeBid(state, -1)).toThrow(RuleError);
  });
});

// RVW-127 — the out-of-phase boundary, exercised in BOTH directions deterministically. The
// TST-044 branch above depends on the seed (only one direction runs per run); this pins each
// side explicitly from hand-built sessions, so the never-taken branch is actually executed.
describe("RVW-127 — the out-of-phase boundary holds in both directions", () => {
  const humanLeads: MatchSession = {
    players: [Player1, Player2],
    human: Player1,
    round: 1,
    roundFirstLeader: Player1,
    hands: {
      [Player1]: [{ rank: 13, suit: "H" }], // K♥
      [Player2]: [{ rank: 9, suit: "H" }], // 9♥
    },
    trick: null,
    actor: Player1,
    phase: "playerTurn",
    history: [],
    result: null,
    deck: [],
    roundTricks: [],
    bids: [],
    roundScores: {},
    difficulty: "expected",
  };

  it("a bot cannot act on the human's turn, and the human cannot act on a bot's turn", () => {
    const botTurn: MatchSession = { ...humanLeads, actor: Player2, phase: "othersTurn" };
    expect(() => botStep(humanLeads)).toThrow(RuleError); // the bot is out of turn
    expect(() => playerPlay(botTurn, botTurn.hands[Player1]![0]!)).toThrow(RuleError); // the human is out of turn
    // both calls are fail-closed: the sessions are untouched
    expect(humanLeads.trick).toBeNull();
    expect(botTurn.trick).toBeNull();
  });
});
