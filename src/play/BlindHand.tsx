// The blind-round stand-in for the viewer's OWN hand (REQ-020 / DES-025 / TASK-076).
//
// In round 1 and the final round the viewer's own cards are HIDDEN while bidding, so the
// playable `PlayerHand` cannot render. TASK-076: the viewer's OWN seat pane — the SAME shared
// `SeatPane` the opponents' hidden hands use (TASK-075) — is shown anyway, so the per-seat
// bid/tricks overview is present in EVERY round, INCLUDING the blind ones, next to the
// face-up reveal (never instead of it). The pane's background is the seat's own tint
// (SeatPane / DES-026), and it stays a LIVE indicator (TASK-068: neutral until the round is
// scored — it never implies the +10 bonus).
//
// Shared by the local play page (`PlayPage`) and the online view (`OnlineMatch`) so the two
// stay at parity (REQ-016 AC6), with the blind-round note underneath.
import type { CSSProperties } from "react";
import { colors } from "../theme";
import { SeatPane } from "./SeatPane";

export interface BlindHandProps {
  /** The viewer's own seat display name (REQ-007 AC10). */
  readonly name: string;
  /** The seat's compact `(Pn)` tag (DES-026) — a non-colour companion to the tint. */
  readonly tag?: string;
  /** The seat's light tint (DES-026) — the pane's background and swatch colour. */
  readonly tint?: string;
  /** The viewer's card count (its own hand is hidden, so the count is informative). */
  readonly count?: number;
  /** The seat's current-round bid — the pane's blue value (`null` before it has bid). */
  readonly bid?: number | null;
  /** The seat's current-round tricks — green on a hit, red on a miss, neutral otherwise. */
  readonly tricks?: number;
  /** Whether this seat is currently expected to act. */
  readonly isActive?: boolean;
  /** Whether this seat opened the current round. */
  readonly isRoundLeader?: boolean;
  /** Whether this seat leads the current round. */
  readonly isLeader?: boolean;
  /** The engine's outcome (`RoundResult.outcome`); null while the round is UNSCORED (TASK-068). */
  readonly outcome?: "hit" | "miss" | null;
}

/** The pane sits on its own centred row above the note (mirrors the hand panel's `.hand-status`). */
const paneRowStyle: CSSProperties = { display: "flex", justifyContent: "center" };

/** The blind-round note that stands in for the player's (hidden) playable hand (TASK-050/052). */
const noteStyle: CSSProperties = {
  color: colors.text,
  textAlign: "center",
  fontStyle: "italic",
  minHeight: 92,
  display: "grid",
  placeItems: "center",
  margin: "0.5rem 0 1rem",
};

export function BlindHand({
  name,
  tag,
  tint,
  count,
  bid = null,
  tricks = 0,
  outcome = null,
  isActive = false,
  isRoundLeader = false,
  isLeader = false,
}: BlindHandProps) {
  return (
    <div className="blind-hand">
      {/* TASK-076: the viewer's own seat pane, in a blind round too. */}
      <div className="hand-status" style={paneRowStyle}>
        <SeatPane
          name={name}
          tag={tag}
          tint={tint}
          count={count}
          bid={bid}
          tricks={tricks}
          outcome={outcome}
          isActive={isActive}
          isRoundLeader={isRoundLeader}
          isLeader={isLeader}
        />
      </div>
      <p role="note" style={noteStyle}>
        Blind round — your own hand is hidden; the opponents' hands are shown above.
      </p>
    </div>
  );
}
