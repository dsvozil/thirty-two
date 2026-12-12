// Unit tests for the SHARED projection→props selectors (RVW-926 / RVW-948): the local
// `PlayPage` and the online `OnlineMatch` both consume these, so their shapes are pinned here
// once instead of being re-derived (and allowed to drift) in each view.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  Player3,
  botSeats,
  finishedTricks,
  resolvedTrickNumber,
  roundProgress,
  roundScored,
  roundComplete,
  type Card,
  type MatchSession,
  type Round,
  type Trick,
} from "../../src/game";

const card = (rank: Card["rank"], suit: Card["suit"]): Card => ({ rank, suit });

/** One resolved two-player trick won by `winner`. */
const trick = (winner: string): Trick => ({
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "S") },
    { player: winner, card: card(9, "S") },
  ],
  winner,
});

/** A finished round carrying `n` tricks. */
const round = (number: number, n: number): Round => ({
  number,
  tricks: Array.from({ length: n }, () => trick(Player1)),
  bids: [],
  scores: {},
});

describe("finishedTricks (RVW-926)", () => {
  it("concatenates the completed rounds' tricks and the round in progress, in play order", () => {
    const t1 = trick(Player1);
    const t2 = trick(Player2);
    const t3 = trick(Player1);
    const history: Round[] = [{ number: 1, tricks: [t1, t2], bids: [], scores: {} }];
    expect(finishedTricks({ history, roundTricks: [t3] })).toEqual([t1, t2, t3]);
  });
});

describe("roundScored (RVW-926)", () => {
  it("is true only once the current round has been rolled into the history", () => {
    expect(roundScored({ history: [round(1, 1)], round: 1 })).toBe(true);
    expect(roundScored({ history: [round(1, 1)], round: 2 })).toBe(false);
  });
});

describe("roundComplete (RVW-1027)", () => {
  it("is the single round-level scored flag the sumup overlay reads (no per-seat scan)", () => {
    expect(roundComplete({ history: [round(1, 1)], round: 1, phase: "playerTurn" })).toBe(true);
    expect(roundComplete({ history: [round(1, 1)], round: 2, phase: "playerTurn" })).toBe(false);
    // at a round boundary the session has advanced to round 2, but the DISPLAYED round (the
    // just-completed round 1) is scored — the overlay's equation must still show.
    expect(roundComplete({ history: [round(1, 1)], round: 2, phase: "roundOver" })).toBe(true);
  });
});

describe("botSeats (RVW-926)", () => {
  it("returns every seat except the viewer, in seat order", () => {
    expect(botSeats([Player1, Player2, Player3], Player1)).toEqual([Player2, Player3]);
    expect(botSeats([Player1, Player2, Player3], Player3)).toEqual([Player1, Player2]);
  });
});

describe("resolvedTrickNumber (RVW-928)", () => {
  it("counts the round's resolved tricks mid-round", () => {
    expect(resolvedTrickNumber({ history: [], roundTricks: [trick(Player1)] })).toBe(1);
  });

  it("reads the finished round's trick count once roundTricks is emptied into history", () => {
    expect(resolvedTrickNumber({ history: [round(1, 2)], roundTricks: [] })).toBe(2);
  });
});

describe("roundProgress (RVW-948)", () => {
  const base: MatchSession = {
    players: [Player1, Player2],
    human: Player1,
    round: 1,
    rounds: 16,
    roundFirstLeader: Player1,
    hands: { [Player1]: [], [Player2]: [] },
    trick: null,
    actor: Player1,
    phase: "playerTurn",
    history: [],
    result: null,
    roundTricks: [],
    bids: [],
    roundScores: {},
    difficulty: "expected",
  };

  it("reports the round of the match and the trick being played (1-based, clamped)", () => {
    expect(roundProgress(base)).toEqual({ round: 1, rounds: 16, trick: 1, tricks: 1 });
  });

  it("clamps the trick to the round's card count at match over", () => {
    const over: MatchSession = {
      ...base,
      round: 3,
      phase: "matchOver",
      history: [round(3, 1)],
    };
    // round 3 of a 2-player pyramid deals 3 cards; a finished round of 1 trick reads 3/3 clamped
    expect(roundProgress(over)).toEqual({ round: 3, rounds: 16, trick: 3, tricks: 3 });
  });
});
