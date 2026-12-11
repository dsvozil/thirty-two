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
import { cardId, type Card, type Suit } from "../game";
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
  /** The human seat's light background tint (TASK-051) — colours the hand area and its cards. */
  readonly tint?: string;
}

const base = (suit: Suit): CSSProperties => ({
  ...cardFace(suit),
  background: colors.cardFace,
});

/**
 * The rendered style of one hand card. Exported so the contrast test (TST-038) can assert
 * the ACTUAL composed pairs (the label on its surface) rather than only isolated hex
 * (RVW-109). A disabled card dims its **surface**, never its label — dimming the text
 * (the old `opacity: .5`) dropped the pair to ~3.36:1. TASK-051: an interactive card wears
 * the seat's tint; a disabled card keeps the neutral dimmed surface. TASK-061: the label
 * colour is the suit's (hearts/diamonds red — `cardFace`/`theme.cardColor`); the default `C`
 * keeps the dark text colour for callers that pass no suit.
 */
export function handCardStyle(
  interactive: boolean,
  selected: boolean,
  tint?: string,
  suit: Suit = "C",
): CSSProperties {
  return {
    ...base(suit),
    cursor: interactive ? "pointer" : "not-allowed",
    background: interactive ? (tint ?? colors.cardFace) : colors.disabledSurface,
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
  tint,
}: PlayerHandProps) {
  return (
    <section
      ref={sectionRef}
      className="player-hand"
      aria-label={label}
      style={tint ? { background: tint } : undefined}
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
            style={handCardStyle(interactive, selected, tint, card.suit)}
          >
            {cardLabel(card)}
          </button>
        );
      })}
    </section>
  );
}
