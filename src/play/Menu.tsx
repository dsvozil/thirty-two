// The menu overlay (REQ-008, DES-010): a modal dialog shown over the play page. On load it
// offers a player-count selector (2–5, default 2 — REQ-008 AC1) plus Start match + How to
// play; mid-match it is the PAUSE menu — a context line, Resume (keeps the match), a confirmed
// New match (discards it knowingly) and How to play.
//
// It is view-only chrome: it holds no match state — App owns the overlay state and the
// match settings, and the match lives one level below, unchanged while the menu is open
// (REQ-008 AC5 / TST-058).
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { MAX_PLAYERS, MIN_PLAYERS, type Difficulty } from "../game";
import { colors } from "../theme";
import { dialogPanelStyle, overlayButtonStyle, scrimStyle, trapTab } from "./overlay";

const HEADING_ID = "menu-dialog-title";
// The player-count options derive from the engine's bounds (RVW-505) — no hard-coded list,
// and no dead `disabled` clause.
const PLAYER_COUNTS: readonly number[] = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, index) => MIN_PLAYERS + index,
);
const DIFFICULTIES = ["expected", "simple", "advanced"] as const;
// RVW-602/508: each option carries its concrete consequence — what the bots do.
const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  expected: "Expected — the bot bids to its tricks",
  simple: "Simple — the bot bids a fixed amount",
  advanced: "Advanced — the bot also remembers the cards already played (TASK-015)",
};

export interface MenuProps {
  /** Whether a match is in progress (the pause menu) or not (the entry menu). */
  readonly inMatch?: boolean;
  /** The current round (mid-match) for the context line. */
  readonly round?: number;
  /** Whose turn it is (mid-match) for the context line. */
  readonly turn?: string;
  /** The chosen player count for the next match (2–5) — the entry menu's selector (REQ-008). */
  readonly playerCount?: number;
  /** Sets the player count before a match starts (REQ-008 AC1/AC2). */
  readonly onPlayerCountChange?: (playerCount: number) => void;
  /** The chosen bidding difficulty (REQ-015) — the entry menu's selector. */
  readonly difficulty?: Difficulty;
  /** Sets the bots' bid policy before a match starts (REQ-015 AC1). */
  readonly onDifficultyChange?: (difficulty: Difficulty) => void;
  /** The player's chosen display name (TASK-011 / DEC-009) — the engine alias stays internal. */
  readonly displayName?: string;
  /** Sets the player's display name before a match starts (TASK-011). */
  readonly onDisplayNameChange?: (name: string) => void;
  /** Which control receives focus on open: the first one, or How to play (menu↔help return). */
  readonly initialFocus?: "first" | "howToPlay";
  readonly onStart?: () => void;
  /** Enter the separate online mode (REQ-017) — create/join a room. */
  readonly onPlayOnline?: () => void;
  readonly onResume?: () => void;
  readonly onNewMatch?: () => void;
  /** Leaves the match and returns to the main (entry) menu — the pause overlay's exit. */
  readonly onMainMenu?: () => void;
  readonly onHelp?: (opener: HTMLElement) => void;
}

export default function Menu({
  inMatch = false,
  round,
  turn,
  playerCount = MIN_PLAYERS,
  onPlayerCountChange,
  difficulty = "expected",
  onDifficultyChange,
  displayName = "",
  onDisplayNameChange,
  initialFocus = "first",
  onStart,
  onPlayOnline,
  onResume,
  onNewMatch,
  onMainMenu,
  onHelp,
}: MenuProps) {
  // The New-match confirmation step (REQ-008 AC6) — inline, so the paused match is only
  // discarded once the player explicitly confirms.
  const [confirming, setConfirming] = useState(false);
  const scrimRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const howToPlayRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // RVW-154: focus moves INTO the overlay on open.
  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
      return;
    }
    if (initialFocus === "howToPlay") {
      howToPlayRef.current?.focus();
      return;
    }
    (inMatch ? resumeRef : startRef).current?.focus();
  }, [confirming, inMatch, initialFocus]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      // Esc closes the pause menu only when there is a match to return to (RVW-154).
      if (inMatch) onResume?.();
      return;
    }
    trapTab(event, scrimRef.current);
  }

  return (
    <div ref={scrimRef} style={scrimStyle()} onKeyDown={handleKeyDown}>
      <div role="dialog" aria-modal="true" aria-labelledby={HEADING_ID} style={dialogPanelStyle()}>
        <h2 id={HEADING_ID} style={{ marginTop: 0 }}>
          Menu
        </h2>
        {inMatch ? (
          <>
            {/* RVW-153: the overlay keeps the paused match's status visible. */}
            <p style={{ color: colors.text }}>
              Match in progress — Round {round ?? "?"} of 3{turn !== undefined ? ` · ${turn}` : ""}
            </p>
            <div style={{ display: "grid", gap: "0.5rem", marginTop: "1rem" }}>
              {confirming ? (
                <>
                  <p style={{ color: colors.text }}>
                    Start a new match? The current match will be discarded.
                  </p>
                  <button
                    ref={confirmRef}
                    type="button"
                    onClick={() => onNewMatch?.()}
                    style={overlayButtonStyle()}
                  >
                    Start new match
                  </button>
                  <button type="button" onClick={() => setConfirming(false)} style={overlayButtonStyle()}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button ref={resumeRef} type="button" onClick={() => onResume?.()} style={overlayButtonStyle()}>
                    Resume
                  </button>
                  <button type="button" onClick={() => setConfirming(true)} style={overlayButtonStyle()}>
                    New match
                  </button>
                  <button type="button" onClick={() => onMainMenu?.()} style={overlayButtonStyle()}>
                    Main menu
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* REQ-008 AC1: the entry menu picks the player count (2–5, default 2). */}
            <fieldset style={{ border: "none", padding: 0, margin: "0 0 1rem" }}>
              <legend style={{ color: colors.text, padding: 0 }}>Players</legend>
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
                {PLAYER_COUNTS.map((count) => (
                  <label key={count} style={{ color: colors.text, minHeight: 44, display: "flex", gap: "0.25rem", alignItems: "center" }}>
                    <input
                      type="radio"
                      name="players"
                      value={count}
                      checked={playerCount === count}
                      onChange={() => onPlayerCountChange?.(count)}
                    />
                    {count} players
                  </label>
                ))}
              </div>
            </fieldset>
            {/* REQ-015 AC1: the entry menu picks the bots' bidding difficulty (default Expected). */}
            <fieldset style={{ border: "none", padding: 0, margin: "0 0 1rem" }}>
              <legend style={{ color: colors.text, padding: 0 }}>Bidding difficulty</legend>
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
                {DIFFICULTIES.map((level) => (
                  <label key={level} style={{ color: colors.text, minHeight: 44, display: "flex", gap: "0.25rem", alignItems: "center" }}>
                    <input
                      type="radio"
                      name="difficulty"
                      value={level}
                      checked={difficulty === level}
                      onChange={() => onDifficultyChange?.(level)}
                    />
                    {DIFFICULTY_LABELS[level]}
                  </label>
                ))}
              </div>
            </fieldset>
            {/* TASK-011 / DEC-009: the player's display name (the engine alias stays internal). */}
            <fieldset style={{ border: "none", padding: 0, margin: "0 0 1rem" }}>
              <legend style={{ color: colors.text, padding: 0 }}>Your name</legend>
              <input
                type="text"
                aria-label="Your name"
                value={displayName}
                maxLength={20}
                onChange={(event) => onDisplayNameChange?.(event.target.value)}
                style={{ minHeight: 44, padding: "0.4rem 0.6rem", marginTop: "0.25rem", width: "100%" }}
              />
            </fieldset>
            <button ref={startRef} type="button" onClick={() => onStart?.()} style={overlayButtonStyle()}>
              Start match
            </button>
            {/* REQ-017: a separate online mode, beside the local match (REQ-008). */}
            <button type="button" onClick={() => onPlayOnline?.()} style={overlayButtonStyle()}>
              Play online
            </button>
            {/* TASK-030 (moreideas #10): the menu credits the game's origin. */}
            <p style={{ color: colors.text, margin: "1rem 0 0" }}>
              Thirty-Two — a card game inspired by Neanderthaler, dsvozil
            </p>
          </>
        )}
        <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.5rem" }}>
          <button
            ref={howToPlayRef}
            type="button"
            onClick={(event) => onHelp?.(event.currentTarget)}
            style={overlayButtonStyle()}
          >
            How to play
          </button>
        </div>
      </div>
    </div>
  );
}
