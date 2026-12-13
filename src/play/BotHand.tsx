// The bot's hand (REQ-007 AC7/AC10). A hand HIDDEN from the viewer is a **COMPACT PANE**: the
// seat's identity (swatch + `(Pn)` tag + name, DES-026), its card count, its bid and its tricks.
// **No face-down card row** is rendered, and no rank or suit ever reaches the DOM or an
// accessible name (REQ-007 AC7), so the bot still plays from public information.
// TASK-050/TASK-052 (REQ-020): in a blind round (round 1 and the final round) the seat's cards
// ARE shown face-up — the `cards` path below renders the real faces.
// TASK-076: the compact pane is shown in EVERY round — including the blind rounds — ALONGSIDE
// the face-up reveal (never instead of it), so the player always has a per-seat bid/tricks
// overview. The pane's background is the seat's own tint (SeatPane, DES-026).
// TASK-055 (REQ-007 AC10): the pane's bid value is blue; the tricks value is GREEN when it
// equals the bid and RED otherwise (the numeric values stay the non-colour cue — REQ-103).
import type { CSSProperties } from "react";
import { cardId, type Card, type Suit } from "../game";
import { colors } from "../theme";
import { cardFace } from "./cardFace";
import { cardLabel } from "./labels";
import { SeatPane } from "./SeatPane";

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
  /** Whether this seat is currently expected to act. */
  readonly isActive?: boolean;
  /** Whether this seat opened the current round. */
  readonly isRoundLeader?: boolean;
  /** Whether this seat leads the current round. */
  readonly isLeader?: boolean;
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
  isActive = false,
  isRoundLeader = false,
  isLeader = false,
}: BotHandProps) {
  return (
    <section
      className="bot-hand"
      aria-label={label}
      data-revealed={cards ? "true" : "false"}
      style={cards && tint ? { background: tint } : undefined}
    >
      {/* The compact pane (REQ-007 AC10 / TASK-076) — the shared `SeatPane`, shown in EVERY
          round. A hidden hand and the human's own hand panel (TASK-075) show the identical seat
          identity + bid + tricks. TASK-076: the pane keeps rendering alongside the face-up reveal
          (below), so a blind round still carries the per-seat bid/tricks overview. When the cards
          are revealed the pane takes its own full-width row, the faces wrapping beneath it. */}
      <div className="bot-hand-pane" style={cards ? { flexBasis: "100%" } : undefined}>
        <SeatPane
          name={name ?? label}
          tag={tag}
          tint={tint}
          count={count}
          bid={bid}
          tricks={tricks}
          outcome={outcome}
          isActive={isActive}
          isRoundLeader={isRoundLeader}
          isLeader={isLeader}
        />
      </div>
      {cards?.map((card) => (
        <span key={cardId(card)} role="img" aria-label={cardLabel(card)} style={revealedFace(tint, card.suit)}>
          {cardLabel(card)}
        </span>
      ))}
    </section>
  );
}
