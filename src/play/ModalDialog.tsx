// The shared modal shell (DES-010 / DES-012) — TASK-036 / RVW-173.
//
// The menu and the help screen previously duplicated the scrim + `role="dialog"` + heading id
// + focus trap + keydown, even though `overlay.ts`'s comment claimed a single home. The shell
// now lives here once: a real modal surface that dims the board, traps Tab inside the dialog
// and (when the screen opts in) closes on Escape. Each screen owns its own CONTENT and its own
// Escape semantics (the menu's Esc only resumes a live match; the help's Esc always goes back).
//
// Focus (RVW-154 / RVW-163): the panel is the focus target on open by default — so an AT user
// hears the dialog and its heading, not the bottom-most control (the old bug focused the help's
// last button). A screen that wants a specific control focused passes `initialFocusRef`.
import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { colors } from "../theme";
import { dialogPanelStyle, scrimStyle, trapTab } from "./overlay";

export interface ModalDialogProps {
  /** The id linking the dialog to its heading (`aria-labelledby`). */
  readonly headingId: string;
  /** The heading text — also the dialog's accessible name. */
  readonly title: string;
  /** Called when Escape is pressed. When omitted, Escape is ignored (the screen decides). */
  readonly onEscape?: () => void;
  /**
   * Called when the scrim (or anything inside it, by bubbling) is clicked — TASK-053's
   * trick-result overlay dismisses on any click/tap. Omitted by the menu and help, which do not
   * dismiss on a stray click.
   */
  readonly onScrimClick?: () => void;
  /** Focus this control on open instead of the panel (unchanged RVW-154 focus behaviour). */
  readonly initialFocusRef?: RefObject<HTMLElement | null>;
  /** A lead paragraph shown under the heading (a short "what is this" line). */
  readonly lead?: ReactNode;
  /** The panel's max width in px (default 360). The trick-result overlay passes ~600 (RVW-938). */
  readonly maxWidth?: number;
  readonly children: ReactNode;
}

export default function ModalDialog({
  headingId,
  title,
  onEscape,
  onScrimClick,
  initialFocusRef,
  lead,
  maxWidth,
  children,
}: ModalDialogProps) {
  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus moves INTO the overlay on open (RVW-154): the caller's control, or the panel
  // itself so the heading is announced first (RVW-163).
  useEffect(() => {
    (initialFocusRef?.current ?? panelRef.current)?.focus();
  }, [initialFocusRef]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      onEscape?.();
      return;
    }
    trapTab(event, scrimRef.current);
  }

  return (
    <div
      ref={scrimRef}
      className="overlay-scrim"
      style={scrimStyle()}
      onKeyDown={handleKeyDown}
      onClick={onScrimClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="overlay-panel"
        style={dialogPanelStyle(maxWidth)}
      >
        <h2 id={headingId} style={{ marginTop: 0, marginBottom: lead === undefined ? "1rem" : "0.35rem" }}>
          {title}
        </h2>
        {lead !== undefined && <p style={{ margin: "0 0 1rem", color: colors.text }}>{lead}</p>}
        {children}
      </div>
    </div>
  );
}
