// The bidding step (REQ-010 AC1, REQ-007 AC2): the human's bid controls for a round. It
// offers ONLY the legal values the session selector returned — the equalising value the
// last bidder may not choose is never offered (REQ-010 AC3) — and, when the human bids last,
// a context line explains why a value is missing. View-only: it dispatches `onBid` and
// derives no rule (REQ-007 AC6).
//
// Accessibility (TST-076 / RVW-401/406/502): the step is named by purpose ("Bidding"), it
// receives focus when it opens (mirroring the post-play focus move), Tab is trapped inside
// it while the human bids, and `Esc` is a **no-op** (bidding is required — there is nothing
// to cancel). A "How to play" control (RVW-600/622) keeps the rules reachable mid-bid.
import { useEffect, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { BidVsMax } from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "./BidVsMaxBadge";
import { trapTab } from "./overlay";

export interface BiddingStepProps {
  /** The round's tricks available (r) — the top of the 0..r bid range. */
  readonly tricks: number;
  /** The legal bid values (from the engine's `legalBids` session selector). */
  readonly legalBids: readonly number[];
  /** Whether the human is the round's LAST bidder. */
  readonly isLast: boolean;
  /** The equalising value removed when the human bids last (`null` otherwise). */
  readonly equaliser: number | null;
  /** The running total of the round's bids vs `tricks` (from the `bidVsMax` selector, REQ-010 AC7). */
  readonly bidVsMax: BidVsMax;
  /** Place a bid of `amount`. */
  readonly onBid: (amount: number) => void;
  /** Opens the help overlay from inside the step (RVW-600). */
  readonly onHelp?: (opener: HTMLElement) => void;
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

export function BiddingStep({ tricks, legalBids, isLast, equaliser, bidVsMax, onBid, onHelp }: BiddingStepProps) {
  const sectionRef = useRef<HTMLElement>(null);

  // TST-076 / RVW-502: focus moves INTO the step when it opens, so the step is announced and
  // its controls are nearby. RVW-947: focus lands on the STEP (tabIndex −1), not on "Bid 0" —
  // the first bid control must not be activated/announced as pressed on every mount. Declared
  // to run after the pending-focus effect so this is the settled location.
  useEffect(() => {
    sectionRef.current?.focus();
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
    // Esc is a NO-OP during bidding (TST-076): bidding is required, so there is nothing to
    // cancel — unlike the menu/help overlays, which Esc closes.
    if (event.key === "Escape") return;
    trapTab(event, sectionRef.current);
  }

  // Built as one string (not interpolated JSX) so the context line is a single text node.
  const context =
    isLast && equaliser !== null
      ? `You bid last — the bid that would make the total of all bids equal ${tricks} (the tricks available) is unavailable: ${equaliser} is removed.`
      : null;

  return (
    <section
      ref={sectionRef}
      role="region"
      aria-label="Bidding"
      tabIndex={-1}
      className="bidding-step"
      onKeyDown={handleKeyDown}
      style={{ color: colors.text }}
    >
      {/* REQ-010 AC7 / TASK-060: the bid-vs-max badge — the running total of the round's bids
          against the tricks available, with the +/− sign as the non-colour cue (REQ-103). */}
      <p style={{ margin: "0 0 0.75rem", color: colors.text }}>
        <BidVsMaxBadge bidVsMax={bidVsMax} />{" "}
        <span>of {tricks} cards bid</span>
      </p>
      <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
        <legend style={{ padding: 0, color: colors.text }}>Your bid</legend>
        <div className="bid-options">
          {legalBids.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onBid(value)}
              style={bidButtonStyle}
            >
              Bid {value}
            </button>
          ))}
        </div>
      </fieldset>
      {context !== null && <p style={{ color: colors.text }}>{context}</p>}
      {onHelp !== undefined && (
        <div style={{ marginTop: "0.75rem" }}>
          {/* RVW-600/622: the rules stay reachable while bidding. */}
          <button
            type="button"
            onClick={(event) => onHelp(event.currentTarget)}
            style={bidButtonStyle}
          >
            How to play
          </button>
        </div>
      )}
    </section>
  );
}
