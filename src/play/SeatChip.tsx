// The shared seat chip (DES-026 / REQ-014 AC4 / REQ-103 / RVW-944): the colour **swatch** and
// the non-colour cues — the compact `(Pn)` tag and the seat name — all read from ONE
// `seatIdentity` (one 0-based seat index), so a colour can never be paired with a wrong label.
//
// It is consumed by the points panel (`Scoreboard`) and the trick-result overlay, replacing the
// two hand-rolled copies; the overlay previously bypassed the `seatIdentity` mapping entirely.
// The swatch is decorative for AT (the tag + name carry the identity), and the name is wrapped
// in the `pname` class so the phone breakpoint can hide it (REQ-018 AC3 / RVW-939).
import type { CSSProperties } from "react";
import type { PlayerId } from "../game";
import { colors } from "../theme";
import { seatIdentity } from "./seatIdentity";

export interface SeatChipProps {
  /** The seat's 0-based position in the table (drives BOTH the swatch and the tag/name). */
  readonly index: number;
  /** The seat's engine alias. */
  readonly player: PlayerId;
  /** The human seat (labelled "You"). */
  readonly human: PlayerId;
  /** Chosen display names per seat (TASK-011), if any. */
  readonly names?: Readonly<Record<PlayerId, string>>;
  /** Render the compact `(Pn)` tag beside the swatch (default true). */
  readonly withTag?: boolean;
  /** The class applied to the name span — `pname` hides it at phone width (REQ-018 AC3). */
  readonly nameClassName?: string;
}

/** The seat swatch: a small colour square paired with the tag/name (DES-026). */
function swatchStyle(tint: string): CSSProperties {
  return {
    display: "inline-block",
    width: 12,
    height: 12,
    borderRadius: 3,
    border: `1px solid ${colors.cardBorder}`,
    background: tint,
    marginRight: 6,
    verticalAlign: "-1px",
  };
}

/**
 * The seat swatch (RVW-1022) — the ONE seat-swatch style, exported so the compact pane
 * (`SeatPane`) and the seat chip (`SeatChip`) render the identical element instead of two
 * hand-rolled copies. Decorative for AT (the tag/name carry the identity — DES-026).
 */
export function SeatSwatch({ tint }: { readonly tint: string }) {
  return <span aria-hidden="true" className="seat-swatch" style={swatchStyle(tint)} />;
}

export function SeatChip({
  index,
  player,
  human,
  names,
  withTag = false,
  nameClassName,
}: SeatChipProps) {
  // One seat index drives the swatch AND the tag/name (DES-026 — the permanent invariant).
  const identity = seatIdentity(index, player, human, names);
  return (
    <>
      <SeatSwatch tint={identity.color} />
      {withTag && (
        <span aria-hidden="true" className="seat-tag" style={{ fontWeight: 600, marginRight: 6 }}>
          {identity.tag}
        </span>
      )}
      <span className={nameClassName}>{identity.name}</span>
    </>
  );
}

export default SeatChip;
