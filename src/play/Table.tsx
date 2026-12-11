// The table: the cards played to the trick in progress, in TURN ORDER (DEC-028 / REQ-012) —
// the leader's card first, then each seat around the table. A seat that has not played yet
// shows an empty placeholder. Purely presentational — no rule logic (the order is the engine's
// `plays`; the page derives nothing).
import type { CSSProperties } from "react";
import { type Card, type PlayerId, type TrickPlay } from "../game";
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

export function Table({ plays, players, human, names }: TableProps) {
  const slots: { player: PlayerId | null; card: Card | null }[] = plays.map((play) => ({
    player: play.player,
    card: play.card,
  }));
  for (let i = plays.length; i < players.length; i++) slots.push({ player: null, card: null });

  return (
    <section
      aria-label="Table"
      style={{
        display: "flex",
        gap: "1rem",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "flex-end",
        minHeight: 120,
        background: colors.tableSurface,
        borderRadius: 12,
        margin: "1rem 0",
        padding: "0.5rem",
      }}
    >
      {slots.map((slot, index) => (
        <div key={slot.player ?? `empty-${index}`} style={{ textAlign: "center" }}>
          <div style={{ color: colors.text, fontSize: "0.8rem", minHeight: "1rem" }}>
            {slot.player === null ? "\u00a0" : seatName(slot.player, human, names)}
          </div>
          <span
            style={tableFaceStyle(slot.card === null)}
            aria-label={slot.card === null ? "empty table slot" : undefined}
          >
            {slot.card === null ? "—" : cardLabel(slot.card)}
          </span>
        </div>
      ))}
    </section>
  );
}
