// The scoreboard: a real <table> with an accessible name and one row per seat (DEC-028 /
// REQ-012). The human seat is labelled "You", every bot seat by its alias (RVW-408).
//
// Sprint 5 (TASK-007 / REQ-011): the round-winner columns (R1..R3) are gone — the points
// model replaces the round winners. This is the **minimal** points display of TASK-007; the
// full points panel (predicted tricks, tricks on demand) is TASK-027 (REQ-014). Values come
// from the engine's points and trick tallies — the page holds no scoring logic.
import type { CSSProperties } from "react";
import type { PlayerId } from "../game";
import { colors } from "../theme";
import { seatName } from "./labels";

export interface ScoreboardProps {
  /** The table's seats, in seat order — one row each. */
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  /** The running points per seat (the session's `scoredPoints` selector) — REQ-011. */
  readonly points: Readonly<Record<PlayerId, number>>;
  /** The live trick tally per seat (the session's `tricksWon` selector). */
  readonly tricksWon: Readonly<Record<PlayerId, number>>;
}

function cell(head: boolean): CSSProperties {
  return {
    border: `1px solid ${colors.cardBorder}`,
    padding: "0.4rem 0.6rem",
    textAlign: head ? "center" : "left",
    color: colors.text,
  };
}

export function Scoreboard({ players, human, points, tricksWon }: ScoreboardProps) {
  return (
    <table aria-label="Scoreboard" style={{ width: "100%", borderCollapse: "collapse", marginTop: "1rem" }}>
      <thead>
        <tr>
          <th scope="col" style={cell(true)}>
            Player
          </th>
          <th scope="col" style={cell(true)}>
            Points
          </th>
          <th scope="col" style={cell(true)}>
            Tricks
          </th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => (
          <tr key={player}>
            <th scope="row" style={cell(true)}>
              {seatName(player, human)}
            </th>
            <td style={cell(false)}>{points[player] ?? 0}</td>
            <td style={cell(false)}>{tricksWon[player] ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
