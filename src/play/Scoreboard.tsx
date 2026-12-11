// The scoreboard: a real <table> with an accessible name and one row per seat (DEC-028 /
// REQ-012). The human seat is labelled "You", every bot seat by its alias (RVW-408). It shows
// the per-round winners (R1..R3) and the running trick tally. Values come from the engine's
// scored rounds and the session's `tricksWon` selector — the page holds no scoring logic.
import type { CSSProperties } from "react";
import type { PlayerId, Round } from "../game";
import { colors } from "../theme";
import { seatName } from "./labels";

export interface ScoreboardProps {
  /** The table's seats, in seat order — one row each. */
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  /** The completed rounds (in order); unplayed rounds render as `–`. */
  readonly rounds: readonly Round[];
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

/** The round cell for one seat: `1` won, `0` lost, `½` drawn, `–` not played yet. */
function roundCell(rounds: readonly Round[], player: PlayerId, number: 1 | 2 | 3): string {
  const round = rounds.find((candidate) => candidate.number === number);
  if (round === undefined) return "–";
  if (round.winner === "draw") return "½";
  return round.winner === player ? "1" : "0";
}

export function Scoreboard({ players, human, rounds, tricksWon }: ScoreboardProps) {
  return (
    <table aria-label="Scoreboard" style={{ width: "100%", borderCollapse: "collapse", marginTop: "1rem" }}>
      <thead>
        <tr>
          <th scope="col" style={cell(true)}>
            Player
          </th>
          <th scope="col" style={cell(true)}>
            R1
          </th>
          <th scope="col" style={cell(true)}>
            R2
          </th>
          <th scope="col" style={cell(true)}>
            R3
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
            <td style={cell(false)}>{roundCell(rounds, player, 1)}</td>
            <td style={cell(false)}>{roundCell(rounds, player, 2)}</td>
            <td style={cell(false)}>{roundCell(rounds, player, 3)}</td>
            <td style={cell(false)}>{tricksWon[player] ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
