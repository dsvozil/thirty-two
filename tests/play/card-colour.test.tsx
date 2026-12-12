// @vitest-environment jsdom
// Sprint-8 acceptance test (atdd) for TASK-061 — the **card-face suit colours** (REQ-007 /
// REQ-103, TST-113 in docs/sprints/sprint-08/test-strategy.md).
//
// Written BEFORE the colour is applied (PRODUCE Step 3.1): while every card face still renders in
// the dark text colour, the "hearts/diamonds are red" assertions below fail — RED for the right
// reason. The colour is later applied by the single suit→colour helper `theme.cardColor`, used by
// `src/play/cardFace.ts` (no duplicated mapping).
//
// TST-113 — a card face, wherever it is drawn (the human hand, the table, a revealed blind hand,
// the trick-result overlay):
//   * renders ♥ and ♦ in RED;
//   * renders ♣ and ♠ in the dark text colour (`theme.colors.text`);
//   * always shows the suit GLYPH (the non-colour cue — REQ-103, never colour alone);
//   * keeps the red-on-white pair ≥ 4.5:1.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BotHand } from "../../src/play/BotHand";
import { PlayerHand } from "../../src/play/PlayerHand";
import { Table } from "../../src/play/Table";
import TrickResultOverlay from "../../src/play/TrickResultOverlay";
import { colors } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  type Card,
  type Rank,
  type Trick,
  type TrickPlay,
} from "../../src/game";

const card = (rank: Rank, suit: Card["suit"]): Card => ({ rank, suit });

const SUITS: readonly { suit: Card["suit"]; glyph: string }[] = [
  { suit: "H", glyph: "♥" },
  { suit: "D", glyph: "♦" },
  { suit: "S", glyph: "♠" },
  { suit: "C", glyph: "♣" },
];

/** The four 7s, one per suit — the smallest label that carries each glyph. */
const FOUR_CARDS = SUITS.map(({ suit }) => card(7, suit));
const SEATS = [Player1, Player2, Player3, Player4] as const;

afterEach(cleanup);

/** The rendered text colour of a card face. */
function colourOf(element: HTMLElement): string {
  return element.style.color;
}

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** A colour is "red" when the red channel clearly dominates (and is not near-black). */
function isRed(colour: string): boolean {
  const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(colour);
  if (match === null) return false;
  const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return r > g && r > b && r - Math.max(g, b) >= 40 && r >= 120;
}

/** WCAG 2.1 sRGB channel linearisation. */
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** The WCAG relative luminance of an `#rrggbb` or `rgb(r, g, b)` colour. */
function luminance(colour: string): number {
  if (colour.startsWith("#")) {
    const clean = colour.replace("#", "");
    const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }
  const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(colour);
  if (match === null) throw new Error(`unparseable colour: ${colour}`);
  const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The WCAG contrast ratio between two colours. */
function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Assert one card face: red for ♥/♦, the dark text colour for ♣/♠, and the glyph always shown. */
function expectCardFace(element: HTMLElement, suit: Card["suit"], glyph: string, where: string): void {
  // the GLYPH is the non-colour cue and must always render (REQ-103 — never colour alone).
  expect(element.textContent, `${where}: the ${glyph} glyph must be shown`).toContain(glyph);
  const colour = colourOf(element);
  if (suit === "H" || suit === "D") {
    expect(isRed(colour), `${where}: ${glyph} must be red, got ${colour}`).toBe(true);
  } else {
    expect(colour, `${where}: ${glyph} must be the dark text colour`).toBe(toRgb(colors.text));
  }
}

describe("REQ-007 / REQ-103 (TST-113) — hearts and diamonds render red on every card face", () => {
  it("TST-113 the human hand colours ♥/♦ red and ♣/♠ dark, always showing the glyph", () => {
    render(
      <PlayerHand cards={FOUR_CARDS} interactive selectedId={null} onSelect={() => {}} onPlay={() => {}} />,
    );
    for (const { suit, glyph } of SUITS) {
      expectCardFace(screen.getByRole("button", { name: `7${glyph}` }), suit, glyph, "hand");
    }
  });

  it("TST-113 the table colours ♥/♦ red and ♣/♠ dark, always showing the glyph", () => {
    const plays: TrickPlay[] = FOUR_CARDS.map((c, index) => ({ player: SEATS[index]!, card: c }));
    render(
      <Table plays={plays} players={[...SEATS]} human={Player1} tintFor={() => colors.cardFace} />,
    );
    for (const { suit, glyph } of SUITS) {
      expectCardFace(screen.getByText(`7${glyph}`), suit, glyph, "table");
    }
  });

  it("TST-113 a revealed blind hand colours ♥/♦ red and ♣/♠ dark, always showing the glyph", () => {
    render(<BotHand count={FOUR_CARDS.length} cards={FOUR_CARDS} tint={colors.cardFace} name="Player2" />);
    for (const { suit, glyph } of SUITS) {
      expectCardFace(screen.getByRole("img", { name: `7${glyph}` }), suit, glyph, "revealed blind hand");
    }
  });

  it("TST-113 the trick-result overlay colours ♥/♦ red and ♣/♠ dark, always showing the glyph", () => {
    const plays: TrickPlay[] = FOUR_CARDS.map((c, index) => ({ player: SEATS[index]!, card: c }));
    const trick: Trick = { leader: Player1, plays, winner: Player1 };
    render(
      <TrickResultOverlay
        trick={trick}
        players={[...SEATS]}
        human={Player1}
        results={{}}
        round={1}
        trickNumber={1}
        roundComplete={false}
        tintFor={() => colors.cardFace}
        onDismiss={() => {}}
      />,
    );
    for (const { suit, glyph } of SUITS) {
      const face = screen.getByRole("img", { name: new RegExp(`card 7${glyph}$`) });
      expectCardFace(face, suit, glyph, "trick-result overlay");
    }
  });

  it("TST-113 keeps the red-on-white pair ≥ 4.5:1", () => {
    render(<PlayerHand cards={FOUR_CARDS} interactive selectedId={null} onSelect={() => {}} onPlay={() => {}} />);
    const heart = colourOf(screen.getByRole("button", { name: "7♥" }));
    expect(contrast(heart, toRgb(colors.cardFace))).toBeGreaterThanOrEqual(4.5);
  });
});
