// The help overlay (REQ-009, DES-010/DES-012) — the rules a first-time player needs.
//
// TASK-020 built the modal shell; TASK-029 refreshed the rules CONTENT for the sprint-5
// revision (REQ-009 AC1–AC3). TASK-036 (RVW-163/173) moved the shell to the shared
// `ModalDialog` — so focus now lands on the dialog (the heading is announced first, not the
// bottom-most "Back to menu"), and the duplicated scrim/dialog/keydown is gone.
import type { CSSProperties } from "react";
import { colors } from "../theme";
import { CardLabel, SuitGlyph } from "./CardLabel";
import { overlayButtonStyle } from "./overlay";
import ModalDialog from "./ModalDialog";

const HEADING_ID = "help-dialog-title";

const sectionHeadingStyle: CSSProperties = {
  margin: "1.25rem 0 0.35rem",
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
  /**
   * The running match's actual round count (RVW-801/806, TASK-045). Omitted when the help opens
   * with no match in progress (the entry menu), where the pyramid bound is described generically.
   */
  readonly rounds?: number;
}

export default function HelpScreen({ onBack, rounds }: HelpScreenProps) {
  return (
    <ModalDialog
      headingId={HEADING_ID}
      title="How to play"
      onEscape={onBack}
      lead="A trick-taking game for 2–5 players. Win tricks with the highest card, and predict how many you will take to score points."
    >
      <section>
        <h3 style={sectionHeadingStyle}>The cards and the match</h3>
        <ul style={listStyle}>
          <li>{"Ranks, from low to high: 7 8 9 J Q K 10 A (A highest)."}</li>
          {/* TASK-067 / REQ-103: each suit glyph is coloured from the ONE suit→colour
              decision (♥/♦ red, ♣/♠ dark); the glyph stays the non-colour cue. */}
          <li>
            Suits, from low to high: <SuitGlyph suit="D" /> &lt; <SuitGlyph suit="H" /> &lt;{" "}
            <SuitGlyph suit="C" /> &lt; <SuitGlyph suit="S" />
          </li>
          <li>A match plays a <strong>pyramid</strong> of rounds: the deal grows one card per seat each round up to a peak, then shrinks back down to one.</li>
          <li>
            {rounds === undefined
              ? "A full match is 16 rounds for 2–4 players, or 12 for 5 players."
              : `This match has ${rounds} rounds.`}
          </li>
        </ul>
      </section>

      <section>
        <h3 style={sectionHeadingStyle}>Who takes a trick</h3>
        <ul style={listStyle}>
          <li>The higher rank first, then the higher suit.</li>
          <li><CardLabel card={{ rank: 8, suit: "H" }} /> vs <CardLabel card={{ rank: 7, suit: "C" }} /> → <CardLabel card={{ rank: 8, suit: "H" }} /> wins (the higher rank takes it)</li>
          <li><CardLabel card={{ rank: 8, suit: "S" }} /> vs <CardLabel card={{ rank: 8, suit: "C" }} /> → <CardLabel card={{ rank: 8, suit: "S" }} /> wins (equal rank, the higher suit takes it)</li>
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
          {/* TASK-060 / REQ-009 AC6: the bid-vs-max indicator. The "+" / "−" sign is the
              non-colour cue (REQ-103). */}
          <li>
            While bidding, a badge shows the total of the bids against the round's tricks: a blue
            + means the table has bid fewer tricks than the round offers; a red − means it has bid
            more. The total never equals the round's tricks.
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
        type="button"
        onClick={() => onBack?.()}
        style={{ ...overlayButtonStyle(), marginTop: "1.25rem" }}
      >
        Back to menu
      </button>
    </ModalDialog>
  );
}
