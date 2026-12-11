// Unit tests for the interactive session (TST-041..044) — DES-005 / DEC-017, generalised to
// 2–5 players in TASK-025 / DEC-028.
// Source: docs/sprints/sprint-03/test-strategy.md (TST-041..044). The session is a pure,
// framework-free state machine built on the engine; these tests drive it directly (no DOM).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  actingSide,
  botStep,
  cardId,
  createDeck,
  createRng,
  isLeading,
  lastResolvedTrick,
  lowestCardOf,
  playerPlay,
  resolveTrick,
  scoreMatch,
  scoreRound,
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

/** Act once for whichever seat is to act (the human plays its lowest card; a bot uses decideCard). */
function step(session: MatchSession): MatchSession {
  const actor = actingSide(session);
  if (actor === null) return session;
  if (actor === session.human) {
    return playerPlay(session, lowestCardOf(session.hands[session.human]!));
  }
  return botStep(session);
}

/** Drive a full match to its end with a deterministic human policy. */
function drive(seed: number, playerCount = 2): MatchSession {
  let session = startMatch(createRng(seed), playerCount, Player1);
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

describe("TST-041 — startMatch deals round 1 and draws a leader (DES-005)", () => {
  it("TST-041 deals r = 1 card to every seat, draws a leader, and sets the phase", () => {
    const session = startMatch(createRng(11), 2, Player1);
    expect(session.players).toEqual([Player1, Player2]);
    expect(session.round).toBe(1);
    expect(session.hands[session.human]).toHaveLength(1);
    expect(session.hands[Player2]).toHaveLength(1);
    expect(session.history).toEqual([]);
    expect(session.result).toBeNull();
    expect(session.trick).toBeNull();

    // a first leader is drawn among the seats (REQ-005 AC1) and matches the phase
    expect(session.players).toContain(session.roundFirstLeader);
    expect(actingSide(session)).toBe(session.roundFirstLeader);
    expect(session.phase).toBe(
      session.roundFirstLeader === session.human ? "playerTurn" : "othersTurn",
    );
  });

  it("TST-041 builds N seats for 2–5 players (DEC-028)", () => {
    for (const playerCount of [2, 3, 4, 5]) {
      const session = startMatch(createRng(100 + playerCount), playerCount, Player1);
      expect(session.players).toHaveLength(playerCount);
      for (const player of session.players) {
        expect(session.hands[player]).toHaveLength(1);
      }
    }
  });

  it("TST-041 is pure: the same seed yields an equal (but distinct) session and never mutates its input", () => {
    const a = startMatch(createRng(3), 2, Player1);
    const b = startMatch(createRng(3), 2, Player1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);

    const session = startMatch(createRng(7), 3, Player1);
    const snapshot = structuredClone(session);
    const next = step(session);
    expect(next).not.toBe(session);
    expect(session).toEqual(snapshot); // the source session was not mutated
  });
});

describe("TST-042 — a play resolves the trick and advances the phase (DES-005)", () => {
  it("TST-042 in a 3-player match the trick resolves after all three seats have played", () => {
    let session = startMatch(createRng(21), 3, Player1);
    // one trick in round 1: three plays (one per seat), then the round rolls over
    for (let i = 0; i < 3; i++) session = step(session);

    const round = session.history[0]!;
    expect(round.tricks).toHaveLength(1);
    const trick = round.tricks[0]!;
    expect(trick.plays).toHaveLength(3);
    // the winner is what the engine's resolveTrick names (never re-derived by the session)
    expect(trick.winner).toBe(resolveTrick(trick.plays));
    // the round rolled over to round 2 with its FIRST LEADER ready to open (REQ-005 AC2)
    expect(session.round).toBe(2);
    expect(session.phase).toBe("roundOver");
    expect(actingSide(session)).toBe(session.roundFirstLeader);
    expect(session.trick).toEqual(trick); // the resolved trick stays on the table
  });
});

describe("TST-043 — round and match roll-up (DES-005, REQ-005 AC2)", () => {
  it("TST-043 scores the round, deals the next with the rotating leader, then ends the match", () => {
    let session = startMatch(createRng(2026), 2, Player1);
    const round1Leader = session.roundFirstLeader;

    for (let guard = 0; guard < 40 && session.history.length === 0; guard++) session = step(session);
    expect(session.history).toHaveLength(1);
    expect(session.history[0]!.winner).toBe(scoreRound(session.history[0]!.tricks));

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

  it("TST-043b a 4-player match runs end to end; every seat plays 6 distinct cards (DEC-028)", () => {
    const session = drive(77, 4);
    expect(session.phase).toBe("matchOver");
    expect(session.history).toHaveLength(ROUNDS);
    const played = playedBySeat(session);
    for (const player of session.players) {
      expect(played[player]).toHaveLength(6);
      expect(new Set(played[player]).size).toBe(6);
    }
  });
});

describe("TST-041d — the session's pure selectors (RVW-113)", () => {
  it("isLeading is true when a new trick is being led and false while a trick is open", () => {
    const session = startMatch(createRng(42), 2, Player1);
    // start: no trick on the table -> the acting seat leads a new trick
    expect(session.trick).toBeNull();
    expect(isLeading(session)).toBe(true);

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
    let session = startMatch(createRng(2026), 2, Player1);
    const start = tricksWon(session);
    expect(Object.keys(start).sort()).toEqual([Player1, Player2].sort());
    expect(start[Player1]).toBe(0);

    session = step(session); // leader opens
    session = step(session); // follower answers -> one trick resolved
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
    const session = startMatch(createRng(5), 2, Player1);
    const snapshot = structuredClone(session);

    if (actingSide(session) === session.human) {
      // a bot cannot act out of turn
      expect(() => botStep(session)).toThrow(RuleError);
      // a card not in the human's hand is rejected
      expect(() => playerPlay(session, cardNotInHand(session))).toThrow(RuleError);
      expect(session.trick).toBeNull(); // no trick was opened
    } else {
      // the human cannot act out of turn
      expect(() => playerPlay(session, session.hands[session.human]![0]!)).toThrow(RuleError);
    }
    expect(session).toEqual(snapshot);
  });

  it("TST-044 rejects a not-in-hand card even when it is the human's turn", () => {
    let session = startMatch(createRng(5), 2, Player1);
    // advance to a human turn if startMatch handed the lead to a bot
    for (let guard = 0; actingSide(session) !== session.human && guard < 10; guard++) session = step(session);
    expect(actingSide(session)).toBe(session.human);

    expect(() => playerPlay(session, cardNotInHand(session))).toThrow(RuleError);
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
