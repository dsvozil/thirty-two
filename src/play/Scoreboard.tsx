// The scoreboard — the **points panel** (REQ-014 / DES-017 / DES-026 / RVW-402): a real <table>
// with an accessible name and one row per seat (DEC-028 / REQ-012). The human seat is labelled
// "You", every bot seat by its alias (RVW-408).
//
// The columns are aligned one value per column: **Player · Points** (the running total,
// REQ-011) **· Bid** (the current round's predicted tricks, REQ-010) **· Result** (a non-colour
// **hit / miss** marker for the round, RVW-402) **· Tricks** (the CURRENT ROUND's tricks per
// seat, on demand — TASK-048). The round-winner display (the retired REQ-003) is gone
// (REQ-014 AC2).
//
// TASK-054 (REQ-014 AC4 / DES-026): each player's row is marked by that player's **seat colour**
// (`theme.seatColors`) AND a **non-colour cue** — a compact seat tag plus the seat
// name (never colour alone, REQ-103). The seat colour and the tag/name come from **ONE** seat
// index — the `seatIdentity` mapping (DES-026) — so they cannot diverge. The explicit
// **"winner" column** and the green winner marker are REMOVED; the rows stay sorted by points
// ("winner-first") throughout, and the winner is **named only at match end** (REQ-011 AC2) —
// mid-match no winner cue is shown.
//
// TASK-026 (REQ-013 AC3 / RVW-403): the **Tricks** column is shown ON DEMAND behind a labelled
// disclosure ("Tricks ▾" / "Tricks ▴") with `aria-expanded` and a stable accessible name — NOT
// a bare "+" — collapsed by default.
// TASK-048 (REQ-013 AC3 / REQ-014 AC1): the column shows the **current round's** tricks taken
// (the engine's `roundResults(...).tricks`), a value comparable to the round's Bid — not the
// match-cumulative tally (which is kept only for the winner→loser sort, TASK-045).
import { useState, type CSSProperties } from "react";
import type { MatchResult, PlayerId, RoundResult } from "../game";
import { colors } from "../theme";
import { SeatChip } from "./SeatChip";
import { seatIdentity } from "./seatIdentity";

export interface ScoreboardProps {
  /** The table's seats, in seat order — one row each. */
  readonly players: readonly PlayerId[];
  readonly human: PlayerId;
  /** The running points per seat (the session's `scoredPoints` selector) — REQ-011. */
  readonly points: Readonly<Record<PlayerId, number>>;
  /** The current round's bid + hit/miss outcome per seat (`roundResults`) — REQ-014. */
  readonly results: Readonly<Record<PlayerId, RoundResult>>;
  /** The match-cumulative trick tally per seat (the session's `tricksWon` selector). Used to
   *  order the rows (TASK-045); the displayed **Tricks** column shows the current round's
   *  tricks instead (TASK-048). */
  readonly tricksWon: Readonly<Record<PlayerId, number>>;
  /** True once the current round has been scored and rolled into the match history (RVW-506). */
  readonly roundScored?: boolean;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
  /** The engine's match result, or null/undefined until the match ends. The winner is named
   *  from THIS (the engine's authority, REQ-011 AC2) only at match end (TASK-054). */
  readonly result?: MatchResult | null;
}

/**
 * The seats ordered "winner-first" (TASK-045): by **points** descending, ties broken by the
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

function cell(head: boolean, tint?: string): CSSProperties {
  return {
    border: `1px solid ${colors.cardBorder}`,
    padding: "0.4rem 0.6rem",
    textAlign: head ? "center" : "left",
    color: colors.text,
    background: tint,
  };
}

/**
 * The non-colour round-result marker (REQ-014 AC2 / RVW-402): the meaning is carried by the
 * **text** ("hit" / "miss"), never by colour alone (REQ-103 SC 1.4.1). An em dash marks a seat
 * that has not bid yet.
 *
 * TASK-068 / RVW-506/603: while the round is still in progress it is UNSCORED, so the marker is
 * **provisional** — a neutral "in progress", never a premature "hit"/"miss" derived from the
 * partial tricks. Only once the round is scored does it read as final ("✓ hit" / "✗ miss").
 */
function resultMarker(bid: number | null, outcome: "hit" | "miss" | null, roundScored: boolean): string {
  if (bid === null) return "—"; // no prediction yet
  if (!roundScored) return "in progress"; // provisional — the round is not scored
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
  result,
}: ScoreboardProps) {
  // REQ-013 AC3: the trick tally is hidden until asked for. One disclosure governs the column
  // (RVW-403 — "per column", not per player), collapsed by default.
  const [showTricks, setShowTricks] = useState(false);

  // TASK-045: the display order (winner → loser), read from the already-scored values — the
  // view resolves no rule (REQ-007 AC6).
  const sorted = sortByScore(players, points, tricksWon);

  // The winner's name comes from the SAME seat-index mapping as the row marking (DES-026), read
  // from the engine's match result — named only at match end (TASK-054 / REQ-011 AC2).
  const winnerName =
    result == null || result.result === "draw"
      ? null
      : seatIdentity(players.indexOf(result.result), result.result, human, names).name;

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
          // One seat index drives the tint AND the tag/name (DES-026 — the permanent invariant).
          const identity = seatIdentity(players.indexOf(player), player, human, names);
          const roundResult = results[player];
          return (
            <tr key={player}>
              <th scope="row" data-seat-color={identity.color} style={cell(true, identity.color)}>
                {/* DES-026 / REQ-103: the shared seat chip — the colour SWATCH (RVW-940) plus
                    the non-colour cues (the compact (Pn) tag + the seat name), all from ONE
                    seat index. The name is wrapped in `.pname`, hidden at phone width so the
                    row cannot force an inner scroll (REQ-018 AC3 / RVW-939). */}
                <SeatChip
                  index={players.indexOf(player)}
                  player={player}
                  human={human}
                  names={names}
                  withTag
                  nameClassName="pname"
                />
              </th>
              <td style={cell(false, identity.color)}>{points[player] ?? 0}</td>
              <td style={cell(false, identity.color)}>{roundResult?.bid ?? "—"}</td>
              <td style={cell(false, identity.color)}>
                {resultMarker(roundResult?.bid ?? null, roundResult?.outcome ?? null, roundScored)}
              </td>
              <td style={cell(false, identity.color)}>
                {showTricks ? (roundResult?.tricks ?? 0) : null}
              </td>
            </tr>
          );
        })}
        </tbody>
      </table>
      {/* TASK-054: the winner is NAMED only at match end (REQ-011 AC2), from the engine's
          result — never by a mid-match green marker or a "winner" column. */}
      {result != null && (
        <p className="scoreboard-result" style={{ margin: "0.5rem 0 0", color: colors.text }}>
          {winnerName === null ? "Match over — draw" : `Match over — ${winnerName} wins`}
        </p>
      )}
    </div>
  );
}
