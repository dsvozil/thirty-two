// The bot's hand, rendered face-down: the card COUNT only (REQ-007 AC7). No rank or suit ever
// reaches the DOM or an accessible name — the bot plays from public information. One component
// instance stands for one seat; the section carries the seat's name (e.g. "Player2 hand").
import type { CSSProperties } from "react";
import { colors } from "../theme";
import { cardFace } from "./cardFace";

export interface BotHandProps {
  /** How many face-down cards the seat holds. */
  readonly count: number;
  /** The seat's accessible name (e.g. "Player2 hand"). */
  readonly label?: string;
}

const faceDown: CSSProperties = {
  ...cardFace,
  background: `repeating-linear-gradient(45deg, ${colors.botPatternLight}, ${colors.botPatternLight} 6px, ${colors.botPatternDark} 6px, ${colors.botPatternDark} 12px)`,
};

export function BotHand({ count, label = "Bot hand" }: BotHandProps) {
  return (
    <section
      aria-label={label}
      style={{ display: "flex", gap: "0.5rem", justifyContent: "center", margin: "1rem 0", minHeight: 92 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <span key={index} role="img" aria-label="face-down card" style={faceDown}>
          🂠
        </span>
      ))}
    </section>
  );
}
