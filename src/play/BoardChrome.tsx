// The shared in-match BOARD CHROME (RVW-1007 / REQ-008 AC8 / REQ-018 / REQ-016 AC6).
//
// Before this component the local `PlayPage` owned the `<header className="game-header" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.35rem 0.75rem", minWidth: 0 }}>` (the
// title, the "Round N of M · trick x/y" progress line and the Menu / How to play / New match
// controls) and the online `OnlineMatch` had NO board chrome at all — so the online match missed
// the header, the progress line and the in-match help/new-match affordances, and the phone
// breakpoint (`.game-header`, REQ-018) never reached it. The chrome now lives ONCE here; both
// views mount the SAME header, so parity is structural, not copy (REQ-016 AC6).
//
// It renders no rule: the progress figures are the engine's `roundProgress` selector and the
// bid-vs-max badge is the shared `BidVsMaxBadge` (REQ-007 AC6).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { BidVsMax, RoundProgress } from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "./BidVsMaxBadge";

export interface BoardChromeProps {
  /** The engine's round/trick progress (`roundProgress`) — drives the meta line. */
  readonly progress: RoundProgress;
  /**
   * The viewer's SHORT turn/status cue (RVW-1015), e.g. "You lead" / "Player2's turn" — from the
   * shared `phrases` builder. `null` at match over (no turn). One short cue on the always-visible
   * progress line, so a disabled hand never reads as broken while the lean UI keeps it terse.
   */
  readonly turn?: string | null;
  /**
   * The bid-vs-max indicator to show on the progress line, or `null`/omitted to hide it. The
   * caller passes it only while PLAYING the round's bids are final (during bidding the bidding
   * step / bid-run line carries the badge instead) — REQ-010 AC7 / TASK-077.
   */
  readonly bidVsMax?: BidVsMax | null;
  /** Opens the pause menu (the local page); omitted online. */
  readonly onOpenMenu?: (opener: HTMLElement) => void;
  /** Opens the help overlay (REQ-008 AC8) — wired in both views. */
  readonly onHelp?: (opener: HTMLElement) => void;
  /** Asks to start a fresh match (REQ-008 AC6); omitted when the view has no such action. */
  readonly roomCode?: string;
  readonly hostControls?: ReactNode;
  readonly onLeave?: () => void;
  readonly historyContent?: ReactNode;
}

/** A header action button (keeps the >= 44px touch floor — REQ-018 AC2 / RVW-158). */
export function headerButtonStyle(): CSSProperties {
  return { padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" };
}

function popupStyle(): CSSProperties {
  return { position: "fixed", zIndex: 2147483647, top: "max(12px, env(safe-area-inset-top))",
    left: "12px", right: "12px", margin: "0 auto", width: "min(440px, calc(100vw - 24px))",
    maxHeight: "min(75dvh, 650px)", overflowY: "auto", overscrollBehavior: "contain",
    background: colors.dialogSurface, color: colors.text, border: `1px solid ${colors.dialogBorder}`,
    borderRadius: 10, padding: "0.75rem", boxSizing: "border-box", boxShadow: "0 12px 40px #0005" };
}
export function BoardChrome({ progress, turn = null, bidVsMax = null, onOpenMenu, onHelp, roomCode, hostControls, onLeave, historyContent }: BoardChromeProps) {
  const [openPanel, setOpenPanel] = useState<"history" | "room" | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (openPanel === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpenPanel(null); triggerRef.current?.focus(); }
    };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) setOpenPanel(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => { document.removeEventListener("keydown", closeOnEscape); document.removeEventListener("pointerdown", closeOutside); };
  }, [openPanel]);
  const toggle = (panel: "history" | "room", button: HTMLButtonElement) => {
    triggerRef.current = button;
    setOpenPanel(current => current === panel ? null : panel);
  };
  return (
    <>
    <header className="game-header" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.35rem 0.75rem", minWidth: 0 }}>
      <h1 style={{ margin: 0, fontSize: "1rem", whiteSpace: "nowrap" }}>Thirty-Two <small>ONLINE</small> <small>· Round {progress.round} of {progress.rounds}</small></h1>
      {/* RVW-948: the in-match appbar meta — the round of the match and the trick of the round
          (REQ-008 header; the same pyramid/round arithmetic as the status region).
          RVW-1015: a SHORT visible turn cue (from the shared `phrases`) so the player can see
          whose turn it is — the lean UI keeps only this one cue, the sr-only live region stays
          for AT. Its visible text is `turn`, never a live region, so it does not double-announce.
          TASK-077 (REQ-010 AC7 / REQ-103): while PLAYING the round's bids are final — keep the
          bid-vs-max pressure visible on the round line (the shared `BidVsMaxBadge`, no rule
          re-derived). Hidden before bidding starts (the bid-run paragraph carries it then). */}
      <p className="game-header-meta" style={{ margin: 0, color: colors.text, fontSize: "0.78rem", flex: "1 1 180px", minWidth: 0 }}>
        Trick {progress.trick}/{progress.tricks}
        {turn !== null && (
          <>
            {" · "}
            <span className="game-header-turn">{turn}</span>
          </>
        )}
        {bidVsMax !== null && (
          <>
            {" · "}
            <BidVsMaxBadge bidVsMax={bidVsMax} /> of {progress.tricks} cards bid
          </>
        )}
      </p>
      <div className="game-header-actions" style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginLeft: "auto" }}>
        {onOpenMenu !== undefined && (
          <button
            type="button"
            onClick={(event) => onOpenMenu(event.currentTarget)}
            style={headerButtonStyle()}
          >
            Menu
          </button>
        )}
        {/* TASK-056 / REQ-008 AC8 / DES-029: an in-match "How to play" control of the SAME
            control type/role as "New match", adjacent in this header row, opens the help overlay
            (REQ-009) — the rules stay reachable without pausing (DEC-023). */}
        {onHelp !== undefined && (
          <button
            type="button"
            onClick={(event) => onHelp(event.currentTarget)}

            style={headerButtonStyle()}
          >
            How to play
          </button>
        )}
        {historyContent !== undefined && (
          <button type="button" aria-expanded={openPanel === "history"} style={headerButtonStyle()} onClick={e => toggle("history", e.currentTarget)}>History</button>
        )}
        {roomCode !== undefined && (
          <button type="button" aria-expanded={openPanel === "room"} style={headerButtonStyle()} onClick={e => toggle("room", e.currentTarget)}>Room</button>
        )}
      </div>
    </header>
    {openPanel !== null && typeof document !== "undefined" && createPortal(
      <div ref={panelRef} role="dialog" aria-modal="false" aria-label={openPanel === "history" ? "Trick history" : "Room controls"} style={popupStyle()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <strong>{openPanel === "history" ? "History" : "Room"}</strong>
          <button type="button" onClick={() => { setOpenPanel(null); triggerRef.current?.focus(); }} style={headerButtonStyle()}>Close</button>
        </div>
        {openPanel === "history" ? historyContent : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            <p style={{ margin: 0 }}>Room: <strong data-testid="room-code">{roomCode}</strong></p>
            <button type="button" onClick={() => { if (roomCode) void navigator.clipboard?.writeText(roomCode); }} style={headerButtonStyle()}>Copy room number</button>
            {hostControls}
            {onLeave && <button type="button" onClick={() => { if (window.confirm("Really leave?")) onLeave(); }} style={headerButtonStyle()}>Leave</button>}
          </div>
        )}
      </div>, document.body
    )}
    </>
  );
}
