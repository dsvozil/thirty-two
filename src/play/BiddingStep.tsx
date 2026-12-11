// The bidding step (REQ-010 AC1, REQ-007 AC2): the human's bid controls for a round. It
// offers ONLY the legal values the session selector returned — the equalising value the
// last bidder may not choose is never offered (REQ-010 AC3) — and, when the human bids last,
// a context line explains why a value is missing. View-only: it dispatches `onBid` and
// derives no rule (REQ-007 AC6).
import type { CSSProperties } from "react";
import { colors } from "../theme";

export interface BiddingStepProps {
  /** The round's tricks available (r) — the top of the 0..r bid range. */
  readonly tricks: number;
  /** The legal bid values (from the engine's `legalBids` session selector). */
  readonly legalBids: readonly number[];
  /** Whether the human is the round's LAST bidder. */
  readonly isLast: boolean;
  /** The equalising value removed when the human bids last (`null` otherwise). */
  readonly equaliser: number | null;
  /** Place a bid of `amount`. */
  readonly onBid: (amount: number) => void;
}

const bidButtonStyle: CSSProperties = {
  minWidth: 44,
  minHeight: 44,
  padding: "0.5rem 0.9rem",
  cursor: "pointer",
  font: "inherit",
  color: colors.text,
  background: colors.cardFace,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: colors.cardBorder,
  borderRadius: 8,
};

export function BiddingStep({ tricks, legalBids, isLast, equaliser, onBid }: BiddingStepProps) {
  // Built as one string (not interpolated JSX) so the context line is a single text node.
  const context =
    isLast && equaliser !== null
      ? `You bid last — the bid that would make the total of all bids equal ${tricks} (the tricks available) is unavailable: ${equaliser} is removed.`
      : null;

  return (
    <section aria-label="Bidding" style={{ margin: "1rem 0", color: colors.text }}>
      <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
        <legend style={{ padding: 0, color: colors.text }}>Your bid</legend>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
          {legalBids.map((value) => (
            <button key={value} type="button" onClick={() => onBid(value)} style={bidButtonStyle}>
              Bid {value}
            </button>
          ))}
        </div>
      </fieldset>
      {context !== null && <p style={{ color: colors.text }}>{context}</p>}
    </section>
  );
}
