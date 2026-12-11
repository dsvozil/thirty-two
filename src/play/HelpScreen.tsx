// The help overlay (REQ-009, DES-010/DES-012) — the rules a first-time player needs.
//
// TASK-020 built the modal shell (heading, scrim, focus trap, Esc, Back to menu); this file
// owns the rules CONTENT only (REQ-009 AC1/AC2): the suit order and values, the 3-round deal,
// who takes a trick (value then suit) with worked examples, the full round/match winner chain
// (RVW-151) with the drawn and tie-broken examples, and turn order (RVW-152, REQ-005). The
// modal shell, the ≥ 44px control floor and the height-capped scrolling panel come from
// `./overlay` and are deliberately not changed here (RVW-157/158).
import { useEffect, useRef } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { colors } from "../theme";
import { dialogPanelStyle, overlayButtonStyle, scrimStyle, trapTab } from "./overlay";

const HEADING_ID = "help-dialog-title";

const sectionHeadingStyle: CSSProperties = {
  margin: "1rem 0 0.25rem",
  fontSize: "1rem",
  color: colors.text,
};

const listStyle: CSSProperties = {
  margin: "0.25rem 0 0",
  paddingLeft: "1.25rem",
  color: colors.text,
};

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

        <section>
          <h3 style={sectionHeadingStyle}>Suits and values</h3>
          <ul style={listStyle}>
            <li>{"Suits, from low to high: ♥ < ♦ < ♠ < ♣"}</li>
            <li>Card values: 1–8.</li>
            <li>A match has 3 rounds, dealing 1, 2 then 3 cards.</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Who takes a trick</h3>
          <ul style={listStyle}>
            <li>The higher value first, then the higher suit.</li>
            <li>{"7♥ vs 4♣ → 7♥ wins"}</li>
            <li>{"5♥ vs 5♣ → 5♣ wins (equal value, the higher suit takes it)"}</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Who wins the round and the match</h3>
          <ul style={listStyle}>
            <li>The player with the most tricks wins the round.</li>
            <li>The player with the most rounds wins the match.</li>
            <li>If the rounds are equal, the most tricks decides; if both are equal, the match is a draw.</li>
            <li>{"1–1 rounds / 3–3 tricks → draw"}</li>
            <li>{"1–1 rounds, 4–2 tricks → the trick leader wins"}</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Who plays first</h3>
          <ul style={listStyle}>
            <li>The first leader of a match is chosen at random.</li>
            <li>The winner of a trick leads the next trick.</li>
            <li>The first leader alternates each round.</li>
          </ul>
        </section>

        <button
          ref={backRef}
          type="button"
          onClick={() => onBack?.()}
          style={{ ...overlayButtonStyle(), marginTop: "1rem" }}
        >
          Back to menu
        </button>
      </div>
    </div>
  );
}
