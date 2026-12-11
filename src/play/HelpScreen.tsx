// The help overlay (REQ-009, DES-010) — a MINIMAL PLACEHOLDER for TASK-020.
//
// It exists so the menu ↔ help cycle (REQ-008 AC5 / TST-049) works end to end; the rules
// content (suit order, values, rounds, worked examples, turn order — REQ-009 AC1/AC2) is
// owned by TASK-021 and is deliberately NOT written here. The modal shell, the heading that
// names the overlay (RVW-156) and the Back to menu control are final.
import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { dialogPanelStyle, overlayButtonStyle, scrimStyle, trapTab } from "./overlay";

const HEADING_ID = "help-dialog-title";

export interface HelpScreenProps {
  readonly onBack?: () => void;
}

export default function HelpScreen({ onBack }: HelpScreenProps) {
  const scrimRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);

  // Focus moves INTO the overlay on open (RVW-154).
  useEffect(() => {
    backRef.current?.focus();
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      onBack?.();
      return;
    }
    trapTab(event, scrimRef.current);
  }

  return (
    <div ref={scrimRef} style={scrimStyle()} onKeyDown={handleKeyDown}>
      <div role="dialog" aria-modal="true" aria-labelledby={HEADING_ID} style={dialogPanelStyle()}>
        <h2 id={HEADING_ID} style={{ marginTop: 0 }}>
          How to play
        </h2>
        {/* The rules body is TASK-021's; this placeholder renders an empty body on purpose. */}
        <button ref={backRef} type="button" onClick={() => onBack?.()} style={overlayButtonStyle()}>
          Back to menu
        </button>
      </div>
    </div>
  );
}
