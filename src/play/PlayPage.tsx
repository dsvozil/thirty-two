// The play page container (DES-005/DES-007), generalised to 2–5 seats (TASK-025 / DEC-028)
// and extended with the bidding step + the minimal points display (TASK-007 / DEC-029).
// It owns the interactive `MatchSession` in a single reducer and dispatches intents to the
// pure session module — it holds view state only and never re-implements a rule (REQ-007 AC6).
import { useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import {
  Player1,
  RuleError,
  actingSide,
  applyBotPlay,
  biddingContext,
  bidVsMax,
  botDecisionView,
  botSeats,
  botStep,
  currentTrickBest,
  finishedTricks,
  isBidding,
  isBlindRound,
  isLeading,
  lastResolvedTrick,
  legalBids,
  matchRounds,
  placeBid,
  playerPlay,
  resolvedTrickNumber,
  roundProgress,
  roundResults,
  roundSize,
  scoredPoints,
  startMatch,
  tricksWon,
  type Card,
  type CardChooser,
  type Difficulty,
  type MatchSession,
  type PlayerId,
} from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "./BidVsMaxBadge";
import { BiddingStep } from "./BiddingStep";
import { BlindHand } from "./BlindHand";
import { BotHand } from "./BotHand";
import { PlayerHand } from "./PlayerHand";
import { Scoreboard } from "./Scoreboard";
import { StatusRegion } from "./StatusRegion";
import { Table } from "./Table";
import { TrickHistory } from "./TrickHistory";
import TrickResultOverlay from "./TrickResultOverlay";
import { cardLabel, seatName } from "./labels";
import { seatIdentity, tintFor as makeTintFor } from "./seatIdentity";

/**
 * The fixed, generic error message (RVW-097 / RVW-104): a caught `RuleError` renders it
 * verbatim — session/hand state is never interpolated, so an error cannot leak a card id
 * (REQ-007 AC7).
 */
export const GENERIC_ERROR = "That move was not allowed — choose another card.";

/** The page's state: the session plus the last caught error (null when there is none). */
export interface PlayState {
  readonly session: MatchSession;
  readonly error: string | null;
}

export type PlayAction =
  | { readonly type: "play"; readonly card: Card }
  | { readonly type: "bid"; readonly amount: number }
  | { readonly type: "bot-step" }
  | { readonly type: "bot-play"; readonly card: Card }
  | { readonly type: "new-match"; readonly session: MatchSession };

/**
 * The reducer: the ONLY place the session advances. A `RuleError` from the session is
 * caught and surfaced as the fixed generic message; the session is left unchanged
 * (fail-closed).
 */
export function playReducer(state: PlayState, action: PlayAction): PlayState {
  switch (action.type) {
    case "play":
      return applyAction(state, () => playerPlay(state.session, action.card));
    case "bid":
      return applyAction(state, () => placeBid(state.session, action.amount));
    case "bot-step":
      return applyAction(state, () => botStep(state.session));
    case "bot-play":
      // The async LLM path chose `card` for the acting bot (TASK-009); the session applies it.
      return applyAction(state, () => applyBotPlay(state.session, action.card));
    case "new-match":
      return { session: action.session, error: null };
  }
}

function applyAction(state: PlayState, run: () => MatchSession): PlayState {
  try {
    return { session: run(), error: null };
  } catch (error) {
    if (error instanceof RuleError) return { ...state, error: GENERIC_ERROR };
    throw error;
  }
}

/**
 * The bare turn phrase, without a leading capital: `your bid` / a seat's `Player2's bid`,
 * or `you lead` / `your turn` / `Player2 leads` / `Player2's turn` (RVW-507 — the single home
 * of the wording shared by the status line and the menu's context line), or `null` at match
 * over.
 */
function turnPhrase(session: MatchSession): string | null {
  const actor = actingSide(session);
  if (actor === null) return null;
  const isHuman = actor === session.human;
  const name = isHuman ? "you" : seatName(actor, session.human);
  if (isBidding(session)) {
    return isHuman ? "your bid" : `${name}'s bid`;
  }
  const leading = isLeading(session);
  if (isHuman) return leading ? "you lead" : "your turn";
  return leading ? `${name} leads` : `${name}'s turn`;
}

/** Whose turn it is, as display text (null once the match is over). */
export function turnText(session: MatchSession): string | null {
  const phrase = turnPhrase(session);
  return phrase === null ? null : phrase[0]!.toUpperCase() + phrase.slice(1);
}

/** The latest bid of the round, as display text (`You bid 1` / `Player2 bids 0`) — or null. */
export function latestBidText(session: MatchSession): string | null {
  const last = session.bids[session.bids.length - 1];
  if (last === undefined) return null;
  return last.player === session.human
    ? `You bid ${last.amount}`
    : `${seatName(last.player, session.human)} bids ${last.amount}`;
}

/** The menu's context-line turn phrase: `your turn` / a seat's turn / a match-over note. */
export function menuTurnText(session: MatchSession): string {
  return turnPhrase(session) ?? "the match is over";
}

/** The last trick's result line (`You take the trick with A♥`), or null. */
export function resultText(session: MatchSession): string | null {
  const trick = lastResolvedTrick(session);
  if (trick === null || trick.winner === undefined) return null;
  const winnerPlay = trick.plays.find((play) => play.player === trick.winner);
  if (winnerPlay === undefined) return null;
  const who =
    trick.winner === session.human
      ? "You take"
      : `${seatName(trick.winner, session.human)} takes`;
  return `${who} the trick with ${cardLabel(winnerPlay.card)}`;
}

/** The final match summary (match end only), e.g. `You win — points You 21 · Player2 22`. */
export function summaryText(session: MatchSession): string | null {
  if (session.phase !== "matchOver" || session.result === null) return null;
  const { result, points } = session.result;
  const outcome =
    result === "draw"
      ? "Draw"
      : result === session.human
        ? "You win"
        : `${seatName(result, session.human)} wins`;
  const tally = session.players
    .map((player) => `${seatName(player, session.human)} ${points[player] ?? 0}`)
    .join(" · ");
  return `${outcome} — points ${tally}`;
}

export interface PlayPageProps {
  /** How a fresh match is created. Defaults to a real shuffle of `playerCount` seats. */
  readonly createSession?: () => MatchSession;
  /** How many players a default match starts with (2–5). Default 2. */
  readonly playerCount?: number;
  /** The bots' bid policy for a default match (REQ-015). Default `"expected"`. */
  readonly difficulty?: Difficulty;
  /** Chosen display names per seat (TASK-011 / DEC-009) — the engine aliases stay internal. */
  readonly displayNames?: Readonly<Record<PlayerId, string>>;
  /** How long a bot "thinks" before playing (ms). Default {@link DEFAULT_BOT_MOVE_DELAY_MS}; tests pass 0. */
  readonly botMoveDelayMs?: number;
  /** Opens the pause menu — wired to the header's `Menu` control (REQ-008 AC3/RVW-150). */
  readonly onOpenMenu?: (opener: HTMLElement) => void;
  /** Opens the help overlay — wired to the header's "How to play" control (TASK-056 / REQ-008
   * AC8), the single in-match help entry (TASK-066). */
  readonly onHelp?: (opener: HTMLElement) => void;
  /**
   * Reports the current round + whose turn + the match's round count, for the menu's context
   * line and the help screen's round line (RVW-153 / RVW-166 / RVW-801).
   */
  readonly onMatchContext?: (context: {
    round: number;
    turn: string;
    over: boolean;
    rounds: number;
  }) => void;
  /** While true the bots do not play: the overlay is a PAUSE menu (DES-010). */
  readonly paused?: boolean;
  /**
   * An optional LLM card chooser (REQ-019, TASK-009). When provided, a bot's PLAY turn is
   * decided by the async chooser (which itself falls back to the rule-based bot on failure);
   * bidding stays rule-based. Absent → the pure rule-based bot, unchanged.
   */
  readonly llm?: CardChooser;
}

/**
 * How long a bot "thinks" before answering, so its turn is visible (RVW-017). 350 ms is a
 * deliberate, brisk pause — long enough to read the turn line, short enough to keep the
 * match flowing (RVW-133). Exported so a test can pin the applied delay, not just its name.
 */
export const DEFAULT_BOT_MOVE_DELAY_MS = 350;

/** A play-page header action button (keeps the >= 44px touch floor — REQ-018 AC2 / RVW-158). */
function headerButtonStyle(): CSSProperties {
  return { padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" };
}

export default function PlayPage({
  playerCount = 2,
  difficulty = "expected",
  displayNames,
  createSession = () => startMatch(Math.random, playerCount, Player1, difficulty),
  botMoveDelayMs = DEFAULT_BOT_MOVE_DELAY_MS,
  onOpenMenu,
  onHelp,
  onMatchContext,
  paused = false,
  llm,
}: PlayPageProps) {
  const [state, dispatch] = useReducer(
    playReducer,
    undefined,
    (): PlayState => ({ session: createSession(), error: null }),
  );
  const [selected, setSelected] = useState<string | null>(null);
  // RVW-162: the header's New match must not discard a live match on a single click — it asks
  // for the same explicit confirmation the pause menu does (REQ-008 AC6).
  const [confirmingNew, setConfirmingNew] = useState(false);
  const { session, error } = state;
  const bidding = isBidding(session);
  const humanTurn = !bidding && actingSide(session) === session.human;
  const humanBidding = bidding && actingSide(session) === session.human;
  const tallies = tricksWon(session);
  const points = scoredPoints(session);
  const results = roundResults(session);
  // RVW-926: the finished tricks, the opponent seats and the round-scored flag come from the
  // SHARED selectors (the online view consumes the same ones), so the two views cannot drift.
  const finished = finishedTricks(session);
  const opponents = botSeats(session.players, session.human);
  // RVW-948: the in-match header's "Round N of M · trick x/y" progress (a pure selector).
  const progress = roundProgress(session);

  // RVW-115: the played button unmounts and the rest disable, so focus would fall back to
  // <body>. After a play we move focus deliberately — to the first remaining enabled card
  // when the hand is interactive, otherwise to the status region (tabIndex={-1}) — and
  // NEVER while the hand is disabled (no focus stealing).
  const handRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  const confirmNewRef = useRef<HTMLButtonElement>(null);
  // TASK-053 (REQ-007 AC9 / DES-024): the trick-result overlay opens when a trick RESOLVES
  // mid-round. `resolvedCountRef` remembers the finished-trick count across renders (`null` on
  // the first render, so a resumed/reloaded session never pops the overlay for an old trick);
  // `resultOpenerRef` is the control focus returns to when the overlay is dismissed.
  const [resultOpen, setResultOpen] = useState(false);
  const resolvedCountRef = useRef<number | null>(null);
  const resultOpenerRef = useRef<HTMLElement | null>(null);
  // RVW-942: set when the overlay is dismissed, so the focus-restore effect runs after the
  // board's `inert` has been lifted (see the effect below).
  const restoreFocus = useRef(false);

  // Focus moves to the confirmation's confirm control when it opens (keyboard-operable).
  useEffect(() => {
    if (confirmingNew) confirmNewRef.current?.focus();
  }, [confirmingNew]);

  // Each bot acts on its turn (bid or play), after a short pause so its turn is visible
  // (RVW-017). While the overlay is open the page is PAUSED, so no bot advances behind the
  // dialog. With an LLM chooser (TASK-009) a bot's PLAY turn asks the chooser asynchronously;
  // a stale answer is dropped via `cancelled` if the page moved on. Bidding stays rule-based.
  useEffect(() => {
    if (paused || resultOpen) return undefined;
    const actor = actingSide(session);
    if (actor === null || actor === session.human) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      const view = llm !== undefined && !isBidding(session) ? botDecisionView(session) : null;
      if (view === null) {
        dispatch({ type: "bot-step" });
        return;
      }
      llm!(view)
        .then((card) => {
          if (!cancelled) dispatch({ type: "bot-play", card });
        })
        .catch(() => {
          if (!cancelled) dispatch({ type: "bot-step" });
        });
    }, botMoveDelayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session, botMoveDelayMs, paused, llm, resultOpen]);

  // Report the round + whose turn + whether the match is over, for the menu's context line
  // (RVW-153 / RVW-166). App owns the menu, so the summary is pushed up rather than the session.
  useEffect(() => {
    onMatchContext?.({
      round: session.round,
      turn: menuTurnText(session),
      over: session.phase === "matchOver",
      rounds: matchRounds(session),
    });
  }, [session, onMatchContext]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const firstCard = handRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])");
    if (firstCard) firstCard.focus();
    else statusRef.current?.focus();
  }, [session]);

  // TASK-053 (REQ-007 AC9 / DES-024): when a trick RESOLVES, open the trick-result overlay. A
  // trick resolves when the finished-trick count grows (a completed round moves its tricks from
  // `roundTricks` into `history`, so the count still grows by one). RVW-928: the overlay is shown
  // UNCONDITIONALLY, including for a round's FINAL trick (REQ-007 AC9 is unconditional) — the
  // old `roundOver`/`matchOver` suppression is gone; `lastResolvedTrick` still returns the
  // just-resolved trick at those boundaries. Declared AFTER the pending-focus effect so the
  // opener is the control the play moved focus to. The view adds no rule (REQ-007 AC6).
  useEffect(() => {
    const count = finished.length;
    if (resolvedCountRef.current === null) {
      resolvedCountRef.current = count; // first render — announce nothing for an existing trick
      return;
    }
    if (count > resolvedCountRef.current) {
      resolvedCountRef.current = count;
      const trick = lastResolvedTrick(session);
      if (trick !== null && trick.winner !== undefined) {
        resultOpenerRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setResultOpen(true);
      }
    } else {
      resolvedCountRef.current = count;
    }
  }, [finished.length, session]);

  // RVW-942: while the result overlay is open the board is `inert`/`aria-hidden`, so a covered
  // control is neither focusable nor announced (SC 2.4.3 / 1.3.2 — mirrors App's pattern).
  // Focus is restored AFTER that inert is lifted (a real browser ignores `.focus()` on an inert
  // element), so the restore is deferred to an effect rather than done synchronously in the
  // dismiss handler.
  useEffect(() => {
    if (resultOpen || !restoreFocus.current) return;
    restoreFocus.current = false;
    const opener = resultOpenerRef.current;
    if (opener !== null && opener.isConnected) opener.focus();
    else statusRef.current?.focus();
    resultOpenerRef.current = null;
  }, [resultOpen]);

  function handlePlay(card: Card): void {
    setSelected(null);
    pendingFocus.current = true;
    dispatch({ type: "play", card });
  }

  function handleBid(amount: number): void {
    setSelected(null);
    pendingFocus.current = true;
    dispatch({ type: "bid", amount });
  }

  // The confirmed New match (RVW-162): only called once the player confirms, so the existing
  // match is discarded knowingly.
  function handleConfirmedNewMatch(): void {
    setConfirmingNew(false);
    setSelected(null);
    dispatch({ type: "new-match", session: createSession() });
  }

  // TASK-053 (REQ-007 AC9): dismiss the trick-result overlay on any click/tap, Continue, or Esc.
  // RVW-942: focus restoration is DEFERRED to the effect above, which runs after the board's
  // `inert` is lifted — restoring to the control focused when the overlay opened (falling back
  // to the status region if that control has since unmounted — REQ-103).
  function handleDismissResult(): void {
    restoreFocus.current = true;
    setResultOpen(false);
  }

  // The round's bidding context — whether the human bids last and the equalising value
  // removed in that case — is read from the engine selector, NOT re-derived here (RVW-501 /
  // RVW-564 / REQ-007 AC6); the offered set comes from `legalBids(session)`.
  const biddingCtx = biddingContext(session);

  // TASK-052 / REQ-020 / DES-025: the blind rule covers **round 1 and the final round** — the
  // single source is the session selector `isBlindRound` (0-based; `session.round − 1`), so the
  // page holds no rule of its own (REQ-007 AC6). It applies to BIDDING information only: every
  // opponent's hand is revealed (each in its own seat area) and the player's own hand is hidden.
  // In the other rounds and during play, the player's own (playable) hand is shown.
  const blindRound = isBlindRound(session.round - 1, matchRounds(session)) && bidding;
  // TASK-051 / RVW-926: each seat's light tint from the shared seat-index helper, so the local
  // and online views read the same mapping (DES-026).
  const tintFor = makeTintFor(session.players);
  // TASK-075 (REQ-007 AC10 / REQ-010 / REQ-011 / REQ-103): the human's own seat identity and live
  // bid/tricks, rendered in the HAND panel ONLY (no other panel repeats them — TASK-073 made the
  // points panel a lean leaderboard). The values come from the same `roundResults` selector and
  // the engine's `outcome` the opponents' pane uses (TASK-068: neutral until the round is scored —
  // never the +10 bonus). The seat index drives both the swatch and the name (DES-026).
  const humanIdentity = seatIdentity(
    session.players.indexOf(session.human),
    session.human,
    session.human,
    displayNames,
  );
  const humanResult = results[session.human];

  // TASK-053 (REQ-007 AC9): the just-resolved trick the overlay shows — read from the session
  // selector, never reached for directly (REQ-007 AC6). Null before a trick has resolved.
  const resultTrick = resultOpen ? lastResolvedTrick(session) : null;

  return (
    <main
      className="play-page"
      style={{
        color: colors.text,
        background: colors.background,
      }}
    >
      {/* RVW-942: while the trick-result overlay is open the whole board is `inert` (mirroring
          App's overlay pattern, RVW-148), so a covered control is neither focusable nor
          announced (SC 2.4.3 / 1.3.2) — `inert` removes the subtree from the a11y tree too.
          The overlay itself sits OUTSIDE this wrapper below. */}
      <div className="play-board" inert={resultOpen}>
      <header className="game-header">
        <h1 style={{ margin: 0 }}>Thirty-Two</h1>
        {/* RVW-948: the in-match appbar meta — the round of the match and the trick of the
            round (REQ-008 header; the same pyramid/round arithmetic as the status region). */}
        <p className="game-header-meta" style={{ margin: 0, color: colors.text, fontSize: "0.85rem" }}>
          Round {progress.round} of {progress.rounds} · trick {progress.trick}/{progress.tricks}
          {/* TASK-077 (REQ-010 AC7 / REQ-007 / REQ-103): while PLAYING the round's bids are final —
              keep the bid-vs-max pressure visible on the round line, not only while bidding. Same
              shared `BidVsMaxBadge` + engine `bidVsMax` selector (no rule re-derived, REQ-007 AC6);
              the +/− sign is the non-colour cue (REQ-103). Hidden before bidding starts (during
              `bidding`/`roundOver` the BiddingStep or the bid-run paragraph carries it instead). */}
          {!bidding && (
            <>
              {" · "}
              <BidVsMaxBadge bidVsMax={bidVsMax(session)} /> of {roundSize(session)} cards bid
            </>
          )}
        </p>
        <div className="game-header-actions">
          <button
            type="button"
            onClick={(event) => onOpenMenu?.(event.currentTarget)}
            style={headerButtonStyle()}
          >
            Menu
          </button>
          {/* TASK-056 / REQ-008 AC8 / DES-029: an in-match "How to play" control of the SAME
              control type/role as "New match", adjacent in this header row, opens the help
              overlay (REQ-009) — the rules stay reachable without pausing (DEC-023). */}
          <button
            type="button"
            onClick={(event) => onHelp?.(event.currentTarget)}
            style={headerButtonStyle()}
          >
            How to play
          </button>
          <button type="button" onClick={() => setConfirmingNew(true)} style={headerButtonStyle()}>
            New match
          </button>
        </div>
      </header>

      {/* RVW-162: the header's New match asks first — the live match is never discarded silently. */}
      {confirmingNew && (
        <div
          role="alertdialog"
          aria-label="Confirm new match"
          style={{
            margin: "1rem 0",
            padding: "1rem",
            border: `1px solid ${colors.cardBorder}`,
            borderRadius: 12,
            background: colors.tableSurface,
          }}
        >
          <p style={{ marginTop: 0, color: colors.text }}>
            Start a new match? The current match will be discarded.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <button
              ref={confirmNewRef}
              type="button"
              onClick={handleConfirmedNewMatch}
              style={headerButtonStyle()}
            >
              Start new match
            </button>
            <button type="button" onClick={() => setConfirmingNew(false)} style={headerButtonStyle()}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <StatusRegion
        regionRef={statusRef}
        round={session.round}
        rounds={matchRounds(session)}
        turn={turnText(session)}
        bid={latestBidText(session)}
        result={resultText(session)}
        summary={summaryText(session)}
      />

      {error !== null && (
        <p role="alert" style={{ textAlign: "center", color: colors.text }}>
          {error}
        </p>
      )}

      {/* TASK-049 (REQ-018): the opponents' hands share ONE wrapping row — on a phone they
          stay visible side by side instead of each stacking as a full-width block that pushes
          the table and the player's own hand below the fold.
          TASK-050/TASK-052 (REQ-020): in a blind round (round 1 and the final round) their cards
          are shown face-up.
          TASK-051: each seat's hand carries its light tint.
          TASK-055 (REQ-007 AC10): otherwise a hidden hand is a COMPACT PANE — the seat identity,
          its card count, its bid and its tricks — never a face-down card row. The seat index
          drives both the swatch and the name (DES-026), and the current-round bid/tricks come
          from the session's `roundResults` selector (the view resolves no rule — REQ-007 AC6). */}
      <div className="bot-hands">
        {opponents.map((seat) => {
          const identity = seatIdentity(
            session.players.indexOf(seat),
            seat,
            session.human,
            displayNames,
          );
          const result = results[seat];
          return (
            <BotHand
              key={seat}
              count={session.hands[seat]?.length ?? 0}
              cards={blindRound ? (session.hands[seat] ?? []) : undefined}
              tint={identity.color}
              name={identity.name}
              tag={identity.tag}
              bid={result?.bid ?? null}
              tricks={result?.tricks ?? 0}
              // RVW-924: the engine's outcome drives the hit/miss colour (no re-derivation).
              outcome={result?.outcome ?? null}
              label={`${identity.name} hand`}
            />
          );
        })}
      </div>

      {/* REQ-010 AC7 / RVW-941: the bid-vs-max badge is shown whenever the round is BIDDING —
          including while the BOTS bid, so the running total stays visible exactly when it
          changes. On the human's own turn the BiddingStep carries it (no duplicate). */}
      {bidding && !humanBidding && (
        <p style={{ margin: "0 0 0.75rem", color: colors.text }}>
          <BidVsMaxBadge bidVsMax={bidVsMax(session)} />{" "}
          <span>of {roundSize(session)} cards bid</span>
        </p>
      )}

      {bidding ? (
        humanBidding ? (
          <BiddingStep
            tricks={roundSize(session)}
            legalBids={legalBids(session)}
            isLast={biddingCtx.isLast}
            equaliser={biddingCtx.equaliser}
            bidVsMax={bidVsMax(session)}
            onBid={handleBid}
          />
        ) : null
      ) : (
        <Table
          plays={session.trick?.plays ?? []}
          players={session.players}
          human={session.human}
          names={displayNames}
          tintFor={tintFor}
        />
      )}

      {blindRound ? (
        // TASK-076 (REQ-007 / REQ-010 / REQ-011 / REQ-103): the human's OWN bid/tricks pane is
        // shown in a blind round too (the shared `BlindHand` = the shared `SeatPane` + the blind
        // note), so the per-seat overview is present in EVERY round. Same identity + engine
        // `outcome` as the non-blind hand panel and the opponents' panes (DES-026 / TASK-068).
        <BlindHand
          name={humanIdentity.name}
          tag={humanIdentity.tag}
          tint={tintFor(session.human)}
          count={session.hands[session.human]?.length ?? 0}
          bid={humanResult?.bid ?? null}
          tricks={humanResult?.tricks ?? 0}
          outcome={humanResult?.outcome ?? null}
        />
      ) : (
        <PlayerHand
          sectionRef={handRef}
          cards={session.hands[session.human] ?? []}
          interactive={humanTurn}
          selectedId={selected}
          tint={tintFor(session.human)}
          // TASK-062 (REQ-007 AC6 / REQ-002): only while the human is ANSWERING — the selector
          // returns the open trick's best card (null when leading), so the splitter is the engine's
          // rule, not the view's.
          currentBest={humanTurn ? currentTrickBest(session) : null}
          // TASK-075 (REQ-007 AC10): the human's own seat identity + live bid/tricks — the pane the
          // opponents' hidden hands show (shared `SeatPane`). No count (the cards are visible) and
          // no duplicated bid/tricks elsewhere. TASK-068: `outcome` is null until the round is
          // scored, so the tricks stay neutral mid-round (never the +10 bonus).
          status={{
            name: humanIdentity.name,
            tag: humanIdentity.tag,
            bid: humanResult?.bid ?? null,
            tricks: humanResult?.tricks ?? 0,
            outcome: humanResult?.outcome ?? null,
          }}
          onSelect={setSelected}
          onPlay={handlePlay}
        />
      )}

      {/* TASK-073: the lean points panel — seat identity + total points only (the bids/tricks
          live in the compact pane and the round-sumup overlay). */}
      <Scoreboard
        players={session.players}
        human={session.human}
        points={points}
        tricksWon={tallies}
        names={displayNames}
        result={session.result}
      />

      <TrickHistory
        tricks={finished}
        human={session.human}
        players={session.players}
        names={displayNames}
      />
      </div>

      {/* TASK-053 (REQ-007 AC9 / DES-024): the trick-result overlay, shown over the preserved
          board after a trick resolves. It sits OUTSIDE the inert board wrapper (RVW-942).
          Dismissible by any click, Continue, or Esc. */}
      {resultTrick !== null && resultTrick.winner !== undefined && (
        <TrickResultOverlay
          trick={resultTrick}
          players={session.players}
          human={session.human}
          names={displayNames}
          results={results}
          round={session.round}
          // RVW-928: the round's FINAL trick still reads as its last trick (roundTricks is
          // emptied into history at the boundary), so the shared selector is used here.
          trickNumber={resolvedTrickNumber(session)}
          tintFor={tintFor}
          onDismiss={handleDismissResult}
        />
      )}
    </main>
  );
}
