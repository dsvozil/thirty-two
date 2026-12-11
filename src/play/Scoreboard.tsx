// The scoreboard — the **points panel** (REQ-014 / DES-017 / RVW-402): a real <table> with an
// accessible name and one row per seat (DEC-028 / REQ-012). The human seat is labelled "You",
// every bot seat by its alias (RVW-408).
//
// The columns are aligned one value per column: **Player · Points** (the running total,
// REQ-011) **· Bid** (the current round's predicted tricks, REQ-010) **· Result** (a non-colour
// **hit / miss** marker for the round, so the `10 + tricks` rule is legible without arithmetic,
// RVW-402) **· Winner** (TASK-045) **· Tricks** (the CURRENT ROUND's tricks per seat, on demand
// — TASK-048). The round-winner display (the
// retired REQ-003) is gone (REQ-014 AC2). Every value comes from the engine's selectors — the
// panel holds no rule logic.
//
// TASK-026 (REQ-013 AC3 / RVW-403): the **Tricks** column is shown ON DEMAND behind a labelled
// disclosure ("Tricks ▾" / "Tricks ▴") with `aria-expanded` and a stable accessible name — NOT
// a bare "+" — collapsed by default.
// TASK-048 (REQ-013 AC3 / REQ-014 AC1): the column shows the **current round's** tricks taken
// (the engine's `roundResults(...).tricks`), a value comparable to the round's Bid — not the
// match-cumulative tally (which is kept only for the winner→loser sort, TASK-045).
//
// TASK-045 (REQ-014 / REQ-103): the rows are ordered **winner → loser** (points descending, ties
// broken by total tricks — the engine's documented tie-break, applied as a DISPLAY sort only,
// REQ-007 AC6) and the leader's row is tinted green AND carries a non-colour "🏆 winner" cue, so
// the standing is never conveyed by colour alone (WCAG 1.4.1).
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
  /** The match-cumulative trick tally per seat (the session's `tricksWon` selector). Used to
   *  order the rows and pick the winner (TASK-045); the displayed **Tricks** column shows the
   *  current round's tricks instead (TASK-048). */
  readonly tricksWon: Readonly<Record<PlayerId, number>>;
  /** True once the current round has been scored and rolled into the match history (RVW-506). */
  readonly roundScored?: boolean;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
}

/**
 * The seats ordered winner → loser (TASK-045): by **points** descending, ties broken by the
 * total **tricks** taken — the same comparator as the engine's `scoreMatch` tie-break
 * (REQ-011 AC2), applied to the already-scored values as a DISPLAY sort. Equal on both keeps
 * the given (seat) order. This derives no rule: it only orders numbers the engine produced
 * (REQ-007 AC6).
 */
export function sortByScore(
  players: readonly PlayerId[],
  points: Readonly<Record<PlayerId, number>>,
  tricksWon: Readonly<Record<PlayerId, number>>,
): PlayerId[] {
  return [...players].sort((a, b) => {
    const byPoints = (points[b] ?? 0) - (points[a] ?? 0);
    if (byPoints !== 0) return byPoints;
    const byTricks = (tricksWon[b] ?? 0) - (tricksWon[a] ?? 0);
    if (byTricks !== 0) return byTricks;
    return players.indexOf(a) - players.indexOf(b);
  });
}

/**
 * The leader's seat, or `null` on a draw (TASK-045). The leader is the unique top of the sorted
 * order; when the top two are level on BOTH points and tricks the standing is a draw and no row
 * is highlighted. This mirrors the engine's points → tricks → draw outcome (REQ-011 AC2).
 */
export function winnerOf(
  sorted: readonly PlayerId[],
  points: Readonly<Record<PlayerId, number>>,
  tricksWon: Readonly<Record<PlayerId, number>>,
): PlayerId | null {
  const first = sorted[0];
  if (first === undefined) return null;
  const second = sorted[1];
  if (second === undefined) return first;
  const draw =
    (points[first] ?? 0) === (points[second] ?? 0) &&
    (tricksWon[first] ?? 0) === (tricksWon[second] ?? 0);
  return draw ? null : first;
}

function cell(head: boolean, winner = false): CSSProperties {
  return {
    border: `1px solid ${winner ? colors.winnerBorder : colors.cardBorder}`,
    padding: "0.4rem 0.6rem",
    textAlign: head ? "center" : "left",
    color: colors.text,
    background: winner ? colors.winnerSurface : undefined,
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

  // TASK-045: the display order (winner → loser) and the leader, read from the already-scored
  // values — the view resolves no rule (REQ-007 AC6).
  const sorted = sortByScore(players, points, tricksWon);
  const winner = winnerOf(sorted, points, tricksWon);

  return (
    <div className="scoreboard-wrap">
      <table aria-label="Scoreboard" className="scoreboard">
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
            Winner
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
        {sorted.map((player) => {
          const result = results[player];
          const isWinner = winner === player;
          return (
            <tr key={player}>
              <th scope="row" style={cell(true, isWinner)}>
                {seatName(player, human, names)}
              </th>
              <td style={cell(false, isWinner)}>{points[player] ?? 0}</td>
              <td style={cell(false, isWinner)}>{result?.bid ?? "—"}</td>
              <td style={cell(false, isWinner)}>{resultMarker(result?.outcome ?? null, roundScored)}</td>
              {/* The non-colour cue (REQ-103 SC 1.4.1): the leader is marked by TEXT, never colour alone. */}
              <td style={cell(false, isWinner)}>{isWinner ? "🏆 winner" : null}</td>
              <td style={cell(false, isWinner)}>{showTricks ? (results[player]?.tricks ?? 0) : null}</td>
            </tr>
          );
        })}
        </tbody>
      </table>
    </div>
  );
}
