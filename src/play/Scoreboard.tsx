// The scoreboard: a real <table> with an accessible name, `You`/`Bot` as row headers
// (RVW-102) and a `Tricks` column. Values come from the engine's scored rounds — the page
// holds no scoring logic.
import type { CSSProperties } from "react";
import type { PlayerId, Round } from "../game";
import { colors } from "../theme";

export interface ScoreboardProps {
  readonly human: PlayerId;
  readonly bot: PlayerId;
  /** The completed rounds (in order); unplayed rounds render as `–`. */
  readonly rounds: readonly Round[];
  readonly tricksHuman: number;
  readonly tricksBot: number;
}

function cell(head: boolean): CSSProperties {
  return {
    border: `1px solid ${colors.cardBorder}`,
    padding: "0.4rem 0.6rem",
    textAlign: head ? "center" : "left",
    color: colors.text,
  };
}

/** The round cell for one side: `1` won, `0` lost, `½` drawn, `–` not played yet. */
function roundCell(rounds: readonly Round[], player: PlayerId, number: 1 | 2 | 3): string {
  const round = rounds.find((candidate) => candidate.number === number);
  if (round === undefined) return "–";
  if (round.winner === "draw") return "½";
  return round.winner === player ? "1" : "0";
}

export function Scoreboard({ human, bot, rounds, tricksHuman, tricksBot }: ScoreboardProps) {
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
        <tr>
          <th scope="row" style={cell(true)}>
            You
          </th>
          <td style={cell(false)}>{roundCell(rounds, human, 1)}</td>
          <td style={cell(false)}>{roundCell(rounds, human, 2)}</td>
          <td style={cell(false)}>{roundCell(rounds, human, 3)}</td>
          <td style={cell(false)}>{tricksHuman}</td>
        </tr>
        <tr>
          <th scope="row" style={cell(true)}>
            Bot
          </th>
          <td style={cell(false)}>{roundCell(rounds, bot, 1)}</td>
          <td style={cell(false)}>{roundCell(rounds, bot, 2)}</td>
          <td style={cell(false)}>{roundCell(rounds, bot, 3)}</td>
          <td style={cell(false)}>{tricksBot}</td>
        </tr>
      </tbody>
    </table>
  );
}
