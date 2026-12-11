// The scoreboard: a real <table> with an accessible name and one row per seat (DEC-028 /
// REQ-012). The human seat is labelled "You", every bot seat by its alias (RVW-408).
//
// Sprint 5 (TASK-007 / REQ-011): the round-winner columns (R1..R3) are gone — the points
// model replaces the round winners. This is the **minimal** points display of TASK-007; the
// full points panel (predicted tricks, the hit/miss result) is TASK-027 (REQ-014). Values come
// from the engine's points and trick tallies — the page holds no scoring logic.
//
// TASK-026 (REQ-013 AC3 / RVW-403): the **Tricks** column is shown ON DEMAND behind a labelled
// disclosure ("Tricks ▾" / "Tricks ▴") with `aria-expanded` and a stable accessible name — NOT
// a bare "+" — collapsed by default. The Points column is unchanged.
import { useState, type CSSProperties } from "react";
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

/** The Tricks disclosure control (REQ-013 AC3 / RVW-409): a >= 44x44px labelled target. */
const disclosureStyle: CSSProperties = {
  minWidth: 44,
  minHeight: 44,
  padding: "0.4rem 0.6rem",
  cursor: "pointer",
  font: "inherit",
  color: colors.text,
  background: colors.cardFace,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: colors.cardBorder,
  borderRadius: 8,
};

export function Scoreboard({ players, human, points, tricksWon }: ScoreboardProps) {
  // REQ-013 AC3: the trick tally is hidden until asked for. One disclosure governs the column
  // (RVW-403 — "per column", not per player), collapsed by default.
  const [showTricks, setShowTricks] = useState(false);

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
            <button
              type="button"
              aria-expanded={showTricks}
              aria-label="Tricks"
              onClick={() => setShowTricks((shown) => !shown)}
              style={disclosureStyle}
            >
              Tricks <span aria-hidden="true">{showTricks ? "▴" : "▾"}</span>
            </button>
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
            <td style={cell(false)}>{showTricks ? (tricksWon[player] ?? 0) : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
