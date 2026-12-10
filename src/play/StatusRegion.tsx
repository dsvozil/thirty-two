// The single polite live region (DES-008 / RVW-100): it carries whose turn it is, the
// trick result and (at match end) the summary — one region, so turn and result never
// double-announce.
import type { CSSProperties } from "react";
import { colors } from "../theme";

export interface StatusRegionProps {
  /** Whose turn it is (null once the match is over). */
  readonly turn: string | null;
  /** The last resolved trick's result line (null before the first trick). */
  readonly result: string | null;
  /** The final match summary (only at match end). */
  readonly summary: string | null;
}

const line: CSSProperties = { margin: "0.25rem 0" };

export function StatusRegion({ turn, result, summary }: StatusRegionProps) {
  return (
    <div role="status" style={{ textAlign: "center", color: colors.text, minHeight: "1.5rem" }}>
      {summary !== null && <p style={line}>{summary}</p>}
      {turn !== null && <p style={line}>{turn}</p>}
      {result !== null && <p style={line}>{result}</p>}
    </div>
  );
}
