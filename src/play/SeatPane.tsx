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
import { colors } from "../theme";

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
function paneStyle(tint?: string): CSSProperties {
  return {
    background: tint ?? colors.cardFace,
    border: `1px dashed ${colors.cardBorder}`,
    borderRadius: 9,
    padding: "0.4rem 0.75rem",
    color: colors.text,
    textAlign: "left",
  };
}

/** The seat swatch — the seat tint as a colour cue, paired with the name/tag (DES-026). */
function swatchStyle(tint?: string): CSSProperties {
  return {
    display: "inline-block",
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: tint ?? colors.cardFace,
    border: `1px solid ${colors.cardBorder}`,
    marginRight: 6,
  };
}

/** The tricks colour from the engine's outcome (REQ-007 AC10 / TASK-068). */
function trickColor(outcome: "hit" | "miss" | null | undefined): string {
  return outcome === "hit" ? colors.trickHit : outcome === "miss" ? colors.trickMiss : colors.text;
}

export function SeatPane({
  name,
  tag,
  tint,
  count,
  bid = null,
  tricks = 0,
  outcome = null,
}: SeatPaneProps) {
  return (
    <div className="seat-pane" style={paneStyle(tint)}>
      <div className="seat-pane-name" style={{ fontWeight: 700, display: "flex", alignItems: "center" }}>
        {/* The seat tint + the (Pn) tag are the non-colour/colour cues (DES-026); the accessible
            name of the pane stays the seat name (the hosting section's aria-label). */}
        <span aria-hidden="true" style={swatchStyle(tint)} />
        {tag !== undefined && (
          <span aria-hidden="true" style={{ fontWeight: 600, marginRight: 6 }}>
            {tag}
          </span>
        )}
        {name}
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
