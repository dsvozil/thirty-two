// The scoreboard — the **points panel** (REQ-014 / DES-017 / RVW-402): a real <table> with an
// accessible name and one row per seat (DEC-028 / REQ-012). The human seat is labelled "You",
// every bot seat by its alias (RVW-408).
//
// The columns are aligned one value per column: **Player · Points** (the running total,
// REQ-011) **· Bid** (the current round's predicted tricks, REQ-010) **· Result** (a non-colour
// **hit / miss** marker for the round, so the `10 + tricks` rule is legible without arithmetic,
// RVW-402) **· Tricks** (on demand). The round-winner display (the retired REQ-003) is gone
// (REQ-014 AC2). Every value comes from the engine's selectors — the panel holds no rule logic.
//
// TASK-026 (REQ-013 AC3 / RVW-403): the **Tricks** column is shown ON DEMAND behind a labelled
// disclosure ("Tricks ▾" / "Tricks ▴") with `aria-expanded` and a stable accessible name — NOT
// a bare "+" — collapsed by default.
import { useState, type CSSProperties } from "react";
import type { PlayerId, RoundResult } from "../game";
import { colors } from "../theme";
import { seatName } from "./labels";

export interface ScoreboardProps {
  /** The table's seats, in seat order — one row each. */
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  /** The running points per seat (the session's `scoredPoints` selector) — REQ-011. */
  readonly points: Readonly<Record<PlayerId, number>>;
  /** The current round's bid + hit/miss outcome per seat (`roundResults`) — REQ-014. */
  readonly results: Readonly<Record<PlayerId, RoundResult>>;
  /** The live trick tally per seat (the session's `tricksWon` selector). */
  readonly tricksWon: Readonly<Record<PlayerId, number>>;
  /** True once the current round has been scored and rolled into the match history (RVW-506). */
  readonly roundScored?: boolean;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
}

function cell(head: boolean): CSSProperties {
  return {
    border: `1px solid ${colors.cardBorder}`,
    padding: "0.4rem 0.6rem",
    textAlign: head ? "center" : "left",
    color: colors.text,
  };
}

/**
 * The non-colour round-result marker (REQ-014 AC2 / RVW-402): the meaning is carried by the
 * **text** ("hit" / "miss"), never by colour alone (REQ-103 SC 1.4.1). An em dash marks a seat
 * that has not bid yet.
 *
 * RVW-506/603: while the round is still in progress the outcome is **provisional**, so the
 * marker says so ("hit so far" / "miss so far"); once the round is scored it reads as final
 * ("✓ hit" / "✗ miss").
 */
function resultMarker(outcome: "hit" | "miss" | null, roundScored: boolean): string {
  if (outcome === null) return "—";
  if (!roundScored) return outcome === "hit" ? "hit so far" : "miss so far";
  return outcome === "hit" ? "✓ hit" : "✗ miss";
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

export function Scoreboard({
  players,
  human,
  points,
  results,
  tricksWon,
  roundScored = false,
  names,
}: ScoreboardProps) {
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
            Bid
          </th>
          <th scope="col" style={cell(true)}>
            Result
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
        {players.map((player) => {
          const result = results[player];
          return (
            <tr key={player}>
              <th scope="row" style={cell(true)}>
                {seatName(player, human, names)}
              </th>
              <td style={cell(false)}>{points[player] ?? 0}</td>
              <td style={cell(false)}>{result?.bid ?? "—"}</td>
              <td style={cell(false)}>{resultMarker(result?.outcome ?? null, roundScored)}</td>
              <td style={cell(false)}>{showTricks ? (tricksWon[player] ?? 0) : null}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
