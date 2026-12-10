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

const empty: CSSProperties = { ...cardFace, color: colors.cardBorder };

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
      <span style={leaderCard === null ? empty : cardFace}>
        {leaderCard === null ? "—" : cardLabel(leaderCard)}
      </span>
      <span style={{ color: colors.text }}>vs</span>
      <span style={followerCard === null ? empty : cardFace}>
        {followerCard === null ? "—" : cardLabel(followerCard)}
      </span>
    </section>
  );
}
