// The play page container (DES-005/DES-007). It owns the interactive `MatchSession` in a
// single reducer and dispatches intents to the pure session module — it holds view state
// only and never re-implements a rule (REQ-007 AC5).
import { useEffect, useReducer, useState } from "react";
import {
  RuleError,
  actingSide,
  botStep,
  playerPlay,
  startMatch,
  type Card,
  type MatchSession,
  type PlayerId,
  type Trick,
} from "../game";
import { colors } from "../theme";
import { BotHand } from "./BotHand";
import { PlayerHand } from "./PlayerHand";
import { Scoreboard } from "./Scoreboard";
import { StatusRegion } from "./StatusRegion";
import { Table } from "./Table";
import { cardLabel } from "./labels";

/**
 * The fixed, generic error message (RVW-097 / RVW-104): a caught `RuleError` renders it
 * verbatim — session/hand state is never interpolated, so an error cannot leak a card id
 * (REQ-007 AC6).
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

/** The last resolved trick of the match, if any (drives the result line). */
function lastResolvedTrick(session: MatchSession): Trick | null {
  if (session.trick !== null && session.trick.winner !== undefined) return session.trick;
  const fromRound = session.roundTricks[session.roundTricks.length - 1];
  if (fromRound !== undefined && fromRound.winner !== undefined) return fromRound;
  const lastRound = session.history[session.history.length - 1];
  return lastRound?.tricks[lastRound.tricks.length - 1] ?? null;
}

/** Whose turn it is, as display text (null once the match is over). */
export function turnText(session: MatchSession): string | null {
  const actor = actingSide(session);
  if (actor === null) return null;
  const leading = session.trick === null || session.trick.winner !== undefined;
  if (actor === session.human) return leading ? "You lead" : "Your turn";
  return leading ? "The bot leads" : "The bot's turn";
}

/** The last trick's result line (`7♥ beats 3♥ — you take the trick`), or null. */
export function resultText(session: MatchSession): string | null {
  const trick = lastResolvedTrick(session);
  if (trick === null || trick.followerCard === undefined || trick.winner === undefined) return null;
  const winner = trick.winner;
  const winnerCard = winner === trick.leader ? trick.leaderCard : trick.followerCard;
  const loserCard = winner === trick.leader ? trick.followerCard : trick.leaderCard;
  const who = winner === session.human ? "you take the trick" : "the bot takes the trick";
  return `${cardLabel(winnerCard)} beats ${cardLabel(loserCard)} — ${who}`;
}

/** The final match summary (match end only), e.g. `Draw — rounds 1–1, tricks 3–3`. */
export function summaryText(session: MatchSession): string | null {
  if (session.phase !== "matchOver" || session.result === null) return null;
  const { roundsWon, tricksWon, result } = session.result;
  const outcome = result === "draw" ? "Draw" : result === session.human ? "You win" : "The bot wins";
  const youRounds = roundsWon[session.human] ?? 0;
  const botRounds = roundsWon[session.bot] ?? 0;
  const youTricks = tricksWon[session.human] ?? 0;
  const botTricks = tricksWon[session.bot] ?? 0;
  return `${outcome} — rounds ${youRounds}–${botRounds}, tricks ${youTricks}–${botTricks}`;
}

/** The tricks a side has won: the completed rounds plus the round in progress. */
function tricksWonBy(session: MatchSession, player: PlayerId): number {
  let count = 0;
  for (const round of session.history) {
    for (const trick of round.tricks) if (trick.winner === player) count++;
  }
  for (const trick of session.roundTricks) if (trick.winner === player) count++;
  return count;
}

export interface PlayPageProps {
  /** How a fresh match is created. Defaults to a real shuffle with fresh entropy. */
  readonly createSession?: () => MatchSession;
  /** How long the bot "thinks" before playing (ms). Default 350; tests pass 0. */
  readonly botMoveDelayMs?: number;
}

export default function PlayPage({
  createSession = () => startMatch(Math.random),
  botMoveDelayMs = 350,
}: PlayPageProps) {
  const [state, dispatch] = useReducer(
    playReducer,
    undefined,
    (): PlayState => ({ session: createSession(), error: null }),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const { session, error } = state;
  const humanTurn = actingSide(session) === session.human;

  // The bot plays on its turn, after a short pause so its turn is visible (RVW-017).
  useEffect(() => {
    if (actingSide(session) !== session.bot) return undefined;
    const timer = setTimeout(() => dispatch({ type: "bot-step" }), botMoveDelayMs);
    return () => clearTimeout(timer);
  }, [session, botMoveDelayMs]);

  function handlePlay(card: Card): void {
    setSelected(null);
    dispatch({ type: "play", card });
  }

  function handleNewMatch(): void {
    setSelected(null);
    dispatch({ type: "new-match", session: createSession() });
  }

  return (
    <main
      style={{ maxWidth: 720, margin: "2rem auto", fontFamily: "system-ui, sans-serif", color: colors.text }}
    >
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h1 style={{ margin: 0 }}>Thirty-Two</h1>
        <button
          type="button"
          onClick={handleNewMatch}
          style={{ padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" }}
        >
          New match
        </button>
      </header>

      <StatusRegion
        turn={turnText(session)}
        result={resultText(session)}
        summary={summaryText(session)}
      />

      {error !== null && (
        <p role="alert" style={{ textAlign: "center", color: colors.text }}>
          {error}
        </p>
      )}

      <BotHand count={session.hands[session.bot]?.length ?? 0} />

      <Table
        leaderCard={session.trick?.leaderCard ?? null}
        followerCard={session.trick?.followerCard ?? null}
      />

      <PlayerHand
        cards={session.hands[session.human] ?? []}
        interactive={humanTurn}
        selectedId={selected}
        onSelect={setSelected}
        onPlay={handlePlay}
      />

      <Scoreboard
        human={session.human}
        bot={session.bot}
        rounds={session.history}
        tricksHuman={tricksWonBy(session, session.human)}
        tricksBot={tricksWonBy(session, session.bot)}
      />
    </main>
  );
}
