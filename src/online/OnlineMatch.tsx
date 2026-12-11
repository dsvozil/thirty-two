// The online match view (TASK-038 / REQ-017, REQ-016): a thin client over the server's
// projection (DES-019). It renders the pushed view — its own hand, the public bids/tricks and
// the running points — and dispatches intents (`onPlay` / `onBid`). It re-derives no rule
// (REQ-007 AC6): the legal bids and whose turn it is come from the projection.
import { rankLabel, type Card, type PlayerId } from "../game";
import { colors } from "../theme";
import { cardFace } from "../play/cardFace";
import { overlayButtonStyle } from "../play/overlay";
import type { Projection, SessionView } from "./protocol";

const SUIT_SYMBOL: Readonly<Record<Card["suit"], string>> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** The card's display label, e.g. `A♥` (presentation only — the label rule lives in the engine). */
function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}

export interface OnlineMatchProps {
  readonly projection: Projection;
  readonly onPlay: (card: Card) => void;
  readonly onBid: (amount: number) => void;
  readonly onBack?: () => void;
  readonly error?: string | null;
}

/** The turn phrase for the status line, from the server's `actor` (no rule re-derived). */
function turnText(session: SessionView, seat: PlayerId): string {
  if (session.actor === null) {
    if (session.result === null) return "the match is over";
    return session.result.result === "draw"
      ? "Draw"
      : session.result.result === seat
        ? "You win"
        : `${session.result.result} wins`;
  }
  const mine = session.actor === seat;
  const bidding = session.phase === "bidding" || session.phase === "roundOver";
  if (mine) return bidding ? "Your bid" : "Your turn";
  return bidding ? `${session.actor} is bidding` : `${session.actor}'s turn`;
}

export function OnlineMatch({ projection, onPlay, onBid, onBack, error }: OnlineMatchProps) {
  const session = projection.session;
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

  // Gate on the server-pushed `phase` (RVW-710), never on `legalBids.length`: an empty bid
  // list during bidding must not be read as "play is allowed".
  const bidding = session.phase === "bidding" && session.yourTurn;
  const canPlay = session.phase === "playerTurn" && session.yourTurn;

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <p style={{ margin: 0, color: colors.text }}>
        Room <strong style={{ letterSpacing: "0.15em" }}>{projection.code}</strong> · you are {projection.seat}
      </p>
      <p role="status" style={{ margin: 0, color: colors.text }}>
        Round {session.round} of 3 — {turnText(session, projection.seat)}
      </p>

      <table style={{ borderCollapse: "collapse", color: colors.text }} aria-label="Points">
        <thead>
          <tr>
            <th scope="col" style={{ textAlign: "left", padding: "0.25rem 0.5rem" }}>Player</th>
            <th scope="col" style={{ textAlign: "left", padding: "0.25rem 0.5rem" }}>Points</th>
            <th scope="col" style={{ textAlign: "left", padding: "0.25rem 0.5rem" }}>Cards</th>
          </tr>
        </thead>
        <tbody>
          {session.players.map((player) => (
            <tr key={player}>
              <th scope="row" style={{ textAlign: "left", padding: "0.25rem 0.5rem" }}>
                {player}
                {player === projection.seat ? " (you)" : ""}
              </th>
              <td style={{ padding: "0.25rem 0.5rem" }}>{session.roundScores[player] ?? 0}</td>
              <td style={{ padding: "0.25rem 0.5rem" }}>{session.handCounts[player] ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {bidding && (
        <div role="group" aria-label="Your bid" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {session.legalBids.map((amount) => (
            <button key={amount} type="button" onClick={() => onBid(amount)} style={overlayButtonStyle()}>
              Bid {amount}
            </button>
          ))}
        </div>
      )}

      <div>
        <h3 style={{ margin: "0.5rem 0", color: colors.text }}>Your hand</h3>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {session.hand.map((card) => (
            <button
              key={cardLabel(card)}
              type="button"
              disabled={!canPlay}
              onClick={() => onPlay(card)}
              style={{ ...cardFace, cursor: canPlay ? "pointer" : "not-allowed" }}
            >
              {cardLabel(card)}
            </button>
          ))}
        </div>
      </div>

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
