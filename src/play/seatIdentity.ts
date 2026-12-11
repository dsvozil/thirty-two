// The **seat identity mapping** (DES-026 / REQ-014 AC4 / REQ-103) — the SINGLE source of a
// seat's tint, its compact `(Pn)` tag and its display name, all derived from ONE 0-based seat
// index, so the colour and the label can never diverge.
//
// DES-026 is a permanent invariant (the user directive, sprint 8, "mark this down for ever"):
// the seat **colour** and the seat **identifier** both come from the same seat index — a
// component must never pair a colour literal with a name/tag literal. TST-105 asserts, for
// every seat index 1–5, that the colour and the tag/name come from this one mapping (and that
// no source hard-codes a `(Pn)` tag or copies the seat palette).
import type { PlayerId } from "../game";
import { seatColor, seatTextColor } from "../theme";
import { seatName } from "./labels";

/** A seat's identity: its tint, its text-safe colour, its compact tag and its display name —
 * all from one index. */
export interface SeatIdentity {
  /** The seat's light tint (`theme.seatColors`), read from the seat index. */
  readonly color: string;
  /** The seat's text-safe DARKER colour (`theme.seatTextColors`) — the same hue, legible as
   * text (TASK-072), read from the SAME seat index so it cannot diverge from the label. */
  readonly textColor: string;
  /** The compact 1-based seat tag (e.g. the first seat's, then the fifth's), same index. */
  readonly tag: string;
  /** The seat's display name (a chosen name, else "You"/the engine alias). */
  readonly name: string;
}

/** The compact 1-based seat tag — `seatTag(0)` yields the first tag, `seatTag(4)` the fifth. */
export function seatTag(index: number): string {
  return `(P${index + 1})`;
}

/**
 * A seat's identity from ONE index (DES-026): the tint, the tag and the name all read the same
 * `index` — the 0-based position in the table (`session.players`). Pass the SAME index the
 * tint is read from, so colour and label cannot drift apart.
 *
 * @param index the seat's 0-based position in the table.
 * @param player the seat's engine alias (for the name lookup).
 * @param human the human seat (labelled "You").
 * @param names chosen display names per seat (TASK-011), if any.
 */
export function seatIdentity(
  index: number,
  player: PlayerId,
  human: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): SeatIdentity {
  return {
    color: seatColor(index),
    textColor: seatTextColor(index),
    tag: seatTag(index),
    name: seatName(player, human, names),
  };
}

/**
 * The seat-tint reader shared by the local and online views (RVW-926): given the table's seat
 * order, returns `(player) => tint` from the SAME 0-based index {@link seatIdentity} uses, so
 * the tint and the label can never diverge (DES-026).
 */
export function tintFor(players: readonly PlayerId[]): (player: PlayerId) => string {
  return (player) => seatColor(players.indexOf(player));
}
