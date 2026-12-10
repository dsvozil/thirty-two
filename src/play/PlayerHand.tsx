// The player's hand: each card is a real <button> (keyboard-operable) with an accessible
// name (`7♥`), `aria-pressed` for the SELECTED card (DES-008) and disabled while it is not
// the player's turn (sequential play — REQ-007 AC3, guarded until the bot has led).
//
// Playing is a **deliberate two-step**: the first activation selects the card (the
// `aria-pressed` "toggle" state), the second plays it. Focus alone never sets the pressed
// state — that was RVW-116 (merely focusing a card announced "toggle button, pressed").
//
// The focus ring (the browser's default outline) and the selection cue (an inset
// box-shadow) coexist and are distinguished by SHAPE, not colour (RVW-105).
import type { CSSProperties, Ref } from "react";
import { cardId, type Card } from "../game";
import { colors } from "../theme";
import { cardLabel } from "./labels";

export interface PlayerHandProps {
  readonly cards: readonly Card[];
  /** Whether it is the human's turn (false -> cards are non-interactive). */
  readonly interactive: boolean;
  /** The id (`7H`) of the selected card, or null. */
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly onPlay: (card: Card) => void;
  /** Optional ref to the hand section — the first enabled card is the focus target (RVW-115). */
  readonly sectionRef?: Ref<HTMLElement>;
}

const base: CSSProperties = {
  width: 64,
  height: 92,
  display: "grid",
  placeItems: "center",
  fontSize: "1.4rem",
  borderRadius: 8,
  border: `1px solid ${colors.cardBorder}`,
  background: colors.cardFace,
  color: colors.text,
};

export function PlayerHand({
  cards,
  interactive,
  selectedId,
  onSelect,
  onPlay,
  sectionRef,
}: PlayerHandProps) {
  return (
    <section
      ref={sectionRef}
      aria-label="Your hand"
      style={{ display: "flex", gap: "0.75rem", justifyContent: "center", margin: "1rem 0", minHeight: 92 }}
    >
      {cards.map((card) => {
        const id = cardId(card);
        const selected = selectedId === id;
        return (
          <button
            key={id}
            type="button"
            disabled={!interactive}
            aria-pressed={selected}
            onClick={() => (selected ? onPlay(card) : onSelect(id))}
            style={{
              ...base,
              cursor: interactive ? "pointer" : "not-allowed",
              opacity: interactive ? 1 : 0.5,
              // the selection cue is an inset ring (a distinct SHAPE from the focus outline)
              boxShadow: selected ? `inset 0 0 0 3px ${colors.focusRing}` : undefined,
            }}
          >
            {cardLabel(card)}
          </button>
        );
      })}
    </section>
  );
}
