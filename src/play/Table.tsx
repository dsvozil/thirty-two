// The table: the two cards of the trick in progress (the leader's card and, once the
// follower has answered, the follower's card). Purely presentational — no rule logic.
import type { CSSProperties } from "react";
import type { Card } from "../game";
import { colors } from "../theme";
import { cardLabel } from "./labels";

export interface TableProps {
  /** The trick's leader card (null before any trick). */
  readonly leaderCard: Card | null;
  /** The trick's follower card (null while the follower has not answered). */
  readonly followerCard: Card | null;
}

const cardFace: CSSProperties = {
  width: 64,
  height: 92,
  display: "grid",
  placeItems: "center",
  fontSize: "1.4rem",
  borderRadius: 8,
  border: `1px solid ${colors.cardBorder}`,
  background: colors.cardFace,
  color: colors.text,
};

// The empty slot's `—` is real text, so it keeps `colors.text` (>= 4.5:1). Using the
// border token for it dropped the placeholder to ~3.45:1 (RVW-109).
const empty: CSSProperties = { ...cardFace, color: colors.text };

/**
 * The rendered style of one table card slot. Exported so the contrast test (TST-038) can
 * assert the ACTUAL composed pair (the placeholder's foreground on its surface), not only
 * the isolated hex tokens (RVW-109).
 */
export function tableFaceStyle(isEmpty: boolean): CSSProperties {
  return isEmpty ? empty : cardFace;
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
