// Sprint-8 engine acceptance tests — the blind-round rule extended to the FINAL round.
//   * TST-109 — `isBlindRound(roundIndex, totalRounds)`, the pure session selector (REQ-020 AC4
//     / DES-025): true for round 1 (index 0) AND the pyramid's final deal (2M−1) only, for every
//     table size. 0-based indexing is pinned here (the RVW-911 off-by-one surface).
//
// Written BEFORE the selector exists (atdd, Step 3.1): the import below fails until TASK-052
// adds `isBlindRound` to `src/game/session.ts`. Derived from REQ-020 AC4 and DES-025.
import { describe, expect, it } from "vitest";
import { isBlindRound, matchRoundCount, maxRounds } from "../../src/game";

describe("TST-109 — isBlindRound: true for round 1 and the final round (2M−1) only (REQ-020 AC4)", () => {
  it("TST-109 is true only for index 0 and index 2M−1, false otherwise — for 2..5 players", () => {
    for (const n of [2, 3, 4, 5] as const) {
      const total = matchRoundCount(n); // the full pyramid: 2·M
      expect(total).toBe(2 * maxRounds(n));
      for (let i = 0; i < total; i++) {
        const expected = i === 0 || i === total - 1;
        expect(isBlindRound(i, total), `${n} players, round index ${i}`).toBe(expected);
      }
    }
  });

  it("TST-109 the boundary is explicit: the last NON-blind index is 2M−2 (the peak's mirror)", () => {
    const total = matchRoundCount(2); // M = 8 → 16 rounds
    expect(total).toBe(16);
    expect(isBlindRound(14, total)).toBe(false); // 2M−2
    expect(isBlindRound(15, total)).toBe(true); // 2M−1
  });

  it("TST-109 a shortened match's final deal is blind too (totalRounds honours the request)", () => {
    // rounds: 3 → indices 0..2; index 0 (round 1) and index 2 (the final deal) are blind
    expect(isBlindRound(0, 3)).toBe(true);
    expect(isBlindRound(1, 3)).toBe(false);
    expect(isBlindRound(2, 3)).toBe(true);
  });
});
