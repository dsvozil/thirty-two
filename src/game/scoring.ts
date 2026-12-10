// Round and match scoring (REQ-003 / TASK-003). Pure functions: inputs are never
// mutated, outputs are new values (DES-001). A round is won by the player with the
// most tricks; an equal-tricks round is drawn. A match is won by the player with the
// most rounds; ties break on the most tricks; a full tie is a draw.
import { DUEL, Player1, Player2, RuleError, type MatchResult, type PlayerId, type Round, type Trick } from "./types";

/**
 * Reject an alias that is not one of the duel's players, at the scoring boundary
 * (RVW-030): a `Trick`/`Round` recorded for someone outside the duel is a caller
 * error, not a silent winner.
 * @throws {RuleError} when `alias` is not one of the two known aliases.
 */
function requirePlayer(alias: PlayerId, context: string): PlayerId {
  if (!DUEL.includes(alias)) {
    throw new RuleError(`unknown player alias "${alias}": ${context}`);
  }
  return alias;
}

/**
 * The players holding the maximum value in `tally`, or an empty list when the
 * tally is empty. Used to detect a tie for the top spot.
 */
function leaders(tally: Record<PlayerId, number>): PlayerId[] {
  let best = -Infinity;
  const top: PlayerId[] = [];
  for (const player of new Set([...DUEL, ...Object.keys(tally)])) {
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
 * Score one round: the player who took the most tricks wins it; an equal-tricks
 * round is drawn and awards no point. Every trick must be resolved (`winner` set).
 *
 * @param tricks the round's recorded tricks.
 * @returns the winner's alias, or `"draw"` when the tricks are level (or none).
 * @throws {RuleError} when a trick has no recorded winner.
 */
export function scoreRound(tricks: Trick[]): PlayerId | "draw" {
  const counts: Record<PlayerId, number> = {};
  let resolved = 0;
  for (const trick of tricks) {
    if (trick.winner === undefined) {
      throw new RuleError("cannot score a round that still has an unresolved trick");
    }
    requirePlayer(trick.winner, "cannot score a round won outside the duel");
    counts[trick.winner] = (counts[trick.winner] ?? 0) + 1;
    resolved++;
  }
  if (resolved === 0) return "draw";
  const top = leaders(counts);
  return top.length === 1 ? top[0]! : "draw";
}

/**
 * Score a whole match: the winner has the most rounds; if rounds are level, the
 * most tricks; if both are level, the match is a draw. Drawn rounds award no round
 * point but their tricks still count towards the trick tally. Every trick must be
 * resolved (`winner` set).
 *
 * @param rounds the finished rounds of the match.
 * @returns `{ roundsWon, tricksWon, result }` — the tallies and the overall outcome.
 * @throws {RuleError} when a trick has no recorded winner.
 */
export function scoreMatch(rounds: Round[]): MatchResult {
  const roundsWon: Record<PlayerId, number> = { [Player1]: 0, [Player2]: 0 };
  const tricksWon: Record<PlayerId, number> = { [Player1]: 0, [Player2]: 0 };

  for (const round of rounds) {
    if (round.winner !== "draw") {
      requirePlayer(round.winner, "cannot score a match with a round won outside the duel");
      roundsWon[round.winner] = (roundsWon[round.winner] ?? 0) + 1;
    }
    for (const trick of round.tricks) {
      if (trick.winner === undefined) {
        throw new RuleError("cannot score a match that still has an unresolved trick");
      }
      requirePlayer(trick.winner, "cannot score a match with a trick won outside the duel");
      tricksWon[trick.winner] = (tricksWon[trick.winner] ?? 0) + 1;
    }
  }

  const roundsTop = leaders(roundsWon);
  let result: PlayerId | "draw";
  if (roundsTop.length === 1) {
    result = roundsTop[0]!;
  } else {
    const tricksTop = leaders(tricksWon);
    result = tricksTop.length === 1 ? tricksTop[0]! : "draw";
  }

  return { roundsWon, tricksWon, result };
}
