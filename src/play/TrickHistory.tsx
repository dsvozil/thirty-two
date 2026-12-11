// The trick history panel (REQ-013 AC1/AC2, DES-017/DES-028): the finished tricks of the match
// — the cards played (in turn order) and the winner of each. After a trick resolves the table
// clears when the next trick begins and the finished trick lands here (REQ-013 AC1). The list
// is **newest-first** in a **scrollable pane that shows at most five records at once**, with the
// full match history retained (REQ-013 AC2 / DES-028).
//
// View-only: it renders the tricks the session already resolved (the completed rounds plus the
// round in progress) and derives no rule (REQ-007 AC6) — reversing for display is presentation,
// not a rule. The human seat is labelled "You" (RVW-408).
//
// TASK-072 (REQ-013 / REQ-103 / DES-026): every player's name in a line is coloured by that
// player's **seat colour** — the text-safe DARKER variant (`seatIdentity(...).textColor`, from
// the SAME 0-based seat index the points panel uses) — and the player who **won** the trick is
// emphasised with a bold weight. The name stays visible, so colour is never the only cue
// (REQ-103); the suit glyphs stay coloured (TASK-067).
import type { ReactNode } from "react";
import { type PlayerId, type Trick } from "../game";
import { colors } from "../theme";
import { CardLabel } from "./CardLabel";
import { seatIdentity } from "./seatIdentity";
import { seatName } from "./labels";

/** How many finished-trick records the pane shows at once (REQ-013 AC2 / DES-028). */
export const HISTORY_VISIBLE_ROWS = 5;

/** The height of one record line, in px — the pane's window is {@link HISTORY_VISIBLE_ROWS} of them. */
export const HISTORY_ROW_HEIGHT_PX = 28;

export interface TrickHistoryProps {
  /** The finished tricks, in play order (from the session — the view resolves none). */
  readonly tricks: readonly Trick[];
  /** The human seat (labelled "You"). */
  readonly human: PlayerId;
  /** The table's seats, in seat order (DES-026) — the 0-based index each history name's seat
   *  colour is read from (the SAME index the points panel uses). */
  readonly players: readonly PlayerId[];
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
}

/** One finished trick's line, e.g. `You K♥ · Player2 9♥ → You take the trick`. Each player's
 * name is coloured by their seat colour and the trick winner is bold (TASK-072, DES-026); the
 * suit glyphs are coloured (TASK-067 / REQ-103) — the text content is otherwise unchanged. */
export function trickLine(
  trick: Trick,
  human: PlayerId,
  players: readonly PlayerId[],
  names?: Readonly<Record<PlayerId, string>>,
): ReactNode {
  const { plays, winner } = trick;
  const nodes: ReactNode[] = [];
  plays.forEach((play, index) => {
    if (index > 0) nodes.push(" · ");
    // One seat index drives the colour AND the name (DES-026 — the permanent invariant).
    const seatIndex = players.indexOf(play.player);
    const identity = seatIdentity(seatIndex, play.player, human, names);
    const isWinner = winner !== undefined && play.player === winner;
    nodes.push(
      <span
        key={`seat-${index}`}
        className="seat-name"
        data-seat={seatIndex}
        data-seat-color={identity.textColor}
        data-winner={isWinner ? "true" : undefined}
        // The winner is emphasised with a distinct WEIGHT (never colour alone, REQ-103).
        style={{ color: identity.textColor, fontWeight: isWinner ? "bold" : undefined }}
      >
        {identity.name}
      </span>,
    );
    nodes.push(" ");
    nodes.push(<CardLabel key={`card-${index}`} card={play.card} />);
  });
  if (winner !== undefined) {
    const took =
      winner === human ? "You take the trick" : `${seatName(winner, human, names)} takes the trick`;
    nodes.push(` → ${took}`);
  }
  return <>{nodes}</>;
}

export function TrickHistory({ tricks, human, players, names }: TrickHistoryProps) {
  // Newest-first (REQ-013 AC2 / DES-028): a presentation copy — the session's own finished
  // tricks, reversed for display. The view resolves no rule (REQ-007 AC6).
  const newestFirst = [...tricks].reverse();
  return (
    <section aria-label="History" className="trick-history" style={{ color: colors.text }}>
      <h2 style={{ margin: "0 0 0.25rem", fontSize: "1rem" }}>History</h2>
      {newestFirst.length === 0 ? (
        <p style={{ margin: 0, color: colors.text }}>No finished tricks yet.</p>
      ) : (
        // The scrollable pane (REQ-013 AC2 / DES-028): a bounded window showing at most five
        // records at once, so the page does not grow with the history. It is a keyboard-reachable
        // scroll region (tabIndex=0, a labelled `region`) — an overflow container must be
        // focusable to be scrollable without a mouse (REQ-103).
        <div
          role="region"
          aria-label="Trick history, newest first, scrollable"
          tabIndex={0}
          style={{
            overflowY: "auto",
            maxHeight: HISTORY_VISIBLE_ROWS * HISTORY_ROW_HEIGHT_PX,
          }}
        >
          <ol style={{ margin: 0, paddingLeft: "1.25rem" }}>
            {newestFirst.map((trick, index) => (
              <li
                key={index}
                // RVW-946: a MIN height, not a fixed line-height — a record that wraps to two
                // lines grows instead of being clipped, so fewer than five records are never
                // shown by accident.
                style={{
                  color: colors.text,
                  minHeight: HISTORY_ROW_HEIGHT_PX,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {trickLine(trick, human, players, names)}
              </li>
            ))}
          </ol>
        </div>
      )}
      {/* RVW-946: a visible hint that the pane holds MORE than the five records it shows, so a
          reader knows to scroll for older tricks. */}
      {newestFirst.length > HISTORY_VISIBLE_ROWS && (
        <p
          className="history-scroll-hint"
          style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: colors.text }}
        >
          Scroll for older tricks.
        </p>
      )}
    </section>
  );
}
