// The bot's hand, rendered face-down: the card COUNT only (REQ-007 AC6). No value or suit
// id ever reaches the DOM or an accessible name — the bot plays from public information.
import type { CSSProperties } from "react";
import { colors } from "../theme";

export interface BotHandProps {
  readonly count: number;
}

const faceDown: CSSProperties = {
  width: 64,
  height: 92,
  display: "grid",
  placeItems: "center",
  fontSize: "1.4rem",
  borderRadius: 8,
  border: `1px solid ${colors.cardBorder}`,
  background: `repeating-linear-gradient(45deg, ${colors.botPatternLight}, ${colors.botPatternLight} 6px, ${colors.botPatternDark} 6px, ${colors.botPatternDark} 12px)`,
  color: colors.text,
};

export function BotHand({ count }: BotHandProps) {
  return (
    <section
      aria-label="Bot hand"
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
