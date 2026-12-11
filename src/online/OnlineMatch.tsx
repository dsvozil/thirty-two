// The online match view (TASK-038 / REQ-017, REQ-016 AC6 / DES-027): a thin client over the
// server's projection (DES-019). It reuses the SAME view components as the local single-human
// game — the bidding step, the trick-result overlay, the history panel, the points panel AND the
// viewer's own hand (`PlayerHand`, with its seat-pane and splitter — TASK-074) — so there is NO
// reduced "minimal" online view. It still re-derives no rule (REQ-007 AC6): the legal bids, the
// bidding context, the per-seat results and the resolved trick all come from the projection the
// server built with the engine's own selectors.
//
// SECURITY (REQ-016 AC5 / DES-030): the view never derives a hidden hand. The only point at which
// another player's hand is rendered is the server's SCOPED `blindReveal` payload, present during a
// blind round's bidding window only — the view simply renders what the server chose to reveal.
import { useEffect, useRef, useState } from "react";
import {
  bidVsMaxFromBids,
  botSeats,
  currentTrickBest,
  finishedTricks,
  isBidding,
  resolvedTrickNumber,
  type Card,
  type PlayerId,
} from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "../play/BidVsMaxBadge";
import { BiddingStep } from "../play/BiddingStep";
import { BlindHand } from "../play/BlindHand";
import { BotHand } from "../play/BotHand";
import { PlayerHand } from "../play/PlayerHand";
import { Scoreboard } from "../play/Scoreboard";
import { StatusRegion } from "../play/StatusRegion";
import { Table } from "../play/Table";
import { TrickHistory } from "../play/TrickHistory";
import TrickResultOverlay from "../play/TrickResultOverlay";
import { cardLabel } from "../play/labels";
import { overlayButtonStyle } from "../play/overlay";
import { seatIdentity, tintFor as makeTintFor } from "../play/seatIdentity";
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
  // RVW-925: the engine's `isBidding` predicate, not an inlined `phase` pair (REQ-007 AC6).
  const bidding = isBidding(session);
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
  // RVW-927: mirror the local page's first-render guard — a client that joins/reconnects while
  // `lastResolvedTrick` is already set must NOT pop the overlay for an already-resolved trick.
  // The overlay only opens when the finished-trick COUNT grows across pushed projections.
  const [showResult, setShowResult] = useState(false);
  // TASK-074: the shared `PlayerHand` uses the deliberate two-step interaction (select, then
  // play — RVW-116), exactly like the local game. This holds the viewer's selected card id.
  const [selected, setSelected] = useState<string | null>(null);
  const resolvedCountRef = useRef<number | null>(null);
  useEffect(() => {
    if (session === null) return;
    const count = finishedTricks(session).length;
    if (resolvedCountRef.current === null) {
      resolvedCountRef.current = count; // first projection — announce nothing for an existing trick
      return;
    }
    if (count > resolvedCountRef.current) {
      resolvedCountRef.current = count;
      setShowResult(true);
    } else {
      resolvedCountRef.current = count;
    }
  }, [session]);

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
  const bidding = isBidding(session) && session.yourTurn;
  const canPlay = session.phase === "playerTurn" && session.yourTurn;
  // The scoped blind reveal (DES-030): present only in a blind round's bidding window.
  const blind = session.blindReveal !== undefined;
  // RVW-926: the projection→props helpers are the SHARED selectors (the same ones PlayPage
  // uses), so the two views cannot drift (REQ-016 AC6).
  const opponents = botSeats(session.players, seat);
  const tintFor = makeTintFor(session.players);
  const finished = finishedTricks(session);
  // TASK-075 / TASK-074: the viewer's own seat identity + live bid/tricks — the SAME pane the
  // opponents' hidden hands show, rendered in the SHARED `PlayerHand` (below), so the online view
  // is at parity with the local hand panel (REQ-016 AC6). The values come from the server's
  // `roundResults`; the seat index drives both the swatch and the name (DES-026).
  const humanIdentity = seatIdentity(session.players.indexOf(seat), seat, seat);
  const humanResult = session.roundResults[seat];

  // The shared trick-result overlay (DES-024): the just-resolved trick from the projection.
  const resolved = session.lastResolvedTrick;
  const resolvedKey =
    resolved !== null && resolved.winner !== undefined
      ? `${session.round}:${resolved.plays.map((play) => `${play.player}${cardLabel(play.card)}`).join(",")}`
      : null;
  const showOverlay =
    showResult &&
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

      {/* TASK-077 (REQ-010 AC7 / REQ-007 / REQ-103 / REQ-016 AC6): while PLAYING the round's bids
          are final — keep the bid-vs-max pressure visible on the round line, exactly like the
          local game, using the SAME shared `BidVsMaxBadge` and the pure `bidVsMaxFromBids` (no
          rule re-derived, REQ-007 AC6); the +/− sign is the non-colour cue (REQ-103). Hidden
          before bidding starts (`isBidding` is true through the bidding window, `roundOver`). */}
      {!isBidding(session) && (
        <p style={{ margin: 0, color: colors.text }}>
          <BidVsMaxBadge bidVsMax={bidVsMaxFromBids(session.bids, session.roundSize)} /> of{" "}
          {session.roundSize} cards bid
        </p>
      )}

      {/* The opponents' hands — the SAME component as the local game: face-up only when the
          server sent a scoped blind reveal, otherwise the compact pane (REQ-007 AC10). */}
      <div className="bot-hands">
        {opponents.map((player) => {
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
              // RVW-924: the engine's outcome, never re-derived from bid/tricks in the view.
              outcome={result?.outcome ?? null}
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
        // TASK-076 / REQ-016 AC6 (DES-027): the viewer's OWN bid/tricks pane is shown in a blind
        // round too — the SAME shared `BlindHand` (`SeatPane` + note) the local page uses, so the
        // per-seat overview is present in every round and the two views stay at parity.
        <BlindHand
          name={humanIdentity.name}
          tag={humanIdentity.tag}
          tint={tintFor(seat)}
          count={session.handCounts[seat] ?? 0}
          bid={humanResult?.bid ?? null}
          tricks={humanResult?.tricks ?? 0}
          outcome={humanResult?.outcome ?? null}
        />
      ) : (
        // TASK-074 / REQ-016 AC6 (DES-027): the viewer's hand is the SHARED `PlayerHand` — the
        // SAME component the local game renders — so the online hand gains the human's own
        // seat-pane (bid + tricks, TASK-075), the sorted-by-value layout and the advisory
        // "beats the trick" splitter (TASK-062), with no reduced online hand. The card colours,
        // the seat tint and the two-step select→play interaction all match the local page.
        <PlayerHand
          cards={session.hand}
          interactive={canPlay}
          selectedId={selected}
          onSelect={setSelected}
          onPlay={(card) => {
            setSelected(null);
            onPlay(card);
          }}
          tint={tintFor(seat)}
          // The splitter is the engine's rule (which card to beat), read from the shared selector
          // (REQ-007 AC6 / TASK-062) — only while the viewer is ANSWERING the open trick.
          currentBest={canPlay ? currentTrickBest(session) : null}
          // The human's own bid/tricks pane (TASK-075) — the ONLY place the viewer's bid/tricks
          // appear (the points panel is a lean leaderboard, TASK-073). The engine's `outcome`
          // stays neutral until the round is scored (TASK-068 — never the +10 bonus mid-round).
          status={{
            name: humanIdentity.name,
            tag: humanIdentity.tag,
            bid: humanResult?.bid ?? null,
            tricks: humanResult?.tricks ?? 0,
            outcome: humanResult?.outcome ?? null,
          }}
        />
      )}

      {/* The shared points panel (Scoreboard, REQ-014 / TASK-073 — a lean leaderboard) and
          history panel (TrickHistory, REQ-013). */}
      <Scoreboard
        players={session.players}
        human={seat}
        points={session.roundScores}
        tricksWon={session.tricksWon}
        result={session.result}
      />

      <TrickHistory tricks={finished} human={seat} players={session.players} />

      {showOverlay && resolved !== null && resolved.winner !== undefined && (
        <TrickResultOverlay
          trick={resolved}
          players={session.players}
          human={seat}
          results={session.roundResults}
          round={session.round}
          trickNumber={resolvedTrickNumber(session)}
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
