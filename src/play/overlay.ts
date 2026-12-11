// The overlay chrome shared by the menu and the help screen (DES-012). The dialog panel and
// the scrim live here — not inlined in each screen — so the REQ-103 contrast test (TST-055)
// reads ONE exported style helper, exactly as TST-038 reads `handCardStyle`/`tableFaceStyle`.
//
// The overlay is a modal surface (DES-010): the scrim dims the board and the keydown helper
// keeps Tab focus inside the dialog (Esc is handled by each screen, whose semantics differ).
import type { CSSProperties } from "react";
import { colors, scrimColor } from "../theme";

/**
 * The dim behind a dialog: it covers the viewport and centres its child. The scrim's
 * padding lives in `.overlay-scrim` (src/style.css) so the phone breakpoint can tighten it
 * (DES-021 / REQ-018) — an inline padding could not be overridden by a media query.
 */
export function scrimStyle(): CSSProperties {
  return {
    position: "fixed",
    inset: 0,
    display: "grid",
    placeItems: "center",
    background: scrimColor(),
    zIndex: 10,
  };
}

/**
 * The dialog panel. Exported (DES-012) so TST-055 asserts the COMPOSED pair the user sees
 * (the text on its surface and the panel boundary), not only the isolated hex tokens.
 * The panel's padding/border-radius live in `.overlay-panel` (src/style.css) so the phone
 * breakpoint can tighten them (DES-021 / REQ-018).
 *
 * `maxWidth` defaults to 360 (the menu/help panels). The trick-result overlay — 4–5 cards plus
 * a 3-column equation table — passes a wider cap (~600) so it is not cramped (RVW-938).
 */
export function dialogPanelStyle(maxWidth: number = 360): CSSProperties {
  return {
    width: "100%",
    maxWidth,
    // RVW-157: cap the height and scroll so a control can never scroll out of reach.
    maxHeight: "85vh",
    overflowY: "auto",
    background: colors.dialogSurface,
    color: colors.text,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.dialogBorder,
  };
}

/** A dialog control: a real button that keeps the play page's >= 44px touch floor (RVW-158). */
export function overlayButtonStyle(): CSSProperties {
  return {
    minHeight: 44,
    minWidth: 44,
    padding: "0.5rem 1rem",
    cursor: "pointer",
    font: "inherit",
    background: colors.dialogSurface,
    color: colors.text,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.dialogBorder,
    borderRadius: 8,
  };
}

/** The focusable controls of a container, in document order (for the Tab wrap). */
export function focusableWithin(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => !element.hasAttribute("disabled"));
}

/**
 * Keep Tab focus inside the open dialog: at the last control Tab wraps to the first, and at
 * the first Shift+Tab wraps to the last. A no-op for other keys.
 */
export function trapTab(
  event: { key: string; shiftKey: boolean; preventDefault: () => void },
  container: HTMLElement | null,
): void {
  if (event.key !== "Tab" || container === null) return;
  const controls = focusableWithin(container);
  if (controls.length === 0) return;
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  const active = document.activeElement;
  const inside = active instanceof HTMLElement && container.contains(active);
  if (event.shiftKey) {
    if (!inside || active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!inside || active === last) {
    event.preventDefault();
    first.focus();
  }
}
