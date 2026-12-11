// The trick history panel (REQ-013 AC1/AC2, DES-017): the finished tricks of the match, in
// order — the cards played (in turn order) and the winner of each. After a trick resolves the
// table clears when the next trick begins and the finished trick lands here (REQ-013 AC1).
//
// View-only: it renders the tricks the session already resolved (the completed rounds plus the
// round in progress) and derives no rule (REQ-007 AC6). The human seat is labelled "You"
// (RVW-408).
import { type PlayerId, type Trick } from "../game";
import { colors } from "../theme";
import { cardLabel, seatName } from "./labels";

export interface TrickHistoryProps {
  /** The finished tricks, in play order (from the session — the view resolves none). */
  readonly tricks: readonly Trick[];
  /** The human seat (labelled "You"). */
  readonly human: PlayerId;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
}

/** One finished trick's line, e.g. `You K♥ · Player2 9♥ → You take the trick`. */
export function trickLine(
  trick: Trick,
  human: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string {
  const { plays, winner } = trick;
  const played = plays
    .map((play) => `${seatName(play.player, human, names)} ${cardLabel(play.card)}`)
    .join(" · ");
  if (winner === undefined) return played;
  const took =
    winner === human ? "You take the trick" : `${seatName(winner, human, names)} takes the trick`;
  return `${played} → ${took}`;
}

export function TrickHistory({ tricks, human, names }: TrickHistoryProps) {
  return (
    <section aria-label="History" className="trick-history" style={{ color: colors.text }}>
      <h2 style={{ margin: "0 0 0.25rem", fontSize: "1rem" }}>History</h2>
      {tricks.length === 0 ? (
        <p style={{ margin: 0, color: colors.text }}>No finished tricks yet.</p>
      ) : (
        <ol style={{ margin: 0, paddingLeft: "1.25rem" }}>
          {tricks.map((trick, index) => (
            <li key={index} style={{ color: colors.text }}>
              {trickLine(trick, human, names)}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
