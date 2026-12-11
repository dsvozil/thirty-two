// Round and match scoring (TASK-003), generalised to 2–5 players (TASK-025 / DEC-028).
// Pure functions: inputs are never mutated, outputs are new values (DES-001).
//
// A round is won by the player with the most tricks; an equal-tricks round is drawn.
//
// **Transitional (TASK-025):** REQ-003 (rounds → tricks → draw) is retired and the points
// model (REQ-011) is still to come (TASK-007). The provisional match result is therefore
// the **most total tricks**; a full tie is a draw. TASK-007 replaces this with the points
// model (hit = 10 + tricks, tie → total tricks → draw).
import { PLAYERS, RuleError, type MatchResult, type PlayerId, type Round, type Trick } from "./types";

/**
 * Reject an alias that is not one of the table's players, at the scoring boundary
 * (RVW-030): a `Trick`/`Round` recorded for someone outside the table is a caller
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
 * The players holding the maximum value in `tally`, or an empty list when the tally is
 * empty. Used to detect a tie for the top spot.
 */
function leaders(tally: Record<PlayerId, number>): PlayerId[] {
  let best = -Infinity;
  const top: PlayerId[] = [];
  for (const player of new Set(Object.keys(tally))) {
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
 * The live trick tally of a list of tricks, keyed by player alias — only the seats that won
 * at least one trick appear. Shared by the round and the match scoring.
 */
function tallyTricks(tricks: readonly Trick[]): Record<PlayerId, number> {
  const counts: Record<PlayerId, number> = {};
  for (const trick of tricks) {
    if (trick.winner === undefined) {
      throw new RuleError("cannot score a trick that is not resolved");
    }
    requirePlayer(trick.winner, "cannot score a trick won outside the table");
    counts[trick.winner] = (counts[trick.winner] ?? 0) + 1;
  }
  return counts;
}

/**
 * Score one round: the player who took the most tricks wins it; an equal-tricks round is
 * drawn and awards no point. Every trick must be resolved (`winner` set).
 *
 * @param tricks the round's recorded tricks.
 * @returns the winner's alias, or `"draw"` when the tricks are level (or none).
 * @throws {RuleError} when a trick has no recorded winner, or a winner is not a table seat.
 */
export function scoreRound(tricks: Trick[]): PlayerId | "draw" {
  const counts = tallyTricks(tricks);
  const top = leaders(counts);
  if (top.length === 0) return "draw";
  return top.length === 1 ? top[0]! : "draw";
}

/**
 * Score a whole match — **transitional** (TASK-025): the winner has the most **total tricks**
 * summed over the rounds; a full tie is a draw. Every trick must be resolved (`winner` set).
 *
 * // transitional — TASK-007 (REQ-011) replaces this with the points model
 *
 * @param rounds the finished rounds of the match.
 * @returns `{ tricksWon, result }` — the trick tallies and the overall outcome.
 * @throws {RuleError} when a trick has no recorded winner, or a winner is not a table seat.
 */
export function scoreMatch(rounds: Round[]): MatchResult {
  const tricksWon: Record<PlayerId, number> = {};
  for (const round of rounds) {
    for (const trick of round.tricks) {
      if (trick.winner === undefined) {
        throw new RuleError("cannot score a match that still has an unresolved trick");
      }
      requirePlayer(trick.winner, "cannot score a match with a trick won outside the table");
      tricksWon[trick.winner] = (tricksWon[trick.winner] ?? 0) + 1;
    }
  }

  const top = leaders(tricksWon);
  const result: PlayerId | "draw" = top.length === 1 ? top[0]! : "draw";
  return { tricksWon, result };
}
