// The play page container (DES-005/DES-007), generalised to 2–5 seats (TASK-025 / DEC-028).
// It owns the interactive `MatchSession` in a single reducer and dispatches intents to the
// pure session module — it holds view state only and never re-implements a rule (REQ-007 AC6).
import { useEffect, useReducer, useRef, useState } from "react";
import {
  ROUNDS,
  RuleError,
  actingSide,
  botStep,
  isLeading,
  lastResolvedTrick,
  playerPlay,
  startMatch,
  tricksWon,
  type Card,
  type MatchSession,
} from "../game";
import { colors } from "../theme";
import { BotHand } from "./BotHand";
import { PlayerHand } from "./PlayerHand";
import { Scoreboard } from "./Scoreboard";
import { StatusRegion } from "./StatusRegion";
import { Table } from "./Table";
import { cardLabel, seatName } from "./labels";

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
  | { readonly type: "bot-step" }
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
    case "bot-step":
      return applyAction(state, () => botStep(state.session));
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

/** Whose turn it is, as display text (null once the match is over). */
export function turnText(session: MatchSession): string | null {
  const actor = actingSide(session);
  if (actor === null) return null;
  const leading = isLeading(session);
  if (actor === session.human) return leading ? "You lead" : "Your turn";
  const name = seatName(actor, session.human);
  return leading ? `${name} leads` : `${name}'s turn`;
}

/** The menu's context-line turn phrase: `your turn` / a seat's turn / a match-over note. */
export function menuTurnText(session: MatchSession): string {
  const actor = actingSide(session);
  if (actor === null) return "the match is over";
  return actor === session.human ? "your turn" : `${seatName(actor, session.human)}'s turn`;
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

/** The final match summary (match end only), e.g. `You win — tricks You 4 · Player2 2`. */
export function summaryText(session: MatchSession): string | null {
  if (session.phase !== "matchOver" || session.result === null) return null;
  const { result, tricksWon: finalTricks } = session.result;
  const outcome =
    result === "draw"
      ? "Draw"
      : result === session.human
        ? "You win"
        : `${seatName(result, session.human)} wins`;
  const tally = session.players
    .map((player) => `${seatName(player, session.human)} ${finalTricks[player] ?? 0}`)
    .join(" · ");
  return `${outcome} — tricks ${tally}`;
}

export interface PlayPageProps {
  /** How a fresh match is created. Defaults to a real shuffle of `playerCount` seats. */
  readonly createSession?: () => MatchSession;
  /** How many players a default match starts with (2–5). Default 2. */
  readonly playerCount?: number;
  /** How long a bot "thinks" before playing (ms). Default {@link DEFAULT_BOT_MOVE_DELAY_MS}; tests pass 0. */
  readonly botMoveDelayMs?: number;
  /** Opens the pause menu — wired to the header's `Menu` control (REQ-008 AC3/RVW-150). */
  readonly onOpenMenu?: (opener: HTMLElement) => void;
  /** Reports the current round + whose turn, for the menu's context line (RVW-153). */
  readonly onMatchContext?: (context: { round: number; turn: string }) => void;
  /** While true the bots do not play: the overlay is a PAUSE menu (DES-010). */
  readonly paused?: boolean;
}

/**
 * How long a bot "thinks" before answering, so its turn is visible (RVW-017). 350 ms is a
 * deliberate, brisk pause — long enough to read the turn line, short enough to keep the
 * match flowing (RVW-133). Exported so a test can pin the applied delay, not just its name.
 */
export const DEFAULT_BOT_MOVE_DELAY_MS = 350;

export default function PlayPage({
  playerCount = 2,
  createSession = () => startMatch(Math.random, playerCount),
  botMoveDelayMs = DEFAULT_BOT_MOVE_DELAY_MS,
  onOpenMenu,
  onMatchContext,
  paused = false,
}: PlayPageProps) {
  const [state, dispatch] = useReducer(
    playReducer,
    undefined,
    (): PlayState => ({ session: createSession(), error: null }),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const { session, error } = state;
  const humanTurn = actingSide(session) === session.human;
  const tallies = tricksWon(session);
  const botSeats = session.players.filter((player) => player !== session.human);

  // RVW-115: the played button unmounts and the rest disable, so focus would fall back to
  // <body>. After a play we move focus deliberately — to the first remaining enabled card
  // when the hand is interactive, otherwise to the status region (tabIndex={-1}) — and
  // NEVER while the hand is disabled (no focus stealing).
  const handRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);

  // Each bot plays on its turn, after a short pause so its turn is visible (RVW-017). While the
  // overlay is open the page is PAUSED, so no bot advances behind the dialog.
  useEffect(() => {
    if (paused) return undefined;
    const actor = actingSide(session);
    if (actor === null || actor === session.human) return undefined;
    const timer = setTimeout(() => dispatch({ type: "bot-step" }), botMoveDelayMs);
    return () => clearTimeout(timer);
  }, [session, botMoveDelayMs, paused]);

  // Report the round + whose turn for the menu's context line (RVW-153). App owns the menu,
  // so the summary is pushed up rather than the session itself.
  useEffect(() => {
    onMatchContext?.({ round: session.round, turn: menuTurnText(session) });
  }, [session, onMatchContext]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const firstCard = handRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])");
    if (firstCard) firstCard.focus();
    else statusRef.current?.focus();
  }, [session]);

  function handlePlay(card: Card): void {
    setSelected(null);
    pendingFocus.current = true;
    dispatch({ type: "play", card });
  }

  function handleNewMatch(): void {
    setSelected(null);
    dispatch({ type: "new-match", session: createSession() });
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        maxWidth: 720,
        margin: "0 auto",
        padding: "2rem 1rem",
        fontFamily: "system-ui, sans-serif",
        color: colors.text,
        background: colors.background,
      }}
    >
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h1 style={{ margin: 0 }}>Thirty-Two</h1>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button
            type="button"
            onClick={(event) => onOpenMenu?.(event.currentTarget)}
            style={{ padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" }}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={handleNewMatch}
            style={{ padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" }}
          >
            New match
          </button>
        </div>
      </header>

      <StatusRegion
        regionRef={statusRef}
        round={session.round}
        rounds={ROUNDS}
        turn={turnText(session)}
        result={resultText(session)}
        summary={summaryText(session)}
      />

      {error !== null && (
        <p role="alert" style={{ textAlign: "center", color: colors.text }}>
          {error}
        </p>
      )}

      {botSeats.map((seat) => (
        <BotHand
          key={seat}
          count={session.hands[seat]?.length ?? 0}
          label={`${seatName(seat, session.human)} hand`}
        />
      ))}

      <Table plays={session.trick?.plays ?? []} players={session.players} human={session.human} />

      <PlayerHand
        sectionRef={handRef}
        cards={session.hands[session.human] ?? []}
        interactive={humanTurn}
        selectedId={selected}
        onSelect={setSelected}
        onPlay={handlePlay}
      />

      <Scoreboard
        players={session.players}
        human={session.human}
        rounds={session.history}
        tricksWon={tallies}
      />
    </main>
  );
}
