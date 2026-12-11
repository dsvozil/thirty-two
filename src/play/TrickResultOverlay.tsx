// The trick-result overlay (REQ-007 AC9 / REQ-011 scoring / DES-024): after the last card of a
// trick a DISMISSIBLE dialog shows (a) the cards played, each tinted by the player's seat colour
// (`theme.seatColors`), (b) the trick winner and (c) per player, this round's points + tricks.
//
// It sits on the shared modal shell (`ModalDialog`) and dismisses on any click/tap, the Continue
// control, or Esc, with focus moved in on open and restored on dismiss (REQ-103). View-only: every
// value comes from the session's EXISTING selectors (`lastResolvedTrick` / `roundResults`) and the
// engine's `scoreRound` — the view re-implements no rule (REQ-007 AC6). The round-points column
// ALWAYS shows the equation `bonus + tricks = score` (a hit -> `10 + t = 10 + t`; a miss ->
// `0 + t = t`), read from the engine's scored value, never re-derived here.
import type { CSSProperties } from "react";
import { roundBonus, scoreRound, type PlayerId, type RoundResult, type Trick } from "../game";
import { colors } from "../theme";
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
  tintFor,
  onDismiss,
}: TrickResultOverlayProps) {
  const winnerName = trick.winner === undefined ? "—" : seatName(trick.winner, human, names);

  // The round's points are the ENGINE's (`scoreRound`) — the view derives no rule (REQ-007 AC6).
  // The per-seat bid/tricks come from the session's `roundResults` selector; `scoreRound` turns
  // them into the round score, and `roundBonus` (the engine's hit/miss rule, RVW-953) yields the
  // added bonus, so the `bonus + tricks = score` equation is not re-derived here.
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

      {/* (c) per player, the round points (the equation) and the tricks taken this round. */}
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th scope="col" style={cellStyle}>
              Seat
            </th>
            <th scope="col" style={cellStyle}>
              Round points (bonus + tricks = score)
            </th>
            <th scope="col" style={cellStyle}>
              Tricks this round
            </th>
          </tr>
        </thead>
        <tbody>
          {players.map((player) => {
            const tricks = tricksTaken[player] ?? 0;
            const score = scores[player] ?? 0;
            // The engine's hit/miss bonus (RVW-953) — not re-derived from the score difference.
            const bonus = roundBonus(results[player]?.bid ?? null, tricks);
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
                <td style={cellStyle}>{`${bonus} + ${tricks} = ${score}`}</td>
                <td style={cellStyle}>{tricks}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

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
