// The compact **seat pane** (REQ-007 AC10 / DES-026 / REQ-103) — the shared "seat identity + bid +
// tricks" block. It is shown for a hand HIDDEN from the viewer (the opponents, via `BotHand`) and,
// since TASK-075, for the **human's own** hand panel (via `PlayerHand`): one component keeps both
// displays identical, so the blue bid and the green/red/neutral tricks can never drift apart.
//
// REQ-103: the seat tint (the swatch) is always paired with the seat NAME and, when given, its
// compact `(Pn)` tag — the colour is never the only cue. The bid value is the pane's blue
// (`colors.bid`); the tricks value is GREEN on a hit and RED on a miss.
//
// TASK-068: that colour comes from the engine's `outcome` (a `RoundResult.outcome`), which is
// `null` until the round is SCORED — so the live indicator stays NEUTRAL mid-round and never
// implies the +10 bonus (that stays gated to the round's completion on the sumup overlay).
import type { CSSProperties } from "react";
import { colors, trickColor } from "../theme";
import { SeatSwatch } from "./SeatChip";

export interface SeatPaneProps {
  /** The seat's display name shown in the pane (REQ-007 AC10). */
  readonly name: string;
  /** The seat's compact `(Pn)` tag (DES-026) — a non-colour companion to the swatch. */
  readonly tag?: string;
  /** The seat's light tint — the swatch's colour. */
  readonly tint?: string;
  /** The seat's card count. Omitted for the human's own (visible) hand, where the cards show it. */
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
  /**
   * The engine's outcome for the seat (`RoundResult.outcome`): `"hit"` -> green, `"miss"` -> red,
   * `null`/omitted -> neutral (TASK-068 — no premature colour while the round is unscored).
   */
  readonly outcome?: "hit" | "miss" | null;
}

/**
 * The compact pane (TASK-076): its **background is the seat's own tint** (DES-026 — the SAME
 * seat index that drives the swatch and the name), so each seat's pane is identifiable at a
 * glance. The tint is PALE, so the pane's text colours are the un-changed tokens; TST-038
 * asserts the name (`colors.text`), the bid (`colors.bid`) and the tricks
 * (`colors.trickHit`/`colors.trickMiss`) each clear 4.5:1 on every seat tint (REQ-103). The
 * fallback (no tint) stays the white card face.
 */
function paneStyle(tint?: string, isActive = false): CSSProperties {
  return {
    background: tint ?? colors.cardFace,
    border: `1px dashed ${colors.cardBorder}`,
    borderRadius: 9,
    padding: "0.4rem 0.75rem",
    color: colors.text,
    textAlign: "left",
    ...(isActive ? { outlineColor: colors.selectionRing } : {}),
  };
}

/** The seat swatch is shared with `SeatChip` (RVW-1022) — one seat-swatch style, no local copy. */

export function SeatPane({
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
}: SeatPaneProps) {
  return (
    <div
      className="seat-pane"
      data-active={isActive ? "true" : "false"}
      style={paneStyle(tint, isActive)}
    >
      <div className="seat-pane-name" style={{ fontWeight: 700, display: "flex", alignItems: "center" }}>
        {/* The seat tint + the (Pn) tag are the non-colour/colour cues (DES-026); the accessible
            name of the pane stays the seat name (the hosting section's aria-label).
            RVW-1022: the swatch is the SHARED `SeatSwatch` (`SeatChip`), so there is one
            seat-swatch style — never a second hand-rolled copy. */}
        <SeatSwatch tint={tint ?? colors.cardFace} />
        {tag !== undefined && (
          <span aria-hidden="true" style={{ fontWeight: 600, marginRight: 6 }}>
            {tag}
          </span>
        )}
        {name}
        {isRoundLeader && (
          <span className="seat-pane-round-leader" role="img" aria-label="Round leader" />
        {isLeader && (
          <span
            role="img"
            aria-label="Round leader"
            style={{
              width: "0.6rem",
              height: "0.6rem",
              flex: "0 0 0.6rem",
              borderRadius: "50%",
              background: colors.roundLeader,
              border: `1px solid ${colors.text}`,
              boxSizing: "border-box",
            }}
          />
        )}
        {isActive && <span className="seat-pane-turn">Acting</span>}
      </div>
      <div className="seat-pane-line" style={{ fontSize: "0.85rem", marginTop: 3 }}>
        {count !== undefined && (
          <>
            <span data-pane="count">
              {count} {count === 1 ? "card" : "cards"}
            </span>
            <span aria-hidden="true"> · </span>
          </>
        )}
        <span data-pane="bid" style={{ color: colors.bid, fontWeight: 700 }}>
          bid {bid ?? "—"}
        </span>
        <span aria-hidden="true"> · </span>
        <span data-pane="tricks" style={{ color: trickColor(outcome), fontWeight: 700 }}>
          {tricks} {tricks === 1 ? "trick" : "tricks"}
        </span>
      </div>
    </div>
  );
}
