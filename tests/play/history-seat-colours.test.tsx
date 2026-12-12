// @vitest-environment jsdom
// TST-127 — seat colours in the trick-history panel (TASK-072, REQ-013 / REQ-103 / DES-026).
//
// The user directive: "in history use player colour for all players especially for the player who
// took the trick." Every player's NAME in a history line is now coloured by that player's SEAT
// colour (the text-safe DARKER variant from the single seat-identity mapping, DES-026), the trick
// WINNER is emphasised (bold), and the suit glyphs in the same lines stay coloured (♥/♦ red —
// TASK-067). The colour is never the only cue: the name stays visible (REQ-103). This test was
// DEFERRED to TASK-074 per DEC-047 (user directive: "do not do tests until 074").
//
// TST-127 — when a history line renders, then:
//   * each player's name renders as a `.seat-name` span carrying `data-seat` (the 0-based seat
//     index) and `data-seat-color` = the seat's TEXT-safe colour from the SAME index (DES-026);
//   * the trick winner's span is emphasised (bold + `data-winner`), the others are not;
//   * the suit glyphs keep their colour (♥/♦ red);
//   * the name text stays visible, so the colour is never the sole cue (REQ-103).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { TrickHistory } from "../../src/play/TrickHistory";
import { seatTextColor, colors } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

afterEach(cleanup);

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** A 3-seat trick: K♥ (seat 0), 9♦ (seat 1), 7♣ (seat 2); seat 1 takes it. */
const TRICK: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(13, "H") }, // K♥
    { player: Player2, card: card(9, "D") }, // 9♦
    { player: Player3, card: card(7, "C") }, // 7♣
  ],
  winner: Player2,
};

const PLAYERS = [Player1, Player2, Player3] as const;

/** The `.seat-name` spans of a container, in DOM order. */
function seatNames(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".seat-name"));
}

describe("TST-127 history lines colour every name by its seat colour (TASK-072 / DES-026)", () => {
  it("TST-127 each name carries data-seat + the text-safe seat colour from the SAME index", () => {
    const { container } = render(
      <TrickHistory tricks={[TRICK]} human={Player1} players={PLAYERS} />,
    );

    const names = seatNames(container);
    expect(names).toHaveLength(3);
    names.forEach((span, seatIndex) => {
      expect(span.dataset.seat, "the 0-based seat index").toBe(String(seatIndex));
      // the colour is the text-safe DARKER variant read from the SAME index the name is read from
      expect(span.dataset.seatColor).toBe(seatTextColor(seatIndex));
      expect(span.style.color).toBe(toRgb(seatTextColor(seatIndex)));
      // the name stays VISIBLE — colour is never the only cue (REQ-103)
      expect((span.textContent ?? "").trim()).not.toBe("");
    });
  });

  it("TST-127 emphasises the trick WINNER (bold + data-winner) and no one else", () => {
    const { container } = render(
      <TrickHistory tricks={[TRICK]} human={Player1} players={PLAYERS} />,
    );
    const names = seatNames(container);
    // seat 1 (Player2) won the trick
    names.forEach((span, seatIndex) => {
      if (seatIndex === 1) {
        expect(span.dataset.winner).toBe("true");
        expect(span.style.fontWeight).toBe("bold");
      } else {
        expect(span.dataset.winner).toBeUndefined();
        expect(span.style.fontWeight).not.toBe("bold");
      }
    });
  });

  it("TST-127 keeps the suit glyphs coloured in the same lines (♥/♦ red, TASK-067)", () => {
    const { container } = render(
      <TrickHistory tricks={[TRICK]} human={Player1} players={PLAYERS} />,
    );
    for (const suit of ["H", "D"] as const) {
      const glyph = container.querySelector<HTMLElement>(`.suit-glyph[data-suit="${suit}"]`);
      expect(glyph, `a ${suit} glyph must render`).not.toBeNull();
      expect(glyph!.style.color).toBe(toRgb(colors.cardRed));
    }
  });
});

// Integration: the play page passes the seat order to the history panel, so the colours are
// wired, not just available.
const HISTORY_SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(7, "C")], [Player2]: [card(8, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: createDeck().filter((c) => ![card(7, "C"), card(8, "C")].map(cardId).includes(cardId(c))),
  // the round already holds the finished trick → it lands in the history panel
  roundTricks: [
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(13, "H") },
        { player: Player2, card: card(9, "H") },
      ],
      winner: Player1,
    },
  ],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

describe("TST-127 the play page wires the seat colours into the history (TASK-072 / REQ-013)", () => {
  it("TST-127 the history names carry their seat colours on the play page", () => {
    render(<PlayPage createSession={() => HISTORY_SESSION} botMoveDelayMs={100000} />);
    const history = screen.getByRole("region", { name: "History" });
    const names = within(history).getAllByText(/You|Player2/, { selector: ".seat-name" });
    expect(names.length).toBeGreaterThanOrEqual(2);
    for (const span of names) {
      expect((span as HTMLElement).dataset.seatColor).toBeTruthy();
    }
  });
});
