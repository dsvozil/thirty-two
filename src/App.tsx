// The application entry and overlay host (DES-010 / DEC-023). App owns the single overlay
// state `Screen`; the play page (and its match session) lives one level below and is NOT
// remounted when an overlay opens or closes, so a paused match resumes unchanged
// (REQ-008 AC4/AC5, TST-058). No router, no new dependency.
import { useEffect, useMemo, useRef, useState } from "react";
import { Player1, createLlmChooser, type CardChooser, type Difficulty, type MatchSession } from "./game";
import PlayPage from "./play/PlayPage";
import Menu from "./play/Menu";
import HelpScreen from "./play/HelpScreen";
import LikesDialog from "./play/LikesDialog";
import OnlinePage from "./online/OnlinePage";
import { createLikesClient, type LikesClient } from "./likes/client";

/** Which overlay (if any) covers the play page. `null` = gameplay, no overlay. */
export type Screen = "menu" | "help" | "online" | "likes" | null;

/** The mid-match summary the menu's context line shows (round + whose turn). */
export interface MatchContext {
  readonly round: number;
  readonly turn: string;
  /** True once the match is over, so the menu's context line can stop saying "in progress" (RVW-166). */
  readonly over: boolean;
  /** The match's round count (the pyramid 2·M), for the menu + help lines (RVW-801/806). */
  readonly rounds: number;
}

export interface AppProps {
  /** How a fresh match is created (forwarded to PlayPage). Defaults to a real shuffle. */
  readonly createSession?: () => MatchSession;
  /** How long the bot "thinks" (forwarded to PlayPage). */
  readonly botMoveDelayMs?: number;
  /** The likes transport for the guestbook overlay (REQ-021) — injected in tests. */
  readonly likesClient?: LikesClient;
}

export default function App({ createSession, botMoveDelayMs, likesClient }: AppProps) {
  // The app OPENS on the menu, before any match exists (REQ-008 AC1).
  const [screen, setScreen] = useState<Screen>("menu");
  const [started, setStarted] = useState(false);
  // The match settings chosen in the menu (REQ-008 AC1 / REQ-012 / REQ-015): the player
  // count (2–5) and the bots' bidding difficulty.
  const [playerCount, setPlayerCount] = useState(2);
  const [difficulty, setDifficulty] = useState<Difficulty>("expected");
  // TASK-011 / DEC-009: the player's display name (the engine alias stays internal). Applied
  // to the human seat; empty falls back to "You".
  const [displayName, setDisplayName] = useState("");
  // Bumped only on a confirmed "New match": a fresh PlayPage (and a fresh deal). It is NOT
  // touched when an overlay opens or closes — that preserves the match (TST-058).
  const [matchKey, setMatchKey] = useState(0);
  const [context, setContext] = useState<MatchContext | null>(null);
  const [menuInitialFocus, setMenuInitialFocus] = useState<"first" | "howToPlay">("first");
  // The optional LLM opponent (REQ-019, TASK-009). The chosen settings live in memory only —
  // the API key is NEVER persisted (REQ-107): it is held here (a useState), used by the chooser
  // as a request header, and never written to storage, logs, the DOM or the URL.
  const [llmEnabled, setLlmEnabled] = useState(false);
  const [llmKey, setLlmKey] = useState("");

  // Rebuild the chooser only when the key or enablement changes; the chooser closes over the
  // key. With no key (or disabled) it is undefined → the pure rule-based bot.
  const llmChooser = useMemo<CardChooser | undefined>(
    () =>
      llmEnabled && llmKey.trim() !== "" ? createLlmChooser({ apiKey: llmKey.trim() }) : undefined,
    [llmEnabled, llmKey],
  );

  // The likes transport (REQ-021). A STABLE instance (created once) so the overlay's load effect
  // does not re-run on every render; injectable so a test renders without a network.
  const likes = useMemo<LikesClient>(() => likesClient ?? createLikesClient(), [likesClient]);

  // The control to return focus to when an overlay closes (RVW-154).
  const openerRef = useRef<HTMLElement | null>(null);
  const previousScreen = useRef<Screen>("menu");

  useEffect(() => {
    // Focus returns to the opener only when an overlay closes back to gameplay.
    if (previousScreen.current !== null && screen === null) {
      const opener = openerRef.current;
      if (opener !== null && opener.isConnected) opener.focus();
    }
    previousScreen.current = screen;
  }, [screen]);

  function handleStart(): void {
    setStarted(true);
    setScreen(null);
  }

  function handleOpenMenu(opener: HTMLElement): void {
    openerRef.current = opener;
    setMenuInitialFocus("first");
    setScreen("menu");
  }

  function handleResume(): void {
    setScreen(null);
  }

  function handleNewMatch(): void {
    setMatchKey((key) => key + 1);
    setScreen(null);
  }

  // Return to the MAIN menu (the landing): leave the current match and show the entry menu
  // again (REQ-008). The header `Menu` control opens the pause overlay — this is its exit
  // back to the landing.
  function handleMainMenu(): void {
    setStarted(false);
    setScreen("menu");
  }

  function handleHelp(opener: HTMLElement): void {
    // RVW-161: only a GAMEPLAY control is the "return-to-game" opener. When the help opens
    // from the Menu its own "How to play" button is unmounted on the next screen, so it must
    // NOT replace the gameplay opener — otherwise menu→help→back→Resume loses focus to <body>.
    if (screen !== "menu") openerRef.current = opener;
    setMenuInitialFocus("howToPlay");
    setScreen("help");
  }

  function handleBackToMenu(): void {
    setScreen("menu");
  }

  // REQ-017: enter the separate online mode (create/join a live room). The local match is
  // untouched — the online mode is its own view (OnlinePage).
  function handlePlayOnline(): void {
    setScreen("online");
  }

  // REQ-021: open the "Leave a like" guestbook over the entry menu.
  function handleLeaveALike(): void {
    setScreen("likes");
  }

  return (
    <>
      {started && (
        // The background is `inert` while an overlay is open, so a covered control cannot be
        // focused or clicked (RVW-148). `inert` is a React 19 boolean attribute.
        <div inert={screen !== null}>
          <PlayPage
            key={matchKey}
            createSession={createSession}
            playerCount={playerCount}
            difficulty={difficulty}
            displayNames={displayName.trim() !== "" ? { [Player1]: displayName.trim() } : undefined}
            botMoveDelayMs={botMoveDelayMs}
            onOpenMenu={handleOpenMenu}
            onHelp={handleHelp}
            onMatchContext={setContext}
            paused={screen !== null}
            llm={llmChooser}
          />
        </div>
      )}
      {screen === "menu" && (
        <Menu
          inMatch={started}
          round={context?.round}
          rounds={context?.rounds}
          turn={context?.turn}
          matchOver={context?.over}
          playerCount={playerCount}
          onPlayerCountChange={setPlayerCount}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          displayName={displayName}
          onDisplayNameChange={setDisplayName}
          llmEnabled={llmEnabled}
          onLlmEnabledChange={setLlmEnabled}
          onLlmKeyChange={setLlmKey}
          initialFocus={menuInitialFocus}
          onStart={handleStart}
          onPlayOnline={handlePlayOnline}
          onLeaveALike={handleLeaveALike}
          onResume={handleResume}
          onNewMatch={handleNewMatch}
          onMainMenu={handleMainMenu}
          onHelp={handleHelp}
        />
      )}
      {/* RVW-801: only a live match has a concrete round count; the entry-menu help stays generic. */}
      {screen === "help" && (
        <HelpScreen onBack={handleBackToMenu} rounds={started ? context?.rounds : undefined} />
      )}
      {screen === "online" && <OnlinePage onBack={handleBackToMenu} displayName={displayName} />}
      {screen === "likes" && <LikesDialog client={likes} onClose={handleBackToMenu} />}
    </>
  );
}
