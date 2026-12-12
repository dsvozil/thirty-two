// The trick-result overlay (REQ-007 AC9 / REQ-011 scoring / DES-024): after the last card of a
// trick a DISMISSIBLE dialog shows (a) the cards played, each tinted by the player's seat colour
// (`theme.seatColors`), (b) the trick winner and (c) per player, this round's points + tricks.
//
// It sits on the shared modal shell (`ModalDialog`) and dismisses on any click/tap, the Continue
// control, or Esc, with focus moved in on open and restored on dismiss (REQ-103). View-only: every
// value comes from the session's EXISTING selectors (`lastResolvedTrick` / `roundResults`) and the
// engine's `scoreRound` — the view re-implements no rule (REQ-007 AC6).
//
// TASK-068: the round-points column shows the `bonus + tricks = score` equation ONLY when the
// round is COMPLETE (scored — its bids/tricks are in `session.history`). While the round is in
// progress it shows the running tricks with NO bonus (a "round in progress — points not final yet"
// note), so the `10 + tricks` hit bonus is never applied to a partial count.
//
// TASK-069: a **Bid** column (the value in `colors.bid`) and a live **Status** column — GREEN when
// the running tricks equal the bid, RED when over or under (the compact pane's rule, REQ-007 AC10 /
// TASK-055), always paired with a text cue (REQ-103 — never colour alone). The colour is a LIVE
// indicator (correct after each trick); only the TEXT changes at round end ("on track" → "achieved")
// and the bonus/equation above stays gated to a COMPLETE round (TASK-068) — the green never implies
// the final +10 mid-round.
import type { CSSProperties } from "react";
import {
  roundBonus,
  scoreRound,
  trickStatus,
  type PlayerId,
  type RoundResult,
  type Trick,
  type TrickStatus,
} from "../game";
import { colors, trickColor } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel, seatName } from "./labels";
import ModalDialog from "./ModalDialog";
import { overlayButtonStyle } from "./overlay";
import { SeatChip } from "./SeatChip";

const HEADING_ID = "trick-result-title";

/**
 * The result panel is wider than the menu/help panels: it carries 4–5 played cards and a
 * 3-column equation table (RVW-938 — the approved mockup's ~600px).
 */
const RESULT_PANEL_MAX_WIDTH = 600;

export interface TrickResultOverlayProps {
  /** The just-resolved trick (its plays, in turn order, and its winner). */
  readonly trick: Trick;
  /** The table's seats, in seat order — one round-points row each. */
  readonly players: readonly PlayerId[];
  /** The human seat (labelled "You"). */
  readonly human: PlayerId;
  /** Chosen display names per seat (TASK-011) — falls back to "You"/the alias. */
  readonly names?: Readonly<Record<PlayerId, string>>;
  /** The current round's bid + hit/miss + tricks per seat (`roundResults`) — REQ-014 / REQ-011. */
  readonly results: Readonly<Record<PlayerId, RoundResult>>;
  /**
   * Whether the round being displayed is COMPLETE and scored (RVW-1027) — a single round-level
   * boolean from the engine's `roundComplete` selector, so the overlay never scans the per-seat
   * results. The bonus/equation is shown only when this is true.
   */
  readonly roundComplete: boolean;
  /** The current round number (0-based round index is the session's concern; this is display). */
  readonly round: number;
  /** Which trick of the round this is (1-based), for the subtitle. */
  readonly trickNumber: number;
  /** The seat tint (TASK-051 / DES-026) — colours each played card by the seat that played it. */
  readonly tintFor: (player: PlayerId) => string;
  /** Dismiss the overlay (any click, the Continue control, or Esc). */
  readonly onDismiss: () => void;
}

const cellStyle: CSSProperties = {
  border: `1px solid ${colors.cardBorder}`,
  padding: "0.35rem 0.55rem",
  textAlign: "left",
  color: colors.text,
};

/**
 * The live per-seat state (TASK-069 / REQ-007 AC10): how the running tricks compare with the bid.
 * RVW-1011: the comparison itself is the engine's `trickStatus` (no longer re-derived here). The
 * engine's own final hit/miss (`RoundResult.outcome`) stays provisional (`null`) mid-round
 * (TASK-068) — this LIVE view state is deliberately separate and never carries the bonus.
 */

/**
 * The status colour (RVW-1025): GREEN on an equal (achieved / on track) count, RED when over or
 * under. The green/red/neutral decision is the SHARED `theme.trickColor` (the same one the
 * compact pane reads), so the two outcome→colour mappings cannot drift.
 */
function statusColor(status: TrickStatus | null): string {
  if (status === "achieved" || status === "on track") return trickColor("hit");
  if (status === "over" || status === "under") return trickColor("miss");
  return trickColor(null);
}

/** One played card: the seat tint behind a neutral card face, with the seat label beneath. */
function PlayedCard({
  player,
  card,
  human,
  names,
  tint,
}: {
  readonly player: PlayerId;
  readonly card: Trick["plays"][number]["card"];
  readonly human: PlayerId;
  readonly names?: Readonly<Record<PlayerId, string>>;
  readonly tint: string;
}) {
  const seat = seatName(player, human, names);
  return (
    // `data-seat-color` exposes the applied tint to the seat-colour test (TST-097); the seat
    // LABEL beneath carries the same identity as a non-colour cue (REQ-103 — never colour alone).
    <div
      data-seat-color={tint}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        padding: "0.5rem",
        borderRadius: 8,
        background: tint,
      }}
    >
      <span
        role="img"
        aria-label={`${seat} card ${cardLabel(card)}`}
        style={{ ...cardFace(card.suit), background: colors.cardFace }}
      >
        {cardLabel(card)}
      </span>
      <span style={{ color: colors.text, fontSize: "0.8rem" }}>{seat}</span>
    </div>
  );
}

export default function TrickResultOverlay({
  trick,
  players,
  human,
  names,
  results,
  round,
  trickNumber,
  roundComplete,
  tintFor,
  onDismiss,
}: TrickResultOverlayProps) {
  const winnerName = trick.winner === undefined ? "—" : seatName(trick.winner, human, names);

  // The round's points are the ENGINE's (`scoreRound`) — the view derives no rule (REQ-007 AC6).
  // The per-seat bid/tricks come from the session's `roundResults` selector; `scoreRound` turns
  // them into the round score, and `roundBonus` (the engine's hit/miss rule, RVW-953) yields the
  // added bonus, so the `bonus + tricks = score` equation is not re-derived here.
  //
  // TASK-068: the bonus/equation is gated to a COMPLETE round. RVW-1027: the flag is the single
  // round-level boolean the caller passes (the engine's `roundComplete`), not a `.some()` scan.
  const bids = players.map((player) => ({ player, amount: results[player]?.bid ?? 0 }));
  const tricksTaken: Record<PlayerId, number> = {};
  for (const player of players) tricksTaken[player] = results[player]?.tricks ?? 0;
  const scores = scoreRound(bids, tricksTaken);

  return (
    <ModalDialog
      headingId={HEADING_ID}
      title={`Trick won by ${winnerName}`}
      onEscape={onDismiss}
      onScrimClick={onDismiss}
      lead={`Trick ${trickNumber} of round ${round} · cards played`}
      maxWidth={RESULT_PANEL_MAX_WIDTH}
    >
      {/* (a) the cards played, each tinted by its seat colour, in TURN ORDER (the trick's plays). */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          justifyContent: "center",
          marginBottom: "0.75rem",
        }}
      >
        {trick.plays.map((play) => (
          <PlayedCard
            key={play.player}
            player={play.player}
            card={play.card}
            human={human}
            names={names}
            tint={tintFor(play.player)}
          />
        ))}
      </div>

      {/* (b) the trick winner — named in text (never colour alone, REQ-103). */}
      <p style={{ margin: "0 0 0.75rem", color: colors.text }}>
        Winner: <strong>{winnerName}</strong>
      </p>

      {/* (c) per player, the live bid + achieved/over/under state, the tricks taken this round,
          and the round points (the equation, gated to a COMPLETE round — TASK-068). */}
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th scope="col" style={cellStyle}>
              Seat
            </th>
            <th scope="col" style={cellStyle}>
              Bid
            </th>
            <th scope="col" style={cellStyle}>
              Tricks this round
            </th>
            <th scope="col" style={cellStyle}>
              Status
            </th>
            <th scope="col" style={cellStyle}>
              {roundComplete ? "Round points (bonus + tricks = score)" : "Round points (running)"}
            </th>
          </tr>
        </thead>
        <tbody>
          {players.map((player) => {
            const tricks = tricksTaken[player] ?? 0;
            const score = scores[player] ?? 0;
            const bid = results[player]?.bid ?? null;
            // The engine's hit/miss bonus (RVW-953) — not re-derived from the score difference.
            const bonus = roundBonus(bid, tricks);
            // TASK-069: the LIVE achieved/over/under state (green when tricks === bid, red
            // otherwise), with the text as the non-colour cue (REQ-103).
            const status = trickStatus(bid, tricks, roundComplete);
            return (
              <tr key={player}>
                <th scope="row" style={cellStyle}>
                  {/* DES-026 / RVW-944: the shared seat chip (swatch + name from ONE index),
                      replacing the overlay's hand-rolled, mapping-bypassing swatch. */}
                  <SeatChip
                    index={players.indexOf(player)}
                    player={player}
                    human={human}
                    names={names}
                  />
                </th>
                <td
                  data-bid={String(bid ?? "")}
                  style={{ ...cellStyle, color: colors.bid, fontWeight: 700 }}
                >
                  {/* TASK-069: the seat's bid in the pane's blue (colors.bid). */}
                  {bid ?? "—"}
                </td>
                <td style={cellStyle}>{tricks}</td>
                <td
                  data-status={status ?? "unknown"}
                  style={{ ...cellStyle, color: statusColor(status), fontWeight: 700 }}
                >
                  {/* The non-colour cue (REQ-103): "achieved" only when the round is complete,
                      "on track" while it is still in progress (TASK-069 / TASK-068). */}
                  {status ?? "—"}
                </td>
                <td style={cellStyle}>
                  {/* TASK-068: the equation (with the hit bonus) appears ONLY for a COMPLETE round;
                      mid-round the column shows the running tricks (no bonus) — never `10 + t`. */}
                  {roundComplete ? `${bonus} + ${tricks} = ${score}` : `${tricks} so far`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* TASK-068: make the provisional state explicit while the round is unscored — the points
          above are the running tricks, not a final (bonus-bearing) score. */}
      {!roundComplete && (
        <p role="note" style={{ margin: "0.6rem 0 0", color: colors.text, fontStyle: "italic" }}>
          Round {round} in progress — points not final yet.
        </p>
      )}

      <div className="overlay-actions" style={{ marginTop: "0.75rem" }}>
        <button
          type="button"
          onClick={(event) => {
            // Stop the bubble to the scrim so the click dismisses exactly ONCE — a second
            // dismiss would run with the opener already cleared and steal focus to the fallback.
            event.stopPropagation();
            onDismiss();
          }}
          style={overlayButtonStyle()}
        >
          Continue
        </button>
      </div>
    </ModalDialog>
  );
}
