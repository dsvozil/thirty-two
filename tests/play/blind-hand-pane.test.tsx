// @vitest-environment jsdom
// Sprint-8 acceptance tests (atdd) for TASK-055 — the **compact pane for a hand hidden from
// the viewer** (REQ-007 AC10 / DES-025 / REQ-103, TST-100 + TST-101 in
// docs/sprints/sprint-08/test-strategy.md).
//
// Written BEFORE the view change (Step 3.1): while `BotHand` still renders the hidden hand as a
// row of **face-down card** spans, the assertions below fail — there is no compact pane, no seat
// name / count / bid / tricks text, and no coloured bid/tricks values.
//
// TST-100 — a non-blind round, when a hand hidden from the viewer renders, then it is a compact
//   pane showing the seat name, its card count, its bid and its tricks — and **no face-down card
//   element** is present. (In a blind round the opponents are revealed face-up instead — that is
//   TASK-052's behaviour and is asserted elsewhere.)
// TST-101 — a hidden-hand pane with `bid = 2`: the bid value is **blue**; on an UNSCORED round the
//   tricks value is **neutral** (TASK-068: the green/red hit/miss colour applies only once the
//   round is complete — the numeric values stay the non-colour cue, REQ-103).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { colors } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  cardId,
  createDeck,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

// Three seats, round 3 of 5 — a NON-blind round (only round 1 and the final round are blind). The
// round is mid-play (two tricks resolved, both taken by Player2), so the opponents' panes carry a
// running **bid == tricks** (Player2: bid 2, 2 tricks) and **bid > tricks** (Player3: bid 1, 0
// tricks) — but the round is UNSCORED (TASK-068), so both panes stay NEUTRAL, not green/red.
const ROUND3: MatchSession = {
  players: [Player1, Player2, Player3],
  human: Player1,
  round: 3,
  rounds: 5,
  roundFirstLeader: Player1,
  hands: {
    [Player1]: [card(7, "H")],
    [Player2]: [card(8, "C")],
    [Player3]: [card(9, "C")],
  },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(7, "D") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  deck: deckWithout([
    card(7, "H"),
    card(8, "C"),
    card(9, "C"),
    card(7, "D"),
    card(8, "D"),
    card(9, "D"),
    card(10, "D"),
    card(11, "D"),
    card(12, "D"),
  ]),
  roundTricks: [
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(8, "D") },
        { player: Player2, card: card(9, "D") },
        { player: Player3, card: card(10, "D") },
      ],
      winner: Player2,
    },
    {
      leader: Player2,
      plays: [
        { player: Player2, card: card(11, "D") },
        { player: Player3, card: card(12, "D") },
        { player: Player1, card: card(7, "D") },
      ],
      winner: Player2,
    },
  ],
  bids: [bid(Player1, 1), bid(Player2, 2), bid(Player3, 1)],
  roundScores: {},
  difficulty: "expected",
};

afterEach(cleanup);

/** The compact pane of a seat, by its accessible name (e.g. "Player2 hand"). */
function pane(seat: string): HTMLElement {
  return screen.getByLabelText(`${seat} hand`);
}

/** The pane's bid value element (the blue one). */
function bidValue(seat: string): HTMLElement {
  return pane(seat).querySelector<HTMLElement>('[data-pane="bid"]')!;
}

/** The pane's tricks value element (green on a hit, red on a miss). */
function tricksValue(seat: string): HTMLElement {
  return pane(seat).querySelector<HTMLElement>('[data-pane="tricks"]')!;
}

/** jsdom normalises a hex `color` to `rgb(...)`; compare in the same form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

describe("REQ-007 AC10 (TST-100) — a hand hidden from the viewer is a compact pane", () => {
  it("TST-100 a non-blind hidden hand is a compact pane naming the seat, its count, bid and tricks", () => {
    render(<PlayPage createSession={() => ROUND3} botMoveDelayMs={100000} />);

    const p2 = pane("Player2");
    // the pane names the seat, its card count, its bid and its tricks
    expect(within(p2).getByText(/Player2/)).toBeTruthy();
    expect(p2.textContent).toMatch(/1 card\b/); // Player2 holds one card
    expect(p2.textContent).toMatch(/bid 2/);
    expect(p2.textContent).toMatch(/2 tricks/);

    // it is a compact pane, NOT a face-down card row
    expect(screen.queryAllByLabelText("face-down card")).toHaveLength(0);
    expect(within(p2).queryByText("🂠")).toBeNull();
  });

  it("TST-100 the pane shows each opponent's own count/bid/tricks", () => {
    render(<PlayPage createSession={() => ROUND3} botMoveDelayMs={100000} />);

    const p3 = pane("Player3");
    expect(within(p3).getByText(/Player3/)).toBeTruthy();
    expect(p3.textContent).toMatch(/1 card\b/);
    expect(p3.textContent).toMatch(/bid 1/);
    expect(p3.textContent).toMatch(/0 tricks/);
  });
});

describe("REQ-007 AC10 (TST-101) — bid blue, tricks neutral while the round is unscored", () => {
  it("TST-101 the bid value is blue", () => {
    render(<PlayPage createSession={() => ROUND3} botMoveDelayMs={100000} />);
    expect(bidValue("Player2").style.color).toBe(toRgb(colors.bid));
    expect(bidValue("Player3").style.color).toBe(toRgb(colors.bid));
  });

  it("TST-101 keeps the tricks neutral on an unscored round — no premature green/red (TASK-068)", () => {
    // TASK-068 (before: this test asserted "Player2 bid 2, took 2 → a hit → green" and "Player3
    // bid 1, took 0 → a miss → red" MID-ROUND — the defect: the colour came from the PARTIAL tricks.
    // After: an unscored round is neutral; the green/red mapping is asserted with explicit outcomes
    // in tests/play/bot-hand.test.tsx.)
    render(<PlayPage createSession={() => ROUND3} botMoveDelayMs={100000} />);
    // Player2 bid 2 / took 2 (running) and Player3 bid 1 / took 0 (running) → both NEUTRAL mid-round
    expect(tricksValue("Player2").style.color).toBe(toRgb(colors.text));
    expect(tricksValue("Player2").style.color).not.toBe(toRgb(colors.trickHit));
    expect(tricksValue("Player3").style.color).toBe(toRgb(colors.text));
    expect(tricksValue("Player3").style.color).not.toBe(toRgb(colors.trickMiss));
  });
});
