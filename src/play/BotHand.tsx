// The bot's hand. Normally rendered face-down: the card COUNT only (REQ-007 AC7) — no rank or
// suit ever reaches the DOM or an accessible name, so the bot plays from public information.
// TASK-050/TASK-052 (REQ-020, multiplayer): in a blind round (round 1 and the final round) the
// seat's cards ARE shown face-up (the opponents' hands are public that round), so `cards`
// renders the real faces.
// TASK-051 (REQ-103): the section carries the seat's light tint, so each player's hand is
// identifiable at a glance. One instance stands for one seat; the section carries the seat name.
import type { CSSProperties } from "react";
import { cardId, type Card } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel } from "./labels";

export interface BotHandProps {
  /** How many face-down cards the seat holds (ignored when `cards` is given). */
  readonly count: number;
  /** The seat's accessible name (e.g. "Player2 hand"). */
  readonly label?: string;
  /** The seat's light background tint (TASK-051) — identifies whose hand this is. */
  readonly tint?: string;
  /** TASK-050: when given, the seat's cards are REVEALED face-up (round-1 blind reveal). */
  readonly cards?: readonly Card[];
}

const faceDown: CSSProperties = {
  ...cardFace,
  background: `repeating-linear-gradient(45deg, ${colors.botPatternLight}, ${colors.botPatternLight} 6px, ${colors.botPatternDark} 6px, ${colors.botPatternDark} 12px)`,
};

/** The face-up card box of a revealed seat — the shared card face, tinted to the seat. */
function revealedFace(tint?: string): CSSProperties {
  return { ...cardFace, background: tint ?? colors.cardFace };
}

export function BotHand({ count, label = "Bot hand", tint, cards }: BotHandProps) {
  return (
    <section
      className="bot-hand"
      aria-label={label}
      data-revealed={cards ? "true" : "false"}
      style={tint ? { background: tint } : undefined}
    >
      {cards
        ? cards.map((card) => (
            <span key={cardId(card)} role="img" aria-label={cardLabel(card)} style={revealedFace(tint)}>
              {cardLabel(card)}
            </span>
          ))
        : Array.from({ length: count }, (_, index) => (
            <span key={index} role="img" aria-label="face-down card" style={faceDown}>
              🂠
            </span>
          ))}
    </section>
  );
}
