// Round and match scoring — the POINTS model (REQ-011 / TASK-007 / DEC-029), replacing the
// retired REQ-003 rounds→tricks scoring and the transitional TASK-025 most-tricks result.
//
// A player bids *b* and takes *t* tricks in a round: a **hit** (*b* = *t*) scores 10 + *t*,
// a **miss** scores only the tricks (*t*). Points sum over the rounds. The match is won by the
// most points; among players tied on points, the most total tricks (compared only among them)
// wins; if still tied, those players draw.
//
// Pure functions: inputs are never mutated, outputs are new values (DES-001).
import { PLAYERS, RuleError, type Bid, type MatchResult, type PlayerId, type Round } from "./types.js";
import { resolveTrick } from "./trick.js";

/**
 * Reject an alias that is not one of the table's players, at the scoring boundary
 * (RVW-030): a `Trick`/`Bid`/score recorded for someone outside the table is a caller
 * error, not a silent winner.
 * @throws {RuleError} when `alias` is not a known player alias.
 */
function requirePlayer(alias: PlayerId, context: string): PlayerId {
  if (!PLAYERS.includes(alias)) {
    throw new RuleError(`unknown player alias "${alias}": ${context}`);
  }
  return alias;
}

/**
 * The players holding the maximum value in `tally`, among `players` (RVW-503). Every seat is
 * considered, so a seat with **no entry** in the tally is ranked as 0 instead of being
 * silently dropped from the tie detection.
 */
function leaders(tally: Record<PlayerId, number>, players: readonly PlayerId[]): PlayerId[] {
  let best = -Infinity;
  const top: PlayerId[] = [];
  for (const player of players) {
    const value = tally[player] ?? 0;
    if (value > best) {
      best = value;
      top.length = 0;
    }
    if (value === best) {
      top.push(player);
    }
  }
  return top;
}

/**
 * The flat bonus a **hit** adds on top of the tricks taken (REQ-011 / DEC-029): a hit scores
 * `HIT_BONUS + tricks`, a miss scores only the tricks.
 */
export const HIT_BONUS = 10;

/**
 * The round-scoring BONUS for one seat (REQ-011): `HIT_BONUS` on a hit (the bid equals the
 * tricks taken), `0` on a miss or before a bid is placed (`null`). The SINGLE home of the
 * hit/miss bonus — {@link scoreRound} uses it, and the trick-result overlay reads it for the
 * `bonus + tricks = score` equation instead of re-deriving the rule in the view (REQ-007 AC6,
 * RVW-953).
 *
 * @param bidAmount the seat's bid for the round, or `null` before it has bid.
 * @param tricks the tricks the seat has taken this round.
 */
export function roundBonus(bidAmount: number | null, tricks: number): number {
  return bidAmount !== null && bidAmount === tricks ? HIT_BONUS : 0;
}

/**
 * The **live** per-seat status of a round (REQ-007 AC10 / TASK-069 / RVW-1011): how the tricks
 * taken so far compare with the seat's bid. `null` before the seat has bid. On an equal count
 * the status is `"achieved"` once the round is COMPLETE and `"on track"` while it is still in
 * progress — the green never implies the final +10 bonus (TASK-068). `"over"`/`"under"` mean
 * strictly more/fewer tricks than the bid. The SINGLE home of this comparison, so the trick-result
 * overlay renders it instead of re-deriving `tricks === bid` in the view (REQ-007 AC6).
 */
export type TrickStatus = "achieved" | "on track" | "over" | "under";

export function trickStatus(
  bid: number | null,
  tricks: number,
  roundComplete: boolean,
): TrickStatus | null {
  if (bid === null) return null;
  if (tricks === bid) return roundComplete ? "achieved" : "on track";
  return tricks > bid ? "over" : "under";
}

/**
 * The seats in **"winner-first" display order** (REQ-011 AC2 / REQ-014 AC4 / RVW-1012): by points
 * descending, ties broken by the total tricks taken — the SAME tie-break `scoreMatch` applies to
 * decide a points tie — then the given (seat) order. It orders values the engine already produced
 * (a DISPLAY ordering); it derives no new rule. The single home of the leaderboard's order, so the
 * view consumes it instead of duplicating the comparator (REQ-007 AC6).
 */
export function orderedSeats(
  players: readonly PlayerId[],
  points: Readonly<Record<PlayerId, number>>,
  tricksWon: Readonly<Record<PlayerId, number>>,
): PlayerId[] {
  return [...players].sort((a, b) => {
    const byPoints = (points[b] ?? 0) - (points[a] ?? 0);
    if (byPoints !== 0) return byPoints;
    const byTricks = (tricksWon[b] ?? 0) - (tricksWon[a] ?? 0);
    if (byTricks !== 0) return byTricks;
    return players.indexOf(a) - players.indexOf(b);
  });
}

/**
 * Score one round's points (REQ-011 AC1). For each bid, a **hit** (bid == the tricks the
 * player took) scores 10 + tricks; otherwise the player scores only the tricks taken. The
 * hit/miss distinction is the single {@link roundBonus} rule, so it is never duplicated.
 *
 * @param bids this round's bids (one per seat), in bidding order.
 * @param tricksWon the tricks each seat took this round (a seat absent from the tally took 0).
 * @returns the points per bidding seat.
 * @throws {RuleError} when a bid names a player outside the table.
 */
export function scoreRound(
  bids: readonly Bid[],
  tricksWon: Readonly<Record<PlayerId, number>>,
): Record<PlayerId, number> {
  const points: Record<PlayerId, number> = {};
  for (const bid of bids) {
    requirePlayer(bid.player, "cannot score a bid by a player outside the table");
    const taken = tricksWon[bid.player] ?? 0;
    points[bid.player] = roundBonus(bid.amount, taken) + taken;
  }
  return points;
}

/**
 * Score a whole match (REQ-011 AC2): the winner has the most **points** summed over the
 * rounds; among the players tied on points, the one with the most **total tricks** (summed
 * over the rounds, compared only among those tied) wins; if still tied, they **draw**.
 *
 * @param rounds the finished rounds of the match (each carrying its `scores` and `tricks`).
 * @returns `{ points, tricksWon, result }` — the points, the trick tallies, and the outcome.
 * @throws {RuleError} when a trick has no recorded winner, or when a trick's recorded `winner`
 *   contradicts its `plays` (an internally inconsistent `Round` — RVW-033 / TASK-013), or a
 *   winner/score names a player outside the table.
 */
export function scoreMatch(rounds: readonly Round[]): MatchResult {
  const points: Record<PlayerId, number> = {};
  const tricksWon: Record<PlayerId, number> = {};
  // The seats that appear anywhere in the match — every bid and every trick winner (RVW-503).
  // A seat with no point entry is still ranked (as 0) rather than dropped from the tie
  // detection; in a real match every seat bids, so this is the whole table.
  const present: PlayerId[] = [];
  const seen = new Set<PlayerId>();
  const note = (player: PlayerId): void => {
    if (!seen.has(player)) {
      seen.add(player);
      present.push(player);
    }
  };

  for (const round of rounds) {
    for (const [player, value] of Object.entries(round.scores)) {
      requirePlayer(player, "cannot score points for a player outside the table");
      note(player);
      points[player] = (points[player] ?? 0) + value;
    }
    for (const bid of round.bids) note(bid.player);
    for (const trick of round.tricks) {
      if (trick.winner === undefined) {
        throw new RuleError("cannot score a match that still has an unresolved trick");
      }
      requirePlayer(trick.winner, "cannot score a match with a trick won outside the table");
      // RVW-033 / TASK-013: cross-check the recorded winner against the trick's plays rather
      // than trusting `Round.winner`. A caller can hand-build an inconsistent `Round`; the
      // scoring boundary rejects it (RuleError) instead of producing a silently wrong result.
      const actual = resolveTrick(trick.plays);
      if (actual !== trick.winner) {
        throw new RuleError(
          `inconsistent round: trick recorded "${trick.winner}" as the winner, but its plays are won by "${actual}"`,
        );
      }
      note(trick.winner);
      tricksWon[trick.winner] = (tricksWon[trick.winner] ?? 0) + 1;
    }
  }

  const top = leaders(points, present);
  let result: PlayerId | "draw";
  if (top.length <= 1) {
    result = top[0] ?? "draw";
  } else {
    // a points tie: break it by the most total tricks, compared only among the tied players
    const tieBreak: Record<PlayerId, number> = {};
    for (const player of top) tieBreak[player] = tricksWon[player] ?? 0;
    const best = leaders(tieBreak, top);
    result = best.length === 1 ? best[0] : "draw";
  }

  return { points, tricksWon, result };
}
