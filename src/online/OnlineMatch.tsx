// The online match view (TASK-038 / REQ-017, REQ-016 AC6 / DES-027): a thin client over the
// server's projection (DES-019). It reuses the SAME view components as the local single-human
// game — the bidding step, the trick-result overlay, the history panel and the points panel —
// so there is NO reduced "minimal" online view. It still re-derives no rule (REQ-007 AC6): the
// legal bids, the bidding context, the per-seat results and the resolved trick all come from the
// projection the server built with the engine's own selectors.
//
// SECURITY (REQ-016 AC5 / DES-030): the view never derives a hidden hand. The only point at which
// another player's hand is rendered is the server's SCOPED `blindReveal` payload, present during a
// blind round's bidding window only — the view simply renders what the server chose to reveal.
import { useState } from "react";
import { bidVsMaxFromBids, type Card, type PlayerId } from "../game";
import { colors, seatColor } from "../theme";
import { BiddingStep } from "../play/BiddingStep";
import { BotHand } from "../play/BotHand";
import { Scoreboard } from "../play/Scoreboard";
import { StatusRegion } from "../play/StatusRegion";
import { Table } from "../play/Table";
import { TrickHistory } from "../play/TrickHistory";
import TrickResultOverlay from "../play/TrickResultOverlay";
import { cardFace } from "../play/cardFace";
import { cardLabel } from "../play/labels";
import { overlayButtonStyle } from "../play/overlay";
import { seatIdentity } from "../play/seatIdentity";
import type { Projection, SessionView } from "./protocol";

export interface OnlineMatchProps {
  readonly projection: Projection;
  readonly onPlay: (card: Card) => void;
  readonly onBid: (amount: number) => void;
  readonly onBack?: () => void;
  readonly error?: string | null;
}

/** The bare turn phrase from the server's `actor` (no rule re-derived). */
function turnPhrase(session: SessionView, seat: PlayerId): string | null {
  if (session.actor === null) return null;
  const mine = session.actor === seat;
  const bidding = session.phase === "bidding" || session.phase === "roundOver";
  if (mine) return bidding ? "Your bid" : "Your turn";
  return bidding ? `${session.actor} is bidding` : `${session.actor}'s turn`;
}

/** The final match summary (match end only), from the server's result — named, never colour alone. */
function summaryText(session: SessionView, seat: PlayerId): string | null {
  if (session.result === null) return null;
  const { result, points } = session.result;
  const outcome =
    result === "draw" ? "Draw" : result === seat ? "You win" : `${result} wins`;
  const tally = session.players
    .map((player) => `${player === seat ? "You" : player} ${points[player] ?? 0}`)
    .join(" · ");
  return `${outcome} — points ${tally}`;
}

export function OnlineMatch({ projection, onPlay, onBid, onBack, error }: OnlineMatchProps) {
  const session = projection.session;
  // TASK-053: remember the trick whose overlay the player dismissed, so a re-pushed projection
  // does not re-open it; a NEW resolved trick carries a new key and re-opens it.
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  if (session === null) {
    return (
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <p style={{ color: colors.text }}>Room {projection.code} — waiting for the other player…</p>
        <p style={{ color: colors.text, letterSpacing: "0.15em" }} data-testid="room-code">
          {projection.code}
        </p>
        <button type="button" onClick={onBack} style={overlayButtonStyle()}>
          Leave
        </button>
      </div>
    );
  }

  const seat = projection.seat;
  // Gate on the server-pushed `phase` (RVW-710), never on `legalBids.length`: an empty bid
  // list during bidding must not be read as "play is allowed".
  const bidding = session.phase === "bidding" && session.yourTurn;
  const canPlay = session.phase === "playerTurn" && session.yourTurn;
  // The scoped blind reveal (DES-030): present only in a blind round's bidding window.
  const blind = session.blindReveal !== undefined;
  const botSeats = session.players.filter((player) => player !== seat);
  const tintFor = (player: PlayerId): string => seatColor(session.players.indexOf(player));
  const roundScored = session.history.some((round) => round.number === session.round);
  const finishedTricks = [
    ...session.history.flatMap((round) => round.tricks),
    ...session.roundTricks,
  ];

  // The shared trick-result overlay (DES-024): the just-resolved trick from the projection.
  const resolved = session.lastResolvedTrick;
  const resolvedKey =
    resolved !== null && resolved.winner !== undefined
      ? `${session.round}:${resolved.plays.map((play) => `${play.player}${cardLabel(play.card)}`).join(",")}`
      : null;
  const showOverlay =
    resolvedKey !== null &&
    resolvedKey !== dismissedKey &&
    session.phase !== "roundOver" &&
    session.phase !== "matchOver";

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <p style={{ margin: 0, color: colors.text }}>
        Room <strong style={{ letterSpacing: "0.15em" }}>{projection.code}</strong> · you are {seat}
      </p>

      {/* The shared status region (DES-008) — the same live region as the local game. */}
      <StatusRegion
        round={session.round}
        rounds={session.rounds}
        turn={turnPhrase(session, seat)}
        result={null}
        summary={summaryText(session, seat)}
      />

      {/* The opponents' hands — the SAME component as the local game: face-up only when the
          server sent a scoped blind reveal, otherwise the compact pane (REQ-007 AC10). */}
      <div className="bot-hands">
        {botSeats.map((player) => {
          const identity = seatIdentity(session.players.indexOf(player), player, seat);
          const result = session.roundResults[player];
          return (
            <BotHand
              key={player}
              count={session.handCounts[player] ?? 0}
              cards={session.blindReveal?.[player]}
              tint={identity.color}
              name={identity.name}
              tag={identity.tag}
              bid={result?.bid ?? null}
              tricks={result?.tricks ?? 0}
              label={`${identity.name} hand`}
            />
          );
        })}
      </div>

      {bidding ? (
        <BiddingStep
          tricks={session.roundSize}
          legalBids={session.legalBids}
          isLast={session.isLastBidder}
          equaliser={session.bidEqualiser}
          bidVsMax={bidVsMaxFromBids(session.bids, session.roundSize)}
          onBid={onBid}
        />
      ) : (
        <Table
          plays={session.trick?.plays ?? []}
          players={session.players}
          human={seat}
          tintFor={tintFor}
        />
      )}

      {blind ? (
        <p
          role="note"
          style={{ color: colors.text, textAlign: "center", fontStyle: "italic", margin: "1rem 0" }}
        >
          Blind round — your own hand is hidden; the opponents' hands are shown above.
        </p>
      ) : (
        <div>
          <h3 style={{ margin: "0.5rem 0", color: colors.text }}>Your hand</h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {session.hand.map((card) => (
              <button
                key={cardLabel(card)}
                type="button"
                disabled={!canPlay}
                onClick={() => onPlay(card)}
                style={{ ...cardFace(card.suit), cursor: canPlay ? "pointer" : "not-allowed" }}
              >
                {cardLabel(card)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* The shared points panel (Scoreboard, REQ-014) and history panel (TrickHistory, REQ-013). */}
      <Scoreboard
        players={session.players}
        human={seat}
        points={session.roundScores}
        results={session.roundResults}
        tricksWon={session.tricksWon}
        roundScored={roundScored}
        result={session.result}
      />

      <TrickHistory tricks={finishedTricks} human={seat} />

      {showOverlay && resolved !== null && resolved.winner !== undefined && (
        <TrickResultOverlay
          trick={resolved}
          players={session.players}
          human={seat}
          results={session.roundResults}
          round={session.round}
          trickNumber={session.roundTricks.length}
          tintFor={tintFor}
          onDismiss={() => setDismissedKey(resolvedKey)}
        />
      )}

      {error !== null && error !== undefined && (
        <p role="alert" style={{ margin: 0, color: colors.text }}>
          {error}
        </p>
      )}

      <button type="button" onClick={onBack} style={overlayButtonStyle()}>
        Leave
      </button>
    </div>
  );
}
