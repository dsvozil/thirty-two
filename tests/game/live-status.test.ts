// @vitest-environment node
// Engine unit tests for the two LIVE-status helpers extracted from the views (RVW-1011 / RVW-1012).
//
//   * `trickStatus` (RVW-1011) — the achieved/on-track/over/under comparison the trick-result
//     overlay used to re-derive (`tricks === bid`). It is now the engine's single home, so the
//     view renders the engine's verdict instead of re-implementing the rule (REQ-007 AC6).
//   * `orderedSeats` (RVW-1012) — the "winner-first" leaderboard order the view used to duplicate;
//     the same tie-break the engine's `scoreMatch` applies to break a points tie.
import { describe, expect, it } from "vitest";
import { Player1, Player2, Player3, orderedSeats, trickStatus } from "../../src/game";

describe("trickStatus (RVW-1011 / REQ-007 AC10 / REQ-011)", () => {
  it("is null before the seat has bid", () => {
    expect(trickStatus(null, 0, false)).toBeNull();
    expect(trickStatus(null, 2, true)).toBeNull();
  });

  it("reads an equal count as 'on track' while the round is unscored and 'achieved' when scored", () => {
    expect(trickStatus(2, 2, false)).toBe("on track");
    expect(trickStatus(2, 2, true)).toBe("achieved");
  });

  it("reads strictly more/less tricks as 'over'/'under'", () => {
    expect(trickStatus(1, 2, true)).toBe("over");
    expect(trickStatus(3, 1, false)).toBe("under");
  });
});

describe("orderedSeats (RVW-1012 / REQ-011 AC2 / REQ-014 AC4)", () => {
  it("orders by points descending", () => {
    const players = [Player1, Player2, Player3];
    const points = { [Player1]: 5, [Player2]: 13, [Player3]: 2 };
    const tricksWon = { [Player1]: 2, [Player2]: 3, [Player3]: 0 };
    expect(orderedSeats(players, points, tricksWon)).toEqual([Player2, Player1, Player3]);
  });

  it("breaks a points tie by the total tricks taken, then keeps seat order", () => {
    const players = [Player1, Player2, Player3];
    // P1 and P2 tie on 5 points; P2 has more total tricks → P2 first.
    const points = { [Player1]: 5, [Player2]: 5, [Player3]: 1 };
    const tricksWon = { [Player1]: 1, [Player2]: 3, [Player3]: 0 };
    expect(orderedSeats(players, points, tricksWon)).toEqual([Player2, Player1, Player3]);

    // A full tie (points AND tricks) keeps the given seat order.
    const level = { [Player1]: 4, [Player2]: 4, [Player3]: 4 };
    const levelTricks = { [Player1]: 2, [Player2]: 2, [Player3]: 2 };
    expect(orderedSeats(players, level, levelTricks)).toEqual([Player1, Player2, Player3]);
  });

  it("does not mutate the given seat array", () => {
    const players = [Player1, Player2];
    const before = [...players];
    orderedSeats(players, { [Player1]: 1, [Player2]: 9 }, { [Player1]: 0, [Player2]: 0 });
    expect(players).toEqual(before);
  });
});
