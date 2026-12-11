// Round prediction / bidding (REQ-010 / DEC-029 / DES-015). Pure, framework-free functions:
//
//   * `biddingOrder` — the order bids are placed: from the LEADER'S LEFT around the table to
//     the leader, who bids LAST;
//   * `legalBids` / `validateBid` — the **no-total-hits** constraint (Oh Hell / Wizard): the
//     LAST bidder may not choose the value that would make the sum of all bids equal r (the
//     tricks available). Every other bidder has no such restriction; every bid is an integer
//     in 0..r.
//
// RVW-562: this module is a **pure leaf** — it depends only on `./types`, never on the
// session. The session-scoped selectors the view reads (`legalBids(session)`,
// `biddingContext(session)`) live in `./selectors`, so the type-level cycle
// `bidding.ts ↔ session.ts` is broken. `legalBidsFor(r, bidsSoFar)` below is the pure rule
// form (the **last bidder's** legal set); `selectors` composes the session form from it.
import { RuleError, nextSeat, type Bid, type PlayerId } from "./types.js";

/** The bids placed so far, as their amounts — the tally the no-total-hits rule reads. */
function sumAmounts(bidsSoFar: readonly Bid[]): number {
  let sum = 0;
  for (const bid of bidsSoFar) sum += bid.amount;
  return sum;
}

/** Every integer bid value in `0..r`, low to high (exported for the selectors' full range). */
export function allBidValues(r: number): number[] {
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

/** The **last bidder's** legal set: `0..r` minus the equalising value (REQ-010 AC3). */
export function legalBidsFor(r: number, bidsSoFar: readonly Bid[]): number[] {
  if (!Number.isInteger(r) || r < 0) {
    throw new RuleError(`the tricks available must be a non-negative integer, got ${r}`);
  }
  const banned = equalisingBid(r, bidsSoFar);
  return allBidValues(r).filter((value) => value !== banned);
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
