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
import { cardFace } from "./cardFace";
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
  /** The section's accessible name. Defaults to "Your hand"; TASK-035 passes the blind-hand label. */
  readonly label?: string;
}

const base: CSSProperties = {
  ...cardFace,
  background: colors.cardFace,
};

/**
 * The rendered style of one hand card. Exported so the contrast test (TST-038) can assert
 * the ACTUAL composed pairs (the label on its surface) rather than only isolated hex
 * (RVW-109). A disabled card dims its **surface**, never its label — dimming the text
 * (the old `opacity: .5`) dropped the pair to ~3.36:1.
 */
export function handCardStyle(interactive: boolean, selected: boolean): CSSProperties {
  return {
    ...base,
    cursor: interactive ? "pointer" : "not-allowed",
    background: interactive ? colors.cardFace : colors.disabledSurface,
    boxShadow: selected ? `inset 0 0 0 3px ${colors.selectionRing}` : undefined,
  };
}

export function PlayerHand({
  cards,
  interactive,
  selectedId,
  onSelect,
  onPlay,
  sectionRef,
  label = "Your hand",
}: PlayerHandProps) {
  return (
    <section
      ref={sectionRef}
      aria-label={label}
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
            style={handCardStyle(interactive, selected)}
          >
            {cardLabel(card)}
          </button>
        );
      })}
    </section>
  );
}
