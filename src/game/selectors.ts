// Session-scoped bidding selectors (RVW-501 / RVW-504 / RVW-562).
//
// These are the pure read helpers the view consumes for the round's bidding, so the page
// never re-derives a rule (REQ-007 AC6):
//
//   * `legalBids(session)` — the human's legal bid values for the current round: the full
//     `0..r` unless the human is the round's LAST bidder, in which case the equalising value
//     is removed (REQ-010 AC3). It keeps the overloaded rule form `legalBids(r, bidsSoFar)`;
//   * `biddingContext(session)` — `{ isLast, equaliser }`: whether the human bids last
//     (derived from the **bidding order**, not a bid count — RVW-504) and the equalising
//     value removed in that case (`null` otherwise).
//
// They live OUTSIDE `bidding.ts` (RVW-562) so that module stays a pure leaf that never
// imports `MatchSession`, breaking the old `bidding.ts ↔ session.ts` type cycle.
import type { Bid } from "./types.js";
import { allBidValues, biddingOrder, equalisingBid, legalBidsFor } from "./bidding.js";
import { roundSize, type MatchSession } from "./session.js";

/** The round's bidding context for the human seat (RVW-501: the view reads this verbatim). */
export interface BiddingContext {
  /** True when the human is the round's LAST bidder (the leader bids last, REQ-010 AC2). */
  readonly isLast: boolean;
  /** The equalising value removed when the human bids last (`null` otherwise). */
  readonly equaliser: number | null;
}

/**
 * The human's bidding context for the session's current round (RVW-501 / RVW-504): whether
 * the human bids last and, if so, the equalising value the no-total-hits rule removes.
 *
 * `isLast` is derived from the **bidding order** (`biddingOrder` always ends with the round's
 * leader), NOT from `bids.length`, which is only correct while the human is still pending
 * (RVW-504).
 */
export function biddingContext(session: MatchSession): BiddingContext {
  const order = biddingOrder(session.roundFirstLeader, session.players);
  const isLast = order[order.length - 1] === session.human;
  return { isLast, equaliser: isLast ? equalisingBid(roundSize(session), session.bids) : null };
}

/**
 * The legal bid values. Two forms (REQ-010 AC3 / REQ-007 AC6):
 *
 * - `legalBids(session)` — the human's values for the session's current round: the full
 *   `0..r` unless the human is the round's last bidder, in which case the equalising value is
 *   removed. The view calls this and never offers the equalising value itself;
 * - `legalBids(r, bidsSoFar)` — the **last bidder's** set: `0..r` minus the value that would
 *   make the total equal `r` (the pure rule form, delegating to `bidding.ts`).
 */
export function legalBids(session: MatchSession): number[];
export function legalBids(r: number, bidsSoFar: readonly Bid[]): number[];
export function legalBids(a: MatchSession | number, bidsSoFar?: readonly Bid[]): number[] {
  if (typeof a === "number") return legalBidsFor(a, bidsSoFar ?? []);
  const r = roundSize(a);
  return biddingContext(a).isLast ? legalBidsFor(r, a.bids) : allBidValues(r);
}

/**
 * The **running total of the current round's bids** against the round's cards *r* (REQ-010
 * AC7 / TASK-060) — the single home of the bid-vs-max computation, so the view renders the
 * badge without re-deriving anything (REQ-007 AC6).
 *
 * `direction` is `"below"` when the total is under *r*, `"above"` when over, and `"equal"`
 * when level. The equal case is **unreachable once every bid is in** (the no-total-hits rule,
 * REQ-010 AC3); it can only appear transiently mid-bidding while bids are still being placed.
 * `gap` is the absolute distance from *r*.
 */
export interface BidVsMax {
  /** The sum of the bids placed so far this round. */
  readonly total: number;
  /** The round's cards *r* (the tricks available) — the comparison top. */
  readonly max: number;
  /** The absolute gap between the total and *r* (`|max − total|`). */
  readonly gap: number;
  /** The total's position relative to *r*. */
  readonly direction: "below" | "above" | "equal";
}

/** The bid-vs-max computation from a raw bid list and *r* (the pure form the online room/projection reuses). */
export function bidVsMaxFromBids(bids: readonly Bid[], max: number): BidVsMax {
  let total = 0;
  for (const entry of bids) total += entry.amount;
  const direction = total < max ? "below" : total > max ? "above" : "equal";
  return { total, max, gap: Math.abs(max - total), direction };
}

/** The human's/round's bid-vs-max indicator for the session's current round (REQ-010 AC7). */
export function bidVsMax(session: MatchSession): BidVsMax {
  return bidVsMaxFromBids(session.bids, roundSize(session));
}
