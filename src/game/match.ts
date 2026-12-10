// Turn order and round flow (REQ-005 / TASK-003). Pure functions: inputs are never
// mutated, outputs are new values (DES-001). The leader matters because the second
// player answers after seeing the leader's card, so the rules that decide who leads
// are part of the rule set:
//   - the first leader of the match is random (DEC-002 injected RNG);
//   - the first leader of each round alternates between the two players;
//   - the winner of a trick leads the next one.
import { Player1, Player2, RuleError, otherPlayer, type MatchState, type PlayerId, type Rng, type Trick } from "./types";

/** The two sides of the duel, in a fixed order for a deterministic coin flip. */
const DUEL: readonly PlayerId[] = [Player1, Player2];

/**
 * Choose the first leader of the match at random. The result is deterministic for
 * a given `rng` sequence (DES-002): production passes a fresh entropy-seeded
 * generator, tests a fixed one.
 *
 * @param _state the match state (reserved for future match context; the current
 *   duel has two fixed sides, so it does not affect the draw).
 * @param rng injected random source in [0, 1).
 * @returns the alias of the player who leads the match's first trick.
 */
export function firstLeader(_state: MatchState, rng: Rng): PlayerId {
  return rng() < 0.5 ? DUEL[0]! : DUEL[1]!;
}

/**
 * The next trick is led by the winner of the previous one (REQ-005 AC3).
 *
 * @param trick a resolved trick.
 * @returns the alias of the trick's winner.
 * @throws {RuleError} when the trick has no recorded winner yet.
 */
export function nextLeader(trick: Trick): PlayerId {
  if (trick.winner === undefined) {
    throw new RuleError("cannot ask the next leader of a trick that is not resolved");
  }
  return trick.winner;
}

/**
 * The first leader of a round alternates between the two players: round 1 is led by
 * the match's first leader, round 2 by the other player, round 3 by the first again,
 * and so on (REQ-005 AC2).
 *
 * @param round the round number (1, 2, 3, …).
 * @param matchFirstLeader the alias chosen for the match's first trick.
 * @returns the alias of the player who leads `round`'s first trick.
 * @throws {RuleError} when `round` is not a positive integer, or the alias is unknown.
 */
export function roundFirstLeader(round: number, matchFirstLeader: PlayerId): PlayerId {
  if (!Number.isInteger(round) || round < 1) {
    throw new RuleError(`round must be a positive integer, got ${round}`);
  }
  // validate the alias on every round, including the odd ones returned unchanged
  const opposite = otherPlayer(matchFirstLeader);
  return round % 2 === 1 ? matchFirstLeader : opposite;
}
