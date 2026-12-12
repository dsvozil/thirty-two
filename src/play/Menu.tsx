// The menu overlay (REQ-008, DES-010): a modal dialog shown over the play page. On load it
// offers a player-count selector (2–5, default 2 — REQ-008 AC1) plus Start match + How to
// play; mid-match it is the PAUSE menu — a context line, Resume (keeps the match), a confirmed
// New match (discards it knowingly) and How to play.
//
// TASK-036 (RVW-173) restructured it onto the shared `ModalDialog` shell and polished the
// layout (sectioned choices, a lead line, a styled credit line) — the accessible names the
// tests rely on are unchanged.
//
// TASK-047: the player-count and bidding-difficulty choices are compact <select> dropdowns,
// not radio rows. The wrapped radio rows grew the panel past its `max-height: 85vh` fold on
// short/phone screens, pushing the choices below a scrollbar; a select keeps them visible.
//
// It is view-only chrome: it holds no match state — App owns the overlay state and the
// match settings, and the match lives one level below, unchanged while the menu is open
// (REQ-008 AC5 / TST-058).
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MAX_PLAYERS, MIN_PLAYERS, matchRoundCount, type Difficulty } from "../game";
import { colors } from "../theme";
import { overlayButtonStyle } from "./overlay";
import ModalDialog from "./ModalDialog";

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

const fieldsetStyle: CSSProperties = { border: "none", padding: 0, margin: "0 0 1rem" };
const legendStyle: CSSProperties = {
  color: colors.text,
  padding: 0,
  fontWeight: 600,
  fontSize: "0.8rem",
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  opacity: 0.75,
};
const optionStyle: CSSProperties = {
  color: colors.text,
  minHeight: 44,
  display: "flex",
  gap: "0.35rem",
  alignItems: "center",
  cursor: "pointer",
};
const creditStyle: CSSProperties = {
  color: colors.text,
  margin: "1.25rem 0 0",
  fontSize: "0.8rem",
  opacity: 0.8,
};
const textInputStyle: CSSProperties = {
  minHeight: 44,
  width: "100%",
  padding: "0.5rem 0.75rem",
  font: "inherit",
  border: `1px solid ${colors.dialogBorder}`,
  borderRadius: 8,
  background: colors.dialogSurface,
  color: colors.text,
};
// TASK-047: a compact dropdown for the player count / bidding difficulty — the full-width
// input style plus a pointer cursor. Keeps the >= 44px touch target (REQ-018 AC2).
const selectStyle: CSSProperties = { ...textInputStyle, cursor: "pointer" };
const hintStyle: CSSProperties = {
  color: colors.text,
  fontSize: "0.75rem",
  margin: "0.5rem 0 0",
  opacity: 0.85,
};

export interface MenuProps {
  /** Whether a match is in progress (the pause menu) or not (the entry menu). */
  readonly inMatch?: boolean;
  /** The current round (mid-match) for the context line. */
  readonly round?: number;
  /**
   * The running match's round count for the context line (RVW-801/806, TASK-045). Derived from
   * the session by the caller; omitted (or mid-match) it falls back to the full pyramid for the
   * chosen player count, never the retired fixed "3".
   */
  readonly rounds?: number;
  /** Whose turn it is (mid-match) for the context line. */
  readonly turn?: string;
  /** True when the paused match is finished, so the context line stops saying "in progress" (RVW-166). */
  readonly matchOver?: boolean;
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
  /** Whether the optional LLM opponent is enabled (REQ-019, TASK-009). */
  readonly llmEnabled?: boolean;
  /** Enables/disables the LLM opponent before a match starts. */
  readonly onLlmEnabledChange?: (enabled: boolean) => void;
  /**
   * Reports the API key as it is typed (memory only; never persisted — REQ-107). The key input
   * is deliberately UNCONTROLLED: React binds no `value`, so the secret is never serialised
   * into the DOM's markup (only the browser's live property holds it).
   */
  readonly onLlmKeyChange?: (key: string) => void;
  /** Which control receives focus on open: the first one, or How to play (menu↔help return). */
  readonly initialFocus?: "first" | "howToPlay";
  readonly onStart?: () => void;
  /** Enter the separate online mode (REQ-017) — create/join a room. */
  readonly onPlayOnline?: () => void;
  /** Open the "Leave a like" guestbook overlay (REQ-021) — the ENTRY menu only. */
  readonly onLeaveALike?: () => void;
  readonly onResume?: () => void;
  readonly onNewMatch?: () => void;
  /** Leaves the match and returns to the main (entry) menu — the pause overlay's exit. */
  readonly onMainMenu?: () => void;
  readonly onHelp?: (opener: HTMLElement) => void;
}

export default function Menu({
  inMatch = false,
  round,
  rounds,
  turn,
  matchOver = false,
  playerCount = MIN_PLAYERS,
  onPlayerCountChange,
  difficulty = "expected",
  onDifficultyChange,
  displayName = "",
  onDisplayNameChange,
  llmEnabled = false,
  onLlmEnabledChange,
  onLlmKeyChange,
  initialFocus = "first",
  onStart,
  onPlayOnline,
  onLeaveALike,
  onResume,
  onNewMatch,
  onMainMenu,
  onHelp,
}: MenuProps) {
  // The New-match confirmation step (REQ-008 AC6) — inline, so the paused match is only
  // discarded once the player explicitly confirms.
  const [confirming, setConfirming] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const howToPlayRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // RVW-154: focus moves INTO the overlay on open (ModalDialog focuses the panel first, then
  // this effect lands on the screen's natural control; it re-runs when the confirm step opens).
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

  // RVW-801/806: the round total is the match's real count (the pyramid 2·M), never the retired
  // fixed "3". The caller supplies it from the session; when absent it is the full pyramid for
  // the chosen player count. RVW-166: the "in progress" prefix must not survive to match over.
  const roundTotal = rounds ?? matchRoundCount(playerCount);
  const contextLine = !inMatch
    ? "Thirty-Two — a trick-taking card game for 2 to 5 players. v1"
    : matchOver
      ? `Match over — Round ${round ?? "?"} of ${roundTotal}. Start a new match to play again.`
      : `Match in progress — Round ${round ?? "?"} of ${roundTotal}${turn !== undefined ? ` · ${turn}` : ""}`;

  return (
    <ModalDialog
      headingId={HEADING_ID}
      title="Menu"
      // Esc closes the pause menu only when there is a match to return to (RVW-154).
      onEscape={inMatch ? onResume : undefined}
      lead={contextLine}
    >
      {inMatch ? (
        confirming ? (
          <>
            <p style={{ color: colors.text, marginTop: 0 }}>
              Start a new match? The current match will be discarded.
            </p>
            <div className="overlay-actions">
              <button ref={confirmRef} type="button" onClick={() => onNewMatch?.()} style={overlayButtonStyle()}>
                Start new match
              </button>
              <button type="button" onClick={() => setConfirming(false)} style={overlayButtonStyle()}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <div className="overlay-actions">
            <button ref={resumeRef} type="button" onClick={() => onResume?.()} style={overlayButtonStyle()}>
              Resume
            </button>
            <button type="button" onClick={() => setConfirming(true)} style={overlayButtonStyle()}>
              New match
            </button>
            <button type="button" onClick={() => onMainMenu?.()} style={overlayButtonStyle()}>
              Main menu
            </button>
          </div>
        )
      ) : (
        <>
          {/* REQ-008 AC1: the entry menu picks the player count (2–5, default 2). TASK-047 renders
              it as a compact dropdown so the choice never sinks below the panel's scroll fold. */}
          <fieldset style={fieldsetStyle}>
            <legend style={legendStyle}>Players</legend>
            <select
              aria-label="Players"
              value={playerCount}
              onChange={(event) => onPlayerCountChange?.(Number(event.target.value))}
              style={selectStyle}
            >
              {PLAYER_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count} players
                </option>
              ))}
            </select>
          </fieldset>
          {/* REQ-015 AC1: the entry menu picks the bots' bidding difficulty (default Expected). */}
          <fieldset style={fieldsetStyle}>
            <legend style={legendStyle}>Bidding difficulty</legend>
            <select
              aria-label="Bidding difficulty"
              value={difficulty}
              onChange={(event) => onDifficultyChange?.(event.target.value as Difficulty)}
              style={selectStyle}
            >
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {DIFFICULTY_LABELS[level]}
                </option>
              ))}
            </select>
          </fieldset>
          {/* TASK-009 / REQ-019: optionally drive the opponent with an LLM. The key is held in
              memory only and sent browser→provider directly — never saved, never proxied (REQ-107). */}
          <fieldset style={fieldsetStyle}>
            <legend style={legendStyle}>Opponent</legend>
            <label style={optionStyle}>
              <input
                type="checkbox"
                checked={llmEnabled}
                onChange={(event) => onLlmEnabledChange?.(event.target.checked)}
              />
              Play against an LLM (bring your own key)
            </label>
            {llmEnabled && (
              <div style={{ marginTop: "0.5rem" }}>
                <label
                  htmlFor="llm-api-key"
                  style={{ color: colors.text, display: "block", marginBottom: "0.25rem" }}
                >
                  API key
                </label>
                <input
                  id="llm-api-key"
                  name="llm-api-key"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Paste your API key"
                  onChange={(event) => onLlmKeyChange?.(event.target.value)}
                  style={textInputStyle}
                />
                <p style={hintStyle}>
                  Your key stays in this browser tab: it is never saved, and it is sent straight
                  to the provider — never to this app's server.
                </p>
              </div>
            )}
          </fieldset>
          {/* TASK-011 / DEC-009: the player's display name (the engine alias stays internal). */}
          <fieldset style={fieldsetStyle}>
            <legend style={legendStyle}>Your name</legend>
            <input
              type="text"
              aria-label="Your name"
              value={displayName}
              maxLength={20}
              onChange={(event) => onDisplayNameChange?.(event.target.value)}
              style={textInputStyle}
            />
          </fieldset>
          <div className="overlay-actions">
            <button ref={startRef} type="button" onClick={() => onStart?.()} style={overlayButtonStyle()}>
              Start match
            </button>
            {/* REQ-017: a separate online mode, beside the local match (REQ-008). */}
            <button type="button" onClick={() => onPlayOnline?.()} style={overlayButtonStyle()}>
              Play online
            </button>
          </div>
          {/* TASK-030 (moreideas #10): the menu credits the game's origin. */}
          <p style={creditStyle}>Thirty-Two — a card game inspired by Neanderthaler, dsvozil</p>
        </>
      )}
      <div className="overlay-actions" style={{ marginTop: "0.5rem" }}>
        {/* REQ-021 AC1: the "Leave a like" guestbook control lives on the ENTRY menu only —
            never the in-match pause overlay. It announces a dialog (RVW-108). */}
        {!inMatch && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onLeaveALike?.()}
            style={overlayButtonStyle()}
          >
            Leave a like
          </button>
        )}
        <button
          ref={howToPlayRef}
          type="button"
          onClick={(event) => onHelp?.(event.currentTarget)}
          style={overlayButtonStyle()}
        >
          How to play
        </button>
      </div>
    </ModalDialog>
  );
}
