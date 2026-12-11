// Turn order and round flow (REQ-005), generalised to 2–5 players (TASK-025 / DEC-028).
// Pure functions: inputs are never mutated, outputs are new values (DES-001). The leader
// matters because the later players answer after seeing the cards already played, so the
// rules that decide who leads are part of the rule set:
//   - the first leader of the match is random among the seats (DEC-002 injected RNG);
//   - the first leader of each round ROTATES around the table;
//   - the winner of a trick leads the next one.
import { RuleError, nextSeat, type MatchState, type PlayerId, type Rng, type Trick } from "./types.js";
import { drawIndex } from "./rng.js";

/**
 * Choose the first leader of the match at random among the table's seats. The result is
 * deterministic for a given `rng` sequence (DES-002): tests pass a fixed seed, while
 * supplying a fresh entropy-seeded generator per match is the caller's responsibility.
 *
 * @param _state the match state (reserved for future match context; it does not affect the draw).
 * @param rng injected random source in [0, 1).
 * @param players the table's seats, in seat order.
 * @returns the alias of the player who leads the match's first trick.
 * @throws {RuleError} when `players` is empty.
 */
export function firstLeader(_state: MatchState, rng: Rng, players: readonly PlayerId[]): PlayerId {
  if (players.length === 0) {
    throw new RuleError("cannot choose a first leader of an empty table");
  }
  // RVW-808: the same guarded index draw as `shuffle` — a bad `rng` value (≥ 1 or < 0) would
  // otherwise pick `undefined` off the end of the table instead of failing loudly.
  return players[drawIndex(rng, players.length)];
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
 * The first leader of a round **rotates** around the table (REQ-005 AC2, DEC-028): round 1 is
 * led by the match's first leader, round 2 by the next seat, round 3 by the next, and so on,
 * wrapping from the last seat back to the first.
 *
 * @param round the round number (1, 2, 3, …).
 * @param matchFirstLeader the alias chosen for the match's first trick.
 * @param players the table's seats, in seat order.
 * @returns the alias of the player who leads `round`'s first trick.
 * @throws {RuleError} when `round` is not a positive integer, or the alias is not a seat.
 */
export function roundFirstLeader(
  round: number,
  matchFirstLeader: PlayerId,
  players: readonly PlayerId[],
): PlayerId {
  if (!Number.isInteger(round) || round < 1) {
    throw new RuleError(`round must be a positive integer, got ${round}`);
  }
  // validate the alias on every round, including round 1 which returns it unchanged
  let leader = matchFirstLeader;
  if (!players.includes(leader)) {
    throw new RuleError(`unknown player alias "${leader}": not a seat of the table`);
  }
  for (let step = 1; step < round; step++) {
    leader = nextSeat(leader, players);
  }
  return leader;
}
