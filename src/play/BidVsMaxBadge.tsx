// The bid-vs-max badge (REQ-010 AC7 / TASK-060) — the running total of the current round's
// bids against its cards *r*. A blue "+gap" badge when the total is BELOW *r*, a red "−gap"
// badge when ABOVE (the equal case is unreachable once bidding completes — the no-total-hits
// rule, REQ-010 AC3). The SIGN (+/−) is the non-colour cue (REQ-103), and the accessible name
// spells out the total, *r* and the direction so colour is never the only signal.
//
// View-only (REQ-007 AC6): it renders the `BidVsMax` a game selector already computed, and
// derives no rule of its own.
import type { CSSProperties } from "react";
import type { BidVsMax } from "../game";
import { colors } from "../theme";

const baseStyle: CSSProperties = {
  display: "inline-block",
  minWidth: 28,
  textAlign: "center",
  fontWeight: 700,
  borderRadius: 6,
  padding: "2px 9px",
  fontVariantNumeric: "tabular-nums",
};

/** The colour + sign for a direction — blue "+" below, red "−" above (REQ-010 AC7). */
function styleFor(direction: BidVsMax["direction"]): CSSProperties {
  if (direction === "below") {
    return {
      ...baseStyle,
      background: colors.bidBelowSurface,
      color: colors.bidBelowText,
      border: `1px solid ${colors.bidBelowText}`,
    };
  }
  if (direction === "above") {
    return {
      ...baseStyle,
      background: colors.bidAboveSurface,
      color: colors.bidAboveText,
      border: `1px solid ${colors.bidAboveText}`,
    };
  }
  // "equal" — unreachable once bidding completes (no-total-hits, REQ-010 AC3); rendered
  // neutrally for the transient mid-bidding state so the badge never crashes.
  return {
    ...baseStyle,
    background: colors.tableSurface,
    color: colors.text,
    border: `1px solid ${colors.cardBorder}`,
  };
}

/** The visible sign (the non-colour cue, REQ-103) and the plain-language direction. */
function cues(direction: BidVsMax["direction"]): { sign: string; word: string } {
  if (direction === "below") return { sign: "+", word: "below" };
  if (direction === "above") return { sign: "−", word: "above" };
  return { sign: "=", word: "level with" };
}

export interface BidVsMaxBadgeProps {
  /** The running total vs *r*, computed by the `bidVsMax` session selector. */
  readonly bidVsMax: BidVsMax;
}

export default function BidVsMaxBadge({ bidVsMax }: BidVsMaxBadgeProps) {
  const { total, max, gap, direction } = bidVsMax;
  const { sign, word } = cues(direction);
  const label = `Bids total ${total} of ${max}: ${gap} ${word} the round's tricks`;
  return (
    <span role="img" aria-label={label} className={`bid-vs-max ${direction}`} style={styleFor(direction)}>
      {`${sign}${gap}`}
    </span>
  );
}
