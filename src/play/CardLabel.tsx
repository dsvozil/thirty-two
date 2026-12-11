// Coloured suit glyphs for TEXT labels (TASK-067 / REQ-007 / REQ-103).
//
// Sprint-8 TASK-061 coloured only the card-face BOX (`cardFace` → `theme.cardColor`): a card
// drawn as a face was red on hearts/diamonds, but a suit glyph rendered as plain text — the
// help rules, the trick-history lines, the trick-result status line — stayed the default dark
// colour. This module routes every text glyph through the ONE suit→colour decision
// (`theme.cardColor`): **♥/♦ red**, **♣/♠ dark**.
//
// The string content is unchanged — only the glyph's colour differs — so accessible names and
// text assertions stay identical. The glyph itself is always rendered, so colour is never the
// only cue (REQ-103 — never colour alone).
import type { ReactNode } from "react";
import { rankLabel, type Card, type Suit } from "../game";
import { cardColor } from "../theme";
import { suitSymbol } from "./labels";

/** A single suit glyph, coloured (♥/♦ red, ♣/♠ dark) from `theme.cardColor`. */
export function SuitGlyph({ suit }: { readonly suit: Suit }): ReactNode {
  return (
    <span className="suit-glyph" data-suit={suit} style={{ color: cardColor(suit) }}>
      {suitSymbol(suit)}
    </span>
  );
}

/** A card's label `K♥` — the rank text plus the coloured suit glyph; the text is unchanged. */
export function CardLabel({ card }: { readonly card: Card }): ReactNode {
  return (
    <span className="card-label">
      {rankLabel(card.rank)}
      <SuitGlyph suit={card.suit} />
    </span>
  );
}

/** The suit glyphs as they appear in prose, mapped back to their suit. */
const GLYPH_SUIT: Readonly<Record<string, Suit>> = { "♥": "H", "♦": "D", "♠": "S", "♣": "C" };

/**
 * Renders a plain string, colouring every suit glyph inside it (♥/♦ red, ♣/♠ dark). For lines
 * that MIX a glyph with free text (the help rules, the status line): only the glyphs take colour,
 * the surrounding text is untouched, and the concatenated text is identical.
 */
export function SuitText({ children }: { readonly children: string }): ReactNode {
  const parts = children.split(/([♥♦♠♣])/);
  return (
    <>
      {parts.map((part, index) => {
        const suit = GLYPH_SUIT[part];
        return suit === undefined ? part : <SuitGlyph key={index} suit={suit} />;
      })}
    </>
  );
}
