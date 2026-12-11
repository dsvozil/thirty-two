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
      {turn !== null && <p style={line}>{turn}</p>}
      {bid !== null && <p style={line}>{bid}</p>}
      {/* TASK-067 / REQ-103: the winning card's suit glyph is coloured (♥/♦ red, ♣/♠ dark);
          the glyph stays the non-colour cue and the line's text is unchanged. */}
      {result !== null && (
        <p style={line}>
          <SuitText>{result}</SuitText>
        </p>
      )}
    </div>
  );
}
