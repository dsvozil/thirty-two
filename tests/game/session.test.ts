// Unit tests for the interactive session (TST-041..044) — DES-005 / DEC-017.
// Source: docs/sprints/sprint-03/test-strategy.md (TST-041..044). The session is a pure,
// framework-free state machine built on the engine; these tests drive it directly (no DOM).
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  RuleError,
  actingSide,
  botStep,
  cardId,
  createDeck,
  createRng,
  isLeading,
  lastResolvedTrick,
  lowestCardOf,
  otherPlayer,
  playerPlay,
  resolveTrick,
  scoreMatch,
  scoreRound,
  startMatch,
  tricksWon,
  type Card,
  type MatchSession,
} from "../../src/game";

/** A card certainly not held by `player` (used to exercise the not-in-hand boundary). */
function cardNotInHand(session: MatchSession, player = session.human): Card {
  const held = new Set((session.hands[player] ?? []).map(cardId));
  return createDeck().find((candidate) => !held.has(cardId(candidate)))!;
}

/** Act once for whichever side is to act (human plays its lowest card; bot uses decideCard). */
function step(session: MatchSession): MatchSession {
  const actor = actingSide(session);
  if (actor === null) return session;
  if (actor === session.human) {
    return playerPlay(session, lowestCardOf(session.hands[session.human]!));
  }
  return botStep(session);
}

/** Drive a full match to its end with a deterministic human policy. */
function drive(seed: number): MatchSession {
  let session = startMatch(createRng(seed));
  for (let guard = 0; guard < 200 && session.phase !== "matchOver"; guard++) {
    session = step(session);
  }
  return session;
}

describe("TST-041 — startMatch deals round 1 and draws a leader (DES-005)", () => {
  it("TST-041 deals r = 1 card each, draws a leader, sets the phase, and returns a fresh value", () => {
    const session = startMatch(createRng(11));
    expect(session.round).toBe(1);
    expect(session.hands[session.human]).toHaveLength(1);
    expect(session.hands[session.bot]).toHaveLength(1);
    expect(session.history).toEqual([]);
    expect(session.result).toBeNull();
    expect(session.trick).toBeNull();

    // a first leader is drawn (REQ-005 AC1) and matches the phase
    expect([Player1, Player2]).toContain(session.roundFirstLeader);
    expect(session.phase).toBe(session.roundFirstLeader === session.human ? "playerTurn" : "botTurn");
  });

  it("TST-041 is pure: the same seed yields an equal (but distinct) session and never mutates its input", () => {
    const a = startMatch(createRng(3));
    const b = startMatch(createRng(3));
    expect(a).toEqual(b);
    expect(a).not.toBe(b);

    const session = startMatch(createRng(7));
    const snapshot = structuredClone(session);
    const next = step(session);
    expect(next).not.toBe(session);
    expect(session).toEqual(snapshot); // the source session was not mutated
  });
});

describe("TST-042 — a play resolves the trick and advances the phase (DES-005)", () => {
  it("TST-042 the follower's card resolves the trick and the winner leads the next", () => {
    const session = startMatch(createRng(21));
    // open the trick (the leader plays), then let the other side answer through the engine
    const opened = step(session);
    expect(opened.trick).not.toBeNull();
    expect(opened.trick!.followerCard).toBeUndefined();
    expect(opened.trick!.leader).toBe(actingSide(session));

    const resolved = step(opened);
    const trick = resolved.trick!;
    expect(trick.followerCard).toBeDefined();
    // the winner is what the engine's resolveTrick names (never re-derived by the session)
    expect(trick.winner).toBe(resolveTrick(trick.leader, trick.leaderCard, trick.followerCard!));
    // the resolved trick is recorded (in the round in progress, or in history on roll-over)
    const recorded = [...resolved.roundTricks, ...resolved.history.flatMap((r) => r.tricks)];
    expect(recorded).toContain(trick);
    // the phase advanced to the trick winner's side (round 1 has one trick, so the round is over)
    if (resolved.phase === "roundOver") {
      expect(resolved.round).toBe(2);
    } else {
      expect(actingSide(resolved)).toBe(trick.winner);
    }
  });
});

describe("TST-043 — round and match roll-up (DES-005, REQ-003, REQ-005 AC2)", () => {
  it("TST-043 scores the round, deals the next with the alternating leader, then ends the match", () => {
    let session = startMatch(createRng(2026));
    const round1Leader = session.roundFirstLeader;

    for (let guard = 0; guard < 20 && session.history.length === 0; guard++) session = step(session);
    expect(session.history).toHaveLength(1);
    expect(session.history[0]!.winner).toBe(scoreRound(session.history[0]!.tricks));

    // the next round is dealt with the alternating first leader (REQ-005 AC2)
    expect(session.round).toBe(2);
    expect(session.roundFirstLeader).toBe(otherPlayer(round1Leader));
    expect(session.hands[session.human]).toHaveLength(2);
    expect(session.hands[session.bot]).toHaveLength(2);

    for (let guard = 0; guard < 200 && session.phase !== "matchOver"; guard++) session = step(session);
    expect(session.phase).toBe("matchOver");
    expect(session.history).toHaveLength(3);
    expect(session.result).toEqual(scoreMatch([...session.history]));
    expect(session.result!.tricksWon[session.human]! + session.result!.tricksWon[session.bot]!).toBe(6);
  });

  it("TST-043b reports a drawn match as a draw (REQ-003 AC3 example)", () => {
    let drawn: MatchSession | null = null;
    for (let seed = 1; seed <= 500 && drawn === null; seed++) {
      const finished = drive(seed);
      if (finished.result?.result === "draw") drawn = finished;
    }
    expect(drawn, "the deterministic play must produce a draw among the seeds").not.toBeNull();
    const session = drawn!;
    expect(session.phase).toBe("matchOver");
    expect(session.result!.roundsWon[session.human]).toBe(session.result!.roundsWon[session.bot]);
    expect(session.result!.tricksWon[session.human]).toBe(session.result!.tricksWon[session.bot]);
  });
});

describe("TST-041d — the session's pure selectors (RVW-113)", () => {
  it("isLeading is true when a new trick is being led and false while a trick is open", () => {
    const session = startMatch(createRng(42));
    // start: no trick on the table -> the acting side leads a new trick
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
    let session = startMatch(createRng(2026));
    expect(tricksWon(session)).toEqual({ [Player1]: 0, [Player2]: 0 });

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
    const session = startMatch(createRng(5));
    const snapshot = structuredClone(session);

    if (actingSide(session) === session.human) {
      // the bot cannot act out of turn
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
    let session = startMatch(createRng(5));
    // advance to a human turn if startMatch handed the lead to the bot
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
    human: Player1,
    bot: Player2,
    round: 1,
    roundFirstLeader: Player1,
    hands: {
      [Player1]: [{ rank: 13, suit: "H" }], // K♥
      [Player2]: [{ rank: 9, suit: "H" }], // 9♥
    },
    trick: null,
    phase: "playerTurn",
    history: [],
    result: null,
    deck: [],
    roundTricks: [],
  };

  it("the bot cannot act on the human's turn, and the human cannot act on the bot's turn", () => {
    const botTurn: MatchSession = { ...humanLeads, phase: "botTurn" };
    expect(() => botStep(humanLeads)).toThrow(RuleError); // the bot is out of turn
    expect(() => playerPlay(botTurn, botTurn.hands[Player1]![0]!)).toThrow(RuleError); // the human is out of turn
    // both calls are fail-closed: the sessions are untouched
    expect(humanLeads.trick).toBeNull();
    expect(botTurn.trick).toBeNull();
  });
});
