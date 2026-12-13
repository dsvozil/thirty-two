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
//
// TASK-062 (REQ-002 / REQ-007 AC6): the hand is drawn SORTED BY VALUE descending (rank, then
// suit) — the strongest card at the left — and, when the human is ANSWERING an open trick, a
// vertical SPLITTER separates the cards that BEAT the trick's best card (left) from those that
// do not (right). The order and the predicate come from `src/game/` (`sortByValueDescending`,
// `beatsCurrentTrick`) — the view re-implements no rule. The splitter is ADVISORY (every card
// stays playable — no follow-suit rule) and is hidden when the human leads or no card beats.
import { Fragment, type CSSProperties, type Ref } from "react";
import { beatsCurrentTrick, cardId, sortByValueDescending, type Card, type Suit } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel } from "./labels";
import { SeatPane } from "./SeatPane";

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
  /**
   * The strongest card of the open trick the human is answering, or `null`/omitted when the
   * human **leads** (TASK-062). It drives the advisory splitter only — every card stays playable.
   */
  readonly currentBest?: Card | null;
  /**
   * The human's own seat status (TASK-075): its identity (name + `(Pn)` tag) and its live
   * current-round bid/tricks, rendered as a compact pane at the top of the hand section — the SAME
   * display the opponents' hidden-hand pane shows (the shared `SeatPane`). Absent -> no pane, so a
   * bare hand renders as before. The tricks colour comes from the engine's `outcome` (TASK-068:
   * neutral until the round is scored — never the +10 bonus). The seat tint is this section's
   * `tint`. This is the human's ONLY bid/tricks display — it is not repeated in the points panel.
   */
  readonly status?: {
    readonly name: string;
    readonly tag?: string;
    readonly bid?: number | null;
    readonly tricks?: number;
    readonly outcome?: "hit" | "miss" | null;
    readonly isActive?: boolean;
    readonly isRoundLeader?: boolean;
    readonly isLeader?: boolean;
  };
}

const base = (suit?: Suit): CSSProperties => ({
  ...cardFace(suit),
  background: colors.cardFace,
});

/**
 * The rendered style of one hand card. Exported so the contrast test (TST-038) can assert
 * the ACTUAL composed pairs (the label on its surface) rather than only isolated hex
 * (RVW-109). A disabled card dims its **surface**, never its label — dimming the text
 * (the old `opacity: .5`) dropped the pair to ~3.36:1. TASK-051: an interactive card wears
 * the seat's tint; a disabled card keeps the neutral dimmed surface. TASK-061: the label
 * colour is the suit's (hearts/diamonds red — `cardFace`/`theme.cardColor`). RVW-943: `suit` is
 * OPTIONAL — omitting it keeps the dark text colour (no real suit is used as a "no suit" sentinel).
 */
export function handCardStyle(
  interactive: boolean,
  selected: boolean,
  tint?: string,
  suit?: Suit,
): CSSProperties {
  return {
    ...base(suit),
    cursor: interactive ? "pointer" : "not-allowed",
    background: interactive ? (tint ?? colors.cardFace) : colors.disabledSurface,
    boxShadow: selected ? `inset 0 0 0 3px ${colors.selectionRing}` : undefined,
  };
}

/** The advisory splitter's inline shape (TASK-062): a thin vertical rule spanning the cards. */
const splitterStyle: CSSProperties = {
  alignSelf: "stretch",
  width: 2,
  minHeight: 92,
  borderRadius: 1,
  background: colors.cardBorder,
};

/** The visible legend beside the splitter (RVW-945) — small, centred on the split line. */
const splitterLegendStyle: CSSProperties = {
  alignSelf: "center",
  fontSize: "0.7rem",
  color: colors.text,
  padding: "0 2px",
  whiteSpace: "nowrap",
};

/**
 * The human's own status pane wrapper (TASK-075): full-width, so it sits on its own line and the
 * cards wrap below it inside the wrapping hand row.
 */
const handStatusStyle: CSSProperties = {
  flexBasis: "100%",
  width: "100%",
};

export function PlayerHand({
  cards,
  interactive,
  selectedId,
  onSelect,
  onPlay,
  sectionRef,
  label = "Your hand",
  tint,
  currentBest = null,
  status,
}: PlayerHandProps) {
  // Sorted by value (strongest first) so the "beats the trick" cards form a contiguous prefix
  // (TASK-062). `sortByValueDescending` / `beatsCurrentTrick` are the engine's rules — the view
  // only lays them out (REQ-007 AC6).
  const ordered = sortByValueDescending(cards);
  const beating =
    currentBest === null ? 0 : ordered.filter((card) => beatsCurrentTrick(card, currentBest)).length;
  // The splitter is HIDDEN when the human leads (no current trick) or when NO card beats.
  const split = currentBest !== null && beating > 0 ? beating : null;

  return (
    <section
      ref={sectionRef}
      className="player-hand"
      aria-label={label}
      // Left-aligned so the split position is stable (TASK-062), and the seat tint when given.
      style={{ justifyContent: "flex-start", ...(tint ? { background: tint } : {}) }}
    >
      {/* TASK-075 (REQ-007 AC10 / REQ-010 / REQ-011 / REQ-103): the human's own seat identity +
          live bid/tricks — the SAME compact pane the opponents use (shared `SeatPane`), spanning
          the hand row (flex-basis 100%) so the cards wrap below it. Shown only when `status` is
          given (PlayPage), so a bare hand is unchanged. */}
      {status !== undefined && (
        <div className="hand-status" style={handStatusStyle}>
          <SeatPane
            name={status.name}
            tag={status.tag}
            tint={tint}
            bid={status.bid ?? null}
            tricks={status.tricks ?? 0}
            outcome={status.outcome ?? null}
            isActive={status.isActive}
            isRoundLeader={status.isRoundLeader}
            isLeader={status.isLeader}
          />
        </div>
      )}
      {ordered.map((card, index) => {
        const id = cardId(card);
        const selected = selectedId === id;
        return (
          <Fragment key={id}>
            {split !== null && index === split && (
              <>
                <span
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Cards that beat the current trick"
                  className="hand-split"
                  style={splitterStyle}
                />
                {/* RVW-945: a VISIBLE legend beside the split line — a bare line does not say
                    what it separates. Decorative for AT (the separator's aria-label carries it). */}
                <span className="hand-split-legend" aria-hidden="true" style={splitterLegendStyle}>
                  beats the trick
                </span>
              </>
            )}
            <button
              type="button"
              disabled={!interactive}
              aria-pressed={selected}
              onClick={() => (selected ? onPlay(card) : onSelect(id))}
              style={handCardStyle(interactive, selected, tint, card.suit)}
            >
              {cardLabel(card)}
            </button>
          </Fragment>
        );
      })}
      {/* RVW-945/954: when EVERY card beats the current best there is nothing to separate, so
          no splitter (and no trailing line) is drawn — the sorted hand simply renders as-is. */}
    </section>
  );
}
