// The table: the cards played to the trick in progress, in TURN ORDER (DEC-028 / REQ-012) —
// the leader's card first, then each seat around the table. A seat that has not played yet
// shows an empty placeholder. Purely presentational — no rule logic (the order is the engine's
// `plays`; the page derives nothing).
import type { CSSProperties } from "react";
import { type Card, type PlayerId, type Suit, type TrickPlay } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel, seatName } from "./labels";

export interface TableProps {
  /** The cards played to the open/just-resolved trick, in turn order (empty before a trick). */
  readonly plays: readonly TrickPlay[];
  /** The table's seats — used to render an empty placeholder for each seat that has not played. */
  readonly players: readonly PlayerId[];
  /** The human seat (labelled "You" on the table). */
  readonly human: PlayerId;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
  /** The seat tint (TASK-051) — colours a played card by the seat that played it. */
  readonly tintFor?: (player: PlayerId) => string;
}

/**
 * The rendered style of one table card slot. Exported so the contrast test (TST-038) can
 * assert the ACTUAL composed pair (the placeholder's foreground on its surface), not only the
 * isolated hex tokens (RVW-109). TASK-051: a played card wears the player's tint; the `—`
 * placeholder of an empty slot keeps the neutral card face. TASK-061: a played card's label
 * colour is the suit's (hearts/diamonds red). RVW-943: `suit` is OPTIONAL — an empty slot passes
 * none and keeps the dark text colour (no real suit is used as a "no suit" sentinel).
 */
export function tableFaceStyle(isEmpty: boolean, tint?: string, suit?: Suit): CSSProperties {
  const box: CSSProperties = {
    ...cardFace(suit),
    background: isEmpty ? colors.cardFace : tint ?? colors.cardFace,
  };
  return isEmpty ? { ...box, color: colors.text } : box;
}

export function Table({ plays, players, human, names, tintFor }: TableProps) {
  const slots: { player: PlayerId | null; card: Card | null }[] = plays.map((play) => ({
    player: play.player,
    card: play.card,
  }));
  for (let i = plays.length; i < players.length; i++) slots.push({ player: null, card: null });

  return (
    <section aria-label="Table" className="game-table" style={{ background: colors.tableSurface }}>
      {slots.map((slot, index) => (
        <div key={slot.player ?? `empty-${index}`} style={{ textAlign: "center" }}>
          <div style={{ color: colors.text, fontSize: "0.8rem", minHeight: "1rem" }}>
            {slot.player === null ? "\u00a0" : seatName(slot.player, human, names)}
          </div>
          <span
            style={tableFaceStyle(slot.card === null, slot.player ? tintFor?.(slot.player) : undefined, slot.card?.suit)}
            aria-label={slot.card === null ? "empty table slot" : undefined}
          >
            {slot.card === null ? "—" : cardLabel(slot.card)}
          </span>
        </div>
      ))}
    </section>
  );
}
