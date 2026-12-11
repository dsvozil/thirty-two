// @vitest-environment jsdom
// Regression / acceptance tests for TASK-068 (REQ-011 / REQ-007) — the round-points "sumup".
//
// THE DEFECT (reproduced here FIRST, RED): the engine scores a round ONLY when it is complete
// (`session.ts` `scoreRound(bids, roundTricksWon)` at the round boundary), but `roundResults()`
// computed each seat's `outcome` as `bid === running tricks` from the PARTIAL, in-progress
// `roundTricks` while the round was still unscored. The trick-result overlay then called
// `scoreRound(bids, tricksTaken)` on those partial tricks, so after ANY NON-FINAL trick a seat
// whose running tricks equalled its bid was shown as a HIT with the +10 bonus (`10 + 2 = 12`) —
// even though the round could still end as a MISS. The same partial count made the compact pane
// green/red and the scoreboard's Result column read "hit"/"miss" mid-round.
//
// AFTER THE FIX: the +10 bonus / the `bonus + tricks = score` equation and the hit/miss state
// apply ONLY to a COMPLETE (scored) round. Mid-round the view shows a PROVISIONAL (neutral)
// state and the running tricks, never the bonus.
//
// Written BEFORE the fix (Step 3.1): the mid-round assertions below fail while the view still
// applies the bonus to the partial count. The round-end assertion pins the final score to the
// engine's own `scoreRound` on the COMPLETE tricks (so the fix cannot over-correct and hide a
// legitimate, complete round's bonus).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  Player3,
  cardId,
  createDeck,
  roundResults,
  scoreRound,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";
import { colors } from "../../src/theme";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

afterEach(cleanup);

/** A bot "thinks" then plays; flush its pending timer (tests pass botMoveDelayMs=0). */
async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

/** Play a card through the deliberate two-step interaction (select, then play). */
function playCard(name: string): void {
  const button = screen.getByRole("button", { name });
  fireEvent.click(button); // select
  fireEvent.click(button); // play
}

/** jsdom normalises a hex `color` to `rgb(...)`; compare in the same form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

// ---------------------------------------------------------------------------
// Fixture A — mid-round, 3 players, round 4 (r = 4). Two tricks are resolved (both won by P1);
// the human (P1) completes the third with 7♣ while Player2 wins it (K♠). P1 bid 2 and has taken
// 2 → its running tricks EQUAL its bid, so the pre-fix view shows P1 as a HIT (`10 + 2 = 12`)
// although the round (3 of 4 tricks done) is NOT complete. This is the defect's canonical repro.
// ---------------------------------------------------------------------------
const RESOLVED_TRICK1: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "S") }, // A♠
    { player: Player2, card: card(7, "H") }, // 7♥
    { player: Player3, card: card(7, "D") }, // 7♦
  ],
  winner: Player1,
};
const RESOLVED_TRICK2: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "H") }, // A♥
    { player: Player2, card: card(8, "H") }, // 8♥
    { player: Player3, card: card(8, "D") }, // 8♦
  ],
  winner: Player1,
};
const MID_ROUND_3P: MatchSession = {
  players: [Player1, Player2, Player3],
  human: Player1,
  round: 4,
  rounds: 16,
  roundFirstLeader: Player1,
  hands: {
    [Player1]: [card(7, "C")], // 7♣ — the completing card
    [Player2]: [card(9, "D")],
    [Player3]: [card(9, "H")],
  },
  trick: {
    leader: Player2,
    plays: [
      { player: Player2, card: card(13, "S") }, // K♠
      { player: Player3, card: card(9, "C") }, // 9♣
    ],
  },
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  roundTricks: [RESOLVED_TRICK1, RESOLVED_TRICK2],
  bids: [bid(Player1, 2), bid(Player2, 0), bid(Player3, 0)],
  roundScores: {},
  difficulty: "expected",
};

// ---------------------------------------------------------------------------
// Fixture B — mid-round, 3 players, round 3 of 5 (a NON-blind round). Two tricks resolved (both
// won by Player2); Player2 bid 2 (running HIT) and Player3 bid 1 / took 0 (running MISS). Used for
// the compact pane's provisional state.
// ---------------------------------------------------------------------------
const MID_ROUND_PANE: MatchSession = {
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

// ---------------------------------------------------------------------------
// Fixture C — mid-round, 2 players, round 2. Trick 1 is finished (P1 won it); P1 bid 1 and took 1
// (running HIT). Used for the scoreboard's Result column. Round 1 is already scored in `history`.
// ---------------------------------------------------------------------------
const ROUND1_SCORED: Round = {
  number: 1,
  tricks: [
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(13, "H") },
        { player: Player2, card: card(9, "H") },
      ],
      winner: Player1,
    },
  ],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  scores: { [Player1]: 11, [Player2]: 2 },
};
const MID_ROUND_2P: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 4,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [card(8, "C")] },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(7, "D") }] },
  actor: Player2,
  phase: "othersTurn",
  history: [ROUND1_SCORED],
  result: null,
  roundTricks: [
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(14, "H") },
        { player: Player2, card: card(8, "D") },
      ],
      winner: Player1,
    },
  ],
  bids: [bid(Player1, 1), bid(Player2, 1)],
  roundScores: { [Player1]: 11, [Player2]: 2 },
  difficulty: "expected",
};

// ---------------------------------------------------------------------------
// Fixture D — a COMPLETE round (the match's only round): 2 players, round 1 of 1. The human (P1)
// leads A♥, the bot answers 9♥; P1 wins → the round is scored and the match is over. P1 bid 1 /
// took 1 → a HIT (10 + 1 = 11); P2 bid 0 / took 0 → a HIT (10 + 0 = 10). The bonus here is REAL.
// ---------------------------------------------------------------------------
const FINAL_ROUND_2P: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  rounds: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(14, "H")], [Player2]: [card(9, "H")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  roundTricks: [],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  roundScores: {},
  difficulty: "expected",
};

/** The scoreboard's per-seat cell text in the column whose header matches `name`. */
function scoreCell(seat: string, name: RegExp): string {
  const table = screen.getByRole("table", { name: /scoreboard/i });
  const row = within(table).getByRole("rowheader", { name: seat }).closest("tr")!;
  const cells = [within(row).getByRole("rowheader", { name: seat }), ...within(row).getAllByRole("cell")];
  const headers = within(table)
    .getAllByRole("columnheader")
    .map((head) => (head.textContent ?? "").trim());
  const index = headers.findIndex((head) => name.test(head));
  expect(index).toBeGreaterThanOrEqual(0);
  return (cells[index]!.textContent ?? "").trim();
}

// ---------------------------------------------------------------------------
// 1) The SELECTOR contract: `roundResults` never reports a hit/miss for an unscored round.
// ---------------------------------------------------------------------------
describe("TASK-068 — roundResults is provisional while the round is unscored (REQ-011 / REQ-007)", () => {
  it("reports outcome=null and scored=false mid-round — even when the running tricks equal the bid", () => {
    // Mid-round: P1 bid 2 and has taken 2 → bid === running tricks, but the round is NOT scored.
    const results = roundResults(MID_ROUND_3P);
    expect(results[Player1]).toEqual({ bid: 2, tricks: 2, outcome: null, scored: false });
    // The running counts are still exposed (the view shows them). Before the completing play only
    // Player1 has taken a trick (the two resolved tricks are both its).
    expect(results[Player2]!.tricks).toBe(0);
    expect(results[Player3]!.tricks).toBe(0);
  });

  it("reports the final hit/miss and scored=true for a complete (in-history) round", () => {
    // The match-over session has its round in `history` (P1 bid 3 / took 3).
    const results = roundResults(SCORED_2P);
    expect(results[Player1]).toEqual({ bid: 3, tricks: 3, outcome: "hit", scored: true });
    expect(results[Player2]).toEqual({ bid: 0, tricks: 0, outcome: "hit", scored: true });
  });
});

// A complete round in `history` and the session's `round` pointing at it (the match is over).
const SCORED_ROUND: Round = {
  number: 3,
  tricks: [
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(14, "H") },
        { player: Player2, card: card(8, "D") },
      ],
      winner: Player1,
    },
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(13, "H") },
        { player: Player2, card: card(9, "D") },
      ],
      winner: Player1,
    },
    {
      leader: Player1,
      plays: [
        { player: Player1, card: card(12, "H") },
        { player: Player2, card: card(10, "D") },
      ],
      winner: Player1,
    },
  ],
  bids: [bid(Player1, 3), bid(Player2, 0)],
  scores: { [Player1]: 13, [Player2]: 10 },
};
const SCORED_2P: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: SCORED_ROUND.tricks[2]!,
  actor: null,
  phase: "matchOver",
  history: [SCORED_ROUND],
  result: null,
  roundTricks: [],
  bids: [],
  roundScores: { [Player1]: 13, [Player2]: 10 },
  difficulty: "expected",
};

// ---------------------------------------------------------------------------
// 2) The trick-result overlay: NO `bonus + tricks = score` equation (and therefore no +10) until
//    the round is complete; mid-round it shows the running tricks with a "not final" note.
// ---------------------------------------------------------------------------
describe("TASK-068 — the trick-result overlay gates the hit bonus to a COMPLETE round (REQ-007 AC9 / REQ-011)", () => {
  it("mid-round: no equation and no +10 bonus appear — only running tricks and a 'not final' note", async () => {
    render(<PlayPage createSession={() => MID_ROUND_3P} botMoveDelayMs={0} />);
    playCard("7♣"); // the human answers; Player2 wins the trick (K♠)
    await flushBot();

    const dialog = screen.getByRole("dialog", { name: /trick won by/i });
    // The defect would render "10 + 2 = 12" for P1 here — the round is NOT complete.
    expect(within(dialog).queryByText("10 + 2 = 12")).toBeNull();
    expect(within(dialog).queryAllByText(/^\d+ \+ \d+ = \d+$/)).toHaveLength(0);
    // The running tricks are still shown (the view keeps the partial counts).
    expect(within(dialog).getAllByText(/so far/i).length).toBeGreaterThanOrEqual(1);
    // …with the explicit "points not final yet" note.
    expect(within(dialog).getByText(/in progress/i)).toBeTruthy();
    expect(within(dialog).getByText(/not final/i)).toBeTruthy();
  });

  it("round-end: the equation appears and its score EQUALS the engine's scoreRound on the complete tricks", async () => {
    render(<PlayPage createSession={() => FINAL_ROUND_2P} botMoveDelayMs={0} />);
    playCard("A♥"); // the human leads the round's only trick
    await flushBot(); // the bot answers; the round — and the match — complete

    const dialog = screen.getByRole("dialog", { name: /trick won by/i });
    // The engine's authority on the complete round (P1 hits 1 → 11; P2 hits 0 → 10).
    const scores = scoreRound(
      [bid(Player1, 1), bid(Player2, 0)],
      { [Player1]: 1, [Player2]: 0 },
    );
    expect(within(dialog).getByText(`10 + 1 = ${scores[Player1]}`)).toBeTruthy();
    expect(within(dialog).getByText(`10 + 0 = ${scores[Player2]}`)).toBeTruthy();
    // A complete round shows the equation, never the "not final" note.
    expect(within(dialog).queryByText(/not final/i)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 3) The compact pane: the tricks value is PROVISIONAL (neutral) on an unscored round — never
//    green/red from a partial count.
// ---------------------------------------------------------------------------
describe("TASK-068 — the compact pane is neutral on an unscored round (REQ-007 AC10)", () => {
  function paneTricks(seat: string): HTMLElement {
    return screen
      .getByLabelText(`${seat} hand`)
      .querySelector<HTMLElement>('[data-pane="tricks"]')!;
  }

  it("keeps the tricks value neutral mid-round even when the running tricks equal the bid", () => {
    render(<PlayPage createSession={() => MID_ROUND_PANE} botMoveDelayMs={100000} />);

    // Player2 bid 2 / took 2 → the pre-fix pane painted it GREEN; Player3 bid 1 / took 0 → RED.
    expect(paneTricks("Player2").style.color).toBe(toRgb(colors.text));
    expect(paneTricks("Player2").style.color).not.toBe(toRgb(colors.trickHit));
    expect(paneTricks("Player3").style.color).toBe(toRgb(colors.text));
    expect(paneTricks("Player3").style.color).not.toBe(toRgb(colors.trickMiss));
  });
});

// ---------------------------------------------------------------------------
// 4) The scoreboard's Result column: PROVISIONAL (neutral) on an unscored round — not "hit"/"miss".
// ---------------------------------------------------------------------------
describe("TASK-068 — the scoreboard Result column is provisional on an unscored round (REQ-014)", () => {
  it("shows a neutral marker mid-round, not a premature hit/miss", () => {
    render(<PlayPage createSession={() => MID_ROUND_2P} botMoveDelayMs={100000} />);

    // P1 bid 1 / took 1 → the pre-fix marker read "hit so far".
    const you = scoreCell("You", /result/i);
    expect(you).not.toMatch(/hit/i);
    expect(you).not.toMatch(/miss/i);
    expect(you).toMatch(/in progress/i);
  });
});
