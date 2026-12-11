// The help overlay (REQ-009, DES-010/DES-012) — the rules a first-time player needs.
//
// TASK-020 built the modal shell (heading, scrim, focus trap, Esc, Back to menu); TASK-029
// refreshed the rules CONTENT for the sprint-5 revision (REQ-009 AC1–AC3): the common rank deck
// 7–A, 2–5 players, who takes a trick (rank then suit) with worked examples, and round
// prediction + the points model. The modal shell, the ≥ 44px control floor and the height-capped
// scrolling panel come from `./overlay` and are deliberately not changed here (RVW-157/158).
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
    <div ref={scrimRef} className="overlay-scrim" style={scrimStyle()} onKeyDown={handleKeyDown}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={HEADING_ID}
        className="overlay-panel"
        style={dialogPanelStyle()}
      >
        <h2 id={HEADING_ID} style={{ marginTop: 0 }}>
          How to play
        </h2>

        <section>
          <h3 style={sectionHeadingStyle}>The cards and the match</h3>
          <ul style={listStyle}>
            <li>{"Ranks, from low to high: 7 8 9 10 J Q K A (A highest)."}</li>
            <li>{"Suits, from low to high: ♥ < ♦ < ♠ < ♣"}</li>
            <li>A match has 3 rounds, dealing 1, 2 then 3 cards, and can have 2–5 players.</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Who takes a trick</h3>
          <ul style={listStyle}>
            <li>The higher rank first, then the higher suit.</li>
            <li>{"8♥ vs 7♣ → 8♥ wins (the higher rank takes it)"}</li>
            <li>{"8♥ vs 8♣ → 8♣ wins (equal rank, the higher suit takes it)"}</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Predict and score</h3>
          <ul style={listStyle}>
            <li>Before each round, every player bids how many tricks they will take, seeing only their own hand.</li>
            <li>
              The last bidder may not make the total of all bids equal the tricks available — the
              no-total-hits rule; the leader bids last.
            </li>
            <li>A hit (bid equal to the tricks taken) scores 10 + tricks; a miss scores just the tricks taken.</li>
            <li>Points add up over the rounds; the player with the most points wins the match.</li>
          </ul>
        </section>

        <section>
          <h3 style={sectionHeadingStyle}>Who plays first</h3>
          <ul style={listStyle}>
            <li>The first leader of a match is chosen at random.</li>
            <li>The winner of a trick leads the next trick.</li>
            <li>The round's leader rotates around the table.</li>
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
