// Round prediction / bidding (REQ-010 / DEC-029 / DES-015). Pure, framework-free functions:
//
//   * `biddingOrder` — the order bids are placed: from the LEADER'S LEFT around the table to
//     the leader, who bids LAST;
//   * `legalBids` / `validateBid` — the **no-total-hits** constraint (Oh Hell / Wizard): the
//     LAST bidder may not choose the value that would make the sum of all bids equal r (the
//     tricks available). Every other bidder has no such restriction; every bid is an integer
//     in 0..r.
//
// The engine's `legalBids` has two forms (an overload): `legalBids(r, bidsSoFar)` is the
// **last bidder's** legal set (used by the rule itself), and `legalBids(session)` is the
// session selector the view reads — the human's legal values (the full range unless the human
// is the round's last bidder). The view therefore never re-derives the rule (REQ-007 AC6).
import { RuleError, nextSeat, type Bid, type PlayerId } from "./types";
import type { MatchSession } from "./session";

/** The bids placed so far, as their amounts — the tally the no-total-hits rule reads. */
function sumAmounts(bidsSoFar: readonly Bid[]): number {
  let sum = 0;
  for (const bid of bidsSoFar) sum += bid.amount;
  return sum;
}

/** Every integer bid value in `0..r`, low to high. */
function allBidValues(r: number): number[] {
  const values: number[] = [];
  for (let value = 0; value <= r; value++) values.push(value);
  return values;
}

/**
 * The bidding order of a round (REQ-010 AC2): it starts with the player to the **leader's
 * left** and ends with the **leader** (the leader bids last).
 *
 * @param leader the round's first leader.
 * @param players the table's seats, in seat order.
 * @returns the seats in bidding order (a permutation of `players`).
 * @throws {RuleError} when the table is empty or `leader` is not a seat.
 */
export function biddingOrder(leader: PlayerId, players: readonly PlayerId[]): PlayerId[] {
  if (players.length === 0) {
    throw new RuleError("cannot compute a bidding order for an empty table");
  }
  const order: PlayerId[] = [];
  // `nextSeat` validates the leader is a seat (it throws otherwise).
  let seat = nextSeat(leader, players);
  for (let step = 0; step < players.length; step++) {
    order.push(seat);
    seat = nextSeat(seat, players);
  }
  return order;
}

/**
 * The value a LAST bidder may not choose: the amount that would make the sum of all bids
 * equal `r`. Returns `null` when no such value is in `0..r` (the total cannot reach `r`).
 */
export function equalisingBid(r: number, bidsSoFar: readonly Bid[]): number | null {
  const target = r - sumAmounts(bidsSoFar);
  return target >= 0 && target <= r ? target : null;
}

/** The last bidder's legal set: `0..r` minus the equalising value (REQ-010 AC3). */
function legalBidsFor(r: number, bidsSoFar: readonly Bid[]): number[] {
  if (!Number.isInteger(r) || r < 0) {
    throw new RuleError(`the tricks available must be a non-negative integer, got ${r}`);
  }
  const banned = equalisingBid(r, bidsSoFar);
  return allBidValues(r).filter((value) => value !== banned);
}

/** The human's legal bid values this round (the session selector the view reads). */
function legalBidsForSession(session: MatchSession): number[] {
  const isLast = session.bids.length === session.players.length - 1;
  return isLast ? legalBidsFor(session.round, session.bids) : allBidValues(session.round);
}

/**
 * The legal bid values. Two forms (REQ-010 AC3 / REQ-007 AC6):
 *
 * - `legalBids(r, bidsSoFar)` — the **last bidder's** set: `0..r` minus the value that would
 *   make the total equal `r`;
 * - `legalBids(session)` — the human's values for the session's current round: the full
 *   `0..r` unless the human is the round's last bidder, in which case the equalising value is
 *   removed. The view calls this and never offers the equalising value itself.
 */
export function legalBids(session: MatchSession): number[];
export function legalBids(r: number, bidsSoFar: readonly Bid[]): number[];
export function legalBids(a: MatchSession | number, bidsSoFar?: readonly Bid[]): number[] {
  return typeof a === "number" ? legalBidsFor(a, bidsSoFar ?? []) : legalBidsForSession(a);
}

/**
 * Validate a bid at the boundary (REQ-010 AC3). A bid must be an integer in `0..r`; when the
 * bidder is the **last** (`isLast`), it may not equal the value that would make the sum of all
 * bids equal `r` (the no-total-hits constraint). Every other bidder is unrestricted.
 *
 * @throws {RuleError} on an out-of-range/non-integer bid, or the equalising value when last.
 */
export function validateBid(
  r: number,
  bidsSoFar: readonly Bid[],
  bid: number,
  isLast: boolean,
): void {
  if (!Number.isInteger(bid) || bid < 0 || bid > r) {
    throw new RuleError(`a bid must be an integer in 0..${r}, got ${bid}`);
  }
  if (isLast) {
    const banned = equalisingBid(r, bidsSoFar);
    if (banned !== null && bid === banned) {
      throw new RuleError(
        `the last bidder cannot make the total of all bids equal ${r} (no-total-hits)`,
      );
    }
  }
}
