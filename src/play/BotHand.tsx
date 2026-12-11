// The bot's hand (REQ-007 AC7/AC10). A hand HIDDEN from the viewer — a NON-blind round — is a
// **COMPACT PANE**: the seat's identity (swatch + `(Pn)` tag + name, DES-026), its card count,
// its bid and its tricks. **No face-down card row** is rendered, and no rank or suit ever
// reaches the DOM or an accessible name (REQ-007 AC7), so the bot still plays from public
// information. TASK-050/TASK-052 (REQ-020): in a blind round (round 1 and the final round) the
// seat's cards ARE shown face-up instead — the `cards` path below renders the real faces.
// TASK-055 (REQ-007 AC10): the pane's bid value is blue; the tricks value is GREEN when it
// equals the bid and RED otherwise (the numeric values stay the non-colour cue — REQ-103).
import type { CSSProperties } from "react";
import { cardId, type Card, type Suit } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel } from "./labels";

export interface BotHandProps {
  /** How many cards the seat holds (the compact pane's card count). */
  readonly count: number;
  /** The seat's accessible name (e.g. "Player2 hand"). */
  readonly label?: string;
  /** The seat's light tint (TASK-051) — the pane swatch's colour and the revealed cards' face. */
  readonly tint?: string;
  /** TASK-050: when given, the seat's cards are REVEALED face-up (a blind round). */
  readonly cards?: readonly Card[];
  /** The seat's display name shown in the compact pane (REQ-007 AC10). */
  readonly name?: string;
  /** The seat's compact `(Pn)` tag (DES-026) — a non-colour companion to the swatch. */
  readonly tag?: string;
  /** The seat's current-round bid — the pane's blue value (`null` before it has bid). */
  readonly bid?: number | null;
  /** The seat's current-round tricks — green on a hit, red on a miss. */
  readonly tricks?: number;
  /**
   * The engine's outcome for the seat (`RoundResult.outcome`): `"hit"` -> green, `"miss"` ->
   * red, `null`/omitted -> neutral. TASK-068: the outcome is `null` while the round is UNSCORED
   * (provisional), so the pane stays neutral mid-round and never paints a partial count green/red.
   * The view reads this instead of re-deriving `tricks === bid` from REQ-011's scoring rule
   * (RVW-924 / REQ-007 AC6).
   */
  readonly outcome?: "hit" | "miss" | null;
}

/** The face-up card box of a revealed seat — the shared card face, tinted to the seat. */
function revealedFace(tint: string | undefined, suit: Suit): CSSProperties {
  return { ...cardFace(suit), background: tint ?? colors.cardFace };
}

/** The compact pane — a white card face, so the bid/tricks colours stay legible (REQ-103). */
const paneStyle: CSSProperties = {
  background: colors.cardFace,
  border: `1px dashed ${colors.cardBorder}`,
  borderRadius: 9,
  padding: "0.4rem 0.75rem",
  color: colors.text,
  textAlign: "left",
};

/** The seat swatch — the seat tint as a colour cue, paired with the name/tag (DES-026). */
function swatchStyle(tint?: string): CSSProperties {
  return {
    display: "inline-block",
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: tint ?? colors.cardFace,
    border: `1px solid ${colors.cardBorder}`,
    marginRight: 6,
  };
}

export function BotHand({
  count,
  label = "Bot hand",
  tint,
  cards,
  name,
  tag,
  bid = null,
  tricks = 0,
  outcome = null,
}: BotHandProps) {
  // REQ-007 AC10: the tricks value is GREEN on a hit and RED on a miss. RVW-924: the outcome is
  // the ENGINE's (`RoundResult.outcome`) — the view no longer re-derives `tricks === bid` (the
  // REQ-011 scoring rule). `null` (before the seat has bid) stays neutral, never a premature red.
  const trickColor =
    outcome === "hit" ? colors.trickHit : outcome === "miss" ? colors.trickMiss : colors.text;

  return (
    <section
      className="bot-hand"
      aria-label={label}
      data-revealed={cards ? "true" : "false"}
      style={cards && tint ? { background: tint } : undefined}
    >
      {cards ? (
        cards.map((card) => (
          <span key={cardId(card)} role="img" aria-label={cardLabel(card)} style={revealedFace(tint, card.suit)}>
            {cardLabel(card)}
          </span>
        ))
      ) : (
        <div className="bot-pane" style={paneStyle}>
          <div className="bot-pane-name" style={{ fontWeight: 700, display: "flex", alignItems: "center" }}>
            {/* The seat tint + the (Pn) tag are the non-colour/colour cues (DES-026); the
                accessible name of the pane stays the seat name (the section's aria-label). */}
            <span aria-hidden="true" style={swatchStyle(tint)} />
            {tag !== undefined && (
              <span aria-hidden="true" style={{ fontWeight: 600, marginRight: 6 }}>
                {tag}
              </span>
            )}
            {name ?? label}
          </div>
          <div className="bot-pane-line" style={{ fontSize: "0.85rem", marginTop: 3 }}>
            <span data-pane="count">
              {count} {count === 1 ? "card" : "cards"}
            </span>
            <span aria-hidden="true"> · </span>
            <span data-pane="bid" style={{ color: colors.bid, fontWeight: 700 }}>
              bid {bid ?? "—"}
            </span>
            <span aria-hidden="true"> · </span>
            <span data-pane="tricks" style={{ color: trickColor, fontWeight: 700 }}>
              {tricks} {tricks === 1 ? "trick" : "tricks"}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
