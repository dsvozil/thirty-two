// The single polite live region (DES-008 / RVW-100): it carries whose turn it is, the
// trick result and (at match end) the summary — one region, so turn and result never
// double-announce.
import type { CSSProperties, Ref } from "react";
import { colors } from "../theme";
import { SuitText } from "./CardLabel";

export interface StatusRegionProps {
  /** The round number (1..3). */
  readonly round: number;
  /** The number of rounds in a match (3). */
  readonly rounds: number;
  /** Whose turn it is (null once the match is over). */
  readonly turn: string | null;
  /** The latest bid announced this round (null before the first bid — REQ-010 AC1). */
  readonly bid?: string | null;
  /** The last resolved trick's result line (null before the first trick). */
  readonly result: string | null;
  /** The final match summary (only at match end). */
  readonly summary: string | null;
  /** Optional ref to the region — the focus target after a play (RVW-115). */
  readonly regionRef?: Ref<HTMLDivElement>;
}

const line: CSSProperties = { margin: "0.25rem 0" };

// TASK-071 (REQ-007 / REQ-103): the turn, bid and result lines are redundant in the VISIBLE
// UI — the header carries the round and trick, the bidding step shows the bids, and the
// trick-result overlay shows the winner + points. They must stay in the DOM, though: the single
// `role="status"` live region still ANNOUNCES them for screen readers (REQ-103). So they are
// visually hidden with the standard sr-only clip pattern (never `display:none`, which would
// remove them from the accessibility tree and regress the announcements).
const srOnly: CSSProperties = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export function StatusRegion({
  round,
  rounds,
  turn,
  bid = null,
  result,
  summary,
  regionRef,
}: StatusRegionProps) {
  return (
    <div
      ref={regionRef}
      role="status"
      className="status-region"
      // RVW-132: not atomic — the previous trick's result must not re-announce on every turn
      // change; only the node that actually changed is read out.
      aria-atomic="false"
      tabIndex={-1}
      style={{ color: colors.text, minHeight: "1.5rem" }}
    >
      <p style={line}>{`Round ${round} of ${rounds}`}</p>
      {summary !== null && <p style={line}>{summary}</p>}
      {turn !== null && <p style={srOnly}>{turn}</p>}
      {bid !== null && <p style={srOnly}>{bid}</p>}
      {/* TASK-067 / REQ-103: the winning card's suit glyph is coloured (♥/♦ red, ♣/♠ dark);
          the glyph stays the non-colour cue and the line's text is unchanged.
          TASK-071: the result line is sr-only — announced by the live region, not shown. */}
      {result !== null && (
        <p style={srOnly}>
          <SuitText>{result}</SuitText>
        </p>
      )}
    </div>
  );
}
