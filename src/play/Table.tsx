// The table: the two cards of the trick in progress (the leader's card and, once the
// follower has answered, the follower's card). Purely presentational — no rule logic.
import type { CSSProperties } from "react";
import type { Card } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel } from "./labels";

export interface TableProps {
  /** The trick's leader card (null before any trick). */
  readonly leaderCard: Card | null;
  /** The trick's follower card (null while the follower has not answered). */
  readonly followerCard: Card | null;
}

const face: CSSProperties = { ...cardFace, background: colors.cardFace };

// The empty slot's `—` is real text, so it keeps `colors.text` (>= 4.5:1). Using the
// border token for it dropped the placeholder to ~3.45:1 (RVW-109).
const empty: CSSProperties = { ...face, color: colors.text };

/**
 * The rendered style of one table card slot. Exported so the contrast test (TST-038) can
 * assert the ACTUAL composed pair (the placeholder's foreground on its surface), not only
 * the isolated hex tokens (RVW-109).
 */
export function tableFaceStyle(isEmpty: boolean): CSSProperties {
  return isEmpty ? empty : face;
}

export function Table({ leaderCard, followerCard }: TableProps) {
  return (
    <section
      aria-label="Table"
      style={{
        display: "flex",
        gap: "2rem",
        justifyContent: "center",
        alignItems: "center",
        minHeight: 120,
        background: colors.tableSurface,
        borderRadius: 12,
        margin: "1rem 0",
      }}
    >
      <span style={tableFaceStyle(leaderCard === null)}>
        {leaderCard === null ? "—" : cardLabel(leaderCard)}
      </span>
      <span style={{ color: colors.text }}>vs</span>
      <span style={tableFaceStyle(followerCard === null)}>
        {followerCard === null ? "—" : cardLabel(followerCard)}
      </span>
    </section>
  );
}
