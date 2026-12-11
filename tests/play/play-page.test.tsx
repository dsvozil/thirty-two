// @vitest-environment jsdom
// Acceptance tests for TASK-005 / REQ-007 (playable match page) and REQ-103 (accessibility),
// updated for the N-seat session in TASK-025 / DEC-028.
// Derived from REQ-007 AC1..AC7, REQ-012, REQ-103, and the TST-030..037 + TST-040 definitions.
//
// These are written BEFORE the play page exists (atdd, Step 3.1): they exercise the real
// engine/session through the UI, asserting by role / accessible name, over deterministic
// fixture deals. The bots' moves are pinned by the fixture (the engine's decideCard output).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../src/App";
import PlayPage, { DEFAULT_BOT_MOVE_DELAY_MS, turnText } from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  resolveTrick,
  scoreMatch,
  type Card,
  type Rank,
  type MatchSession,
  type PlayerId,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** The 32 cards minus the given cards — a valid remaining deck for later rounds. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/**
 * The single role="status" region (DES-008 / RVW-100): there must be exactly one, and it
 * carries whose turn it is, the trick result and (at match end) the summary.
 */
function statusRegion(): HTMLElement {
  const regions = screen.getAllByRole("status");
  expect(regions).toHaveLength(1);
  return regions[0]!;
}

/** The result line of REQ-007 AC3, e.g. `You take the trick with A♥` / `Player2 takes the trick with K♥`.
 *
 * NOTE (TASK-067): the winning card's suit glyph is now its own coloured element, so the line is
 * located through its `textContent` — `getByText` only sees an element's DIRECT text, and the
 * glyph now crosses an element boundary. The visible text is unchanged. */
function resultLine(): HTMLElement {
  const text = /takes? the trick with [0-9JQKA]+[HDSC♥♦♠♣]/;
  const match = Array.from(statusRegion().querySelectorAll("p")).find((p) =>
    text.test(p.textContent ?? ""),
  );
  expect(match, "the status region must show the trick result line").toBeTruthy();
  return match as HTMLElement;
}

/** A bot "thinks" then plays; flush its pending timer (tests pass botMoveDelayMs=0). */
async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

/**
 * Play a card through the deliberate two-step interaction (RVW-116): the first
 * activation selects it (`aria-pressed`), the second plays it.
 */
function playCard(name: string): void {
  const button = screen.getByRole("button", { name });
  fireEvent.click(button); // select
  fireEvent.click(button); // play
}

afterEach(cleanup);

// ---------------------------------------------------------------------------
// Fixture deals (inline, per the Test Data section of the sprint strategy)
// ---------------------------------------------------------------------------

const HUMAN_CARD = card(13, "H"); // K♥
const BOT_CARD = card(9, "H"); // 9♥

/** Round 1, the player leads; the bot cannot beat K♥ so it answers 9♥ (REQ-007 AC3). */
const ROUND1_HUMAN_LEADS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [HUMAN_CARD], [Player2]: [BOT_CARD] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([HUMAN_CARD, BOT_CARD]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

/** Round 1, the bot leads 9♥; the player answers — the hand is guarded until then (AC4). */
const ROUND1_BOT_LEADS: MatchSession = {
  ...ROUND1_HUMAN_LEADS,
  roundFirstLeader: Player2,
  actor: Player2,
  phase: "othersTurn",
};

/**
 * Round 2, the player leads A♥; the bot holds **two** cards (9♥ and J♣), so `decideCard`
 * must actually choose (RVW-111). Neither beats A, so it returns its **lowest** (9♥) — and
 * `J♣`, the non-chosen card, must never appear.
 */
const ROUND2_HUMAN_LEADS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(14, "H"), card(7, "D")], [Player2]: [card(9, "H"), card(11, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(14, "H"), card(7, "D"), card(9, "H"), card(11, "C")]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

/** Round 2, the bot has led 10♦; the human answers J♥, wins, and leads the next trick. */
const ROUND2_BOT_LEADS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  roundFirstLeader: Player2,
  hands: { [Player1]: [card(11, "H"), card(8, "C")], [Player2]: [card(9, "H")] },
  trick: { leader: Player2, plays: [{ player: Player2, card: card(10, "D") }] },
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(11, "H"), card(8, "C"), card(9, "H"), card(10, "D")]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

/** A resolved two-player trick helper: the leader first, then the other seat. */
function trick(leader: PlayerId, leaderCard: Card, followerCard: Card): Trick {
  const follower = leader === Player1 ? Player2 : Player1;
  const plays = [
    { player: leader, card: leaderCard },
    { player: follower, card: followerCard },
  ];
  return { leader, plays, winner: resolveTrick(plays) };
}

function finishedRound(
  number: 1 | 2 | 3,
  tricks: Trick[],
  scores: Record<PlayerId, number> = {},
): Round {
  return { number, tricks, bids: [], scores };
}

// The points model (REQ-011) replaces the round-winner display. The fixtures carry explicit
// per-round points so the match-over summary is meaningful.
const drawnScores: Record<PlayerId, number> = { [Player1]: 10, [Player2]: 10 };
const humanScores: Record<PlayerId, number> = { [Player1]: 11, [Player2]: 0 };
const botScores: Record<PlayerId, number> = { [Player1]: 0, [Player2]: 11 };

// Human wins round 1, round 2 drawn 1-1, human loses round 3 1-2 -> tricks 3-3, points level.
const DRAWN_ROUND1 = finishedRound(1, [trick(Player1, card(13, "H"), card(8, "D"))], drawnScores); // K♥ vs 8♦ -> P1
const DRAWN_ROUND2 = finishedRound(
  2,
  [
    trick(Player2, card(10, "C"), card(10, "H")), // 10♣ vs 10♥ -> P2 (suit)
    trick(Player2, card(7, "H"), card(14, "D")), // 7♥ vs A♦ -> P1 (rank)
  ],
  drawnScores,
);
const DRAWN_ROUND3 = finishedRound(
  3,
  [
    trick(Player1, card(11, "S"), card(12, "H")), // J♠ vs Q♥ -> P2
    trick(Player2, card(9, "S"), card(9, "D")), // 9♠ vs 9♦ -> P2 (suit)
    trick(Player2, card(8, "H"), card(11, "D")), // 8♥ vs J♦ -> P1
  ],
  drawnScores,
);
const DRAWN_HISTORY = [DRAWN_ROUND1, DRAWN_ROUND2, DRAWN_ROUND3];

const DRAW_MATCH: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: DRAWN_ROUND3.tricks[2]!,
  actor: null,
  phase: "matchOver",
  history: DRAWN_HISTORY,
  result: scoreMatch(DRAWN_HISTORY),
  deck: [],
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

describe("REQ-007 AC1 (TST-030) — initial render: hand, compact bot pane, whose turn", () => {
  it("TST-030 shows the player's hand, r-card bot pane, and one role=status turn line", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the player's hand is playable
    expect(screen.getByRole("button", { name: "K♥" })).toBeTruthy();
    // TASK-055 (REQ-007 AC10): the hidden bot hand is a compact pane showing its count (r = 1),
    // never a face-down card row
    const botPane = screen.getByLabelText("Player2 hand");
    expect(within(botPane).getByText(/1 card\b/)).toBeTruthy();
    expect(screen.queryAllByLabelText("face-down card")).toHaveLength(0);
    // the single role="status" region names whose turn it is (the leader)
    expect(statusRegion().textContent).toMatch(/you lead/i);
    // the bot's seat is labelled, and no card id is exposed
    expect(screen.getByLabelText("Player2 hand")).toBeTruthy();
  });
});

describe("REQ-007 AC3 (TST-031) — the player leads and the bot answers", () => {
  it("TST-031 the bot must CHOOSE from two cards: it answers with decideCard's card (9♥), not the other (J♣)", async () => {
    render(<PlayPage createSession={() => ROUND2_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the bot holds TWO cards, so this assertion is not tautological (RVW-111); TASK-055
    // renders them as a compact pane (no face-down row)
    expect(within(screen.getByLabelText("Player2 hand")).getByText(/2 cards\b/)).toBeTruthy();

    playCard("A♥");
    await flushBot(); // the bot cannot beat A, so decideCard returns its lowest card (9♥)

    // the played card and the bot's CHOSEN card appear on the table
    expect(screen.getAllByText("A♥").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("9♥").length).toBeGreaterThanOrEqual(1);
    // the bot's OTHER card is neither played nor leaked anywhere in the DOM
    expect(document.body.textContent).not.toContain("J♣");
    expect(document.body.innerHTML).not.toContain("JC");

    // the result line reads `You take the trick with A♥`
    expect(resultLine().textContent).toMatch(/^You take the trick with A♥/);

    // the scoreboard's Tricks cell for the winner increments by exactly 1 — the tally is
    // shown on demand behind the labelled "Tricks" disclosure (REQ-013 AC3)
    const scoreboard = screen.getByRole("table", { name: /score/i });
    fireEvent.click(screen.getByRole("button", { name: "Tricks" }));
    const youRow = within(scoreboard).getByRole("rowheader", { name: "You" }).closest("tr")!;
    const cells = within(youRow).getAllByRole("cell");
    expect(cells[cells.length - 1]!.textContent).toBe("1"); // Tricks column
  });
});

describe("REQ-007 AC4 (TST-032) — the bot leads and the player answers; the hand is guarded", () => {
  it("TST-032 the hand is non-interactive until the bot has led, then becomes interactive", async () => {
    render(<PlayPage createSession={() => ROUND1_BOT_LEADS} botMoveDelayMs={0} />);

    // before the bot has led, the player's cards are non-interactive
    const before = screen.getByRole("button", { name: "K♥" }) as HTMLButtonElement;
    expect(before.disabled).toBe(true);

    await flushBot(); // the bot leads 9♥

    // the player sees the bot's played card and the hand becomes interactive to answer
    expect(screen.getAllByText("9♥").length).toBeGreaterThanOrEqual(1);
    const after = screen.getByRole("button", { name: "K♥" }) as HTMLButtonElement;
    expect(after.disabled).toBe(false);
  });
});

describe("REQ-007 AC5 (TST-033) — match end and New match", () => {
  it("TST-033 shows the drawn result in the status summary, then New match restarts", () => {
    let call = 0;
    const createSession = (): MatchSession => (call++ === 0 ? DRAW_MATCH : ROUND1_HUMAN_LEADS);
    render(<PlayPage createSession={createSession} botMoveDelayMs={0} />);

    // the final result (the points summary, REQ-011) is shown in the role="status" summary
    expect(statusRegion().textContent).toMatch(/draw/i);
    expect(statusRegion().textContent).toMatch(/You 30/);
    expect(statusRegion().textContent).toMatch(/Player2 30/);

    // RVW-162: the header's New match asks first — the live match is not discarded silently
    fireEvent.click(screen.getByRole("button", { name: "New match" }));
    expect(call).toBe(1); // no fresh session created yet
    expect(screen.getByRole("alertdialog", { name: "Confirm new match" })).toBeTruthy();

    // once confirmed, a fresh match starts (a new deal / newly drawn leader)
    fireEvent.click(screen.getByRole("button", { name: "Start new match" }));
    expect(call).toBe(2);
    expect(statusRegion().textContent).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "K♥" })).toBeTruthy();
  });
});

describe("RVW-115 — focus is moved deliberately after a play (never lost to <body>)", () => {
  it("after a play that disables the hand, focus lands on the status region", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);
    playCard("K♥"); // round 1 completes -> the next round's leader is a bot, so the hand is disabled

    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(statusRegion());
  });

  it("after a play that leaves the hand interactive, focus moves to the first remaining card", () => {
    render(<PlayPage createSession={() => ROUND2_BOT_LEADS} botMoveDelayMs={0} />);
    playCard("J♥"); // beats 10♦ -> the human leads the next trick

    // TASK-053: a trick resolved mid-round, so the trick-result overlay is up with focus inside
    // it. Dismiss it (Esc) and focus is restored to the opener — the first remaining card.
    fireEvent.keyDown(screen.getByRole("dialog", { name: /trick won by/i }), { key: "Escape" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "8♣" }));
  });
});

describe("REQ-007 AC7 (TST-035) — the bot's hand exposes no card id", () => {
  it("TST-035 no bot card rank/suit id appears in the DOM or any accessible name", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the bot holds 9♥; neither its symbol label nor its engine id may appear anywhere
    expect(document.body.textContent).not.toContain("9♥");
    expect(document.body.innerHTML).not.toContain("9H");
    // only the count is exposed (TASK-055: the compact pane shows the card count, no card id)
    expect(within(screen.getByLabelText("Player2 hand")).getByText(/1 card\b/)).toBeTruthy();
  });
});

describe("REQ-007 AC8 / REQ-103 (TST-036, TST-037) — keyboard operability", () => {
  it("TST-036 every interactive control is keyboard-reachable", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    const handCard = screen.getByRole("button", { name: "K♥" });
    handCard.focus();
    expect(document.activeElement).toBe(handCard);

    const newMatch = screen.getByRole("button", { name: "New match" });
    newMatch.focus();
    expect(document.activeElement).toBe(newMatch);
  });

  it("TST-037 (click-handler regression) a focused card's activation runs the handler: select, then play", async () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    const handCard = screen.getByRole("button", { name: "K♥" });
    handCard.focus();
    fireEvent.click(handCard); // select (see the two-step interaction, RVW-116)
    fireEvent.click(handCard); // play
    await flushBot();

    expect(resultLine()).toBeTruthy();
  });
});

describe("REQ-103 (TST-040) — no game state is conveyed by colour alone", () => {
  it("TST-040 turn, result and the selected card are expressed by text/label/attribute", async () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    // whose turn — by text
    expect(statusRegion().textContent).toMatch(/you lead/i);

    // focus alone does NOT select — aria-pressed must mean a deliberate choice (RVW-116)
    const handCard = screen.getByRole("button", { name: "K♥" });
    fireEvent.focus(handCard);
    expect(handCard.getAttribute("aria-pressed")).not.toBe("true");

    // the deliberate selection — by attribute (aria-pressed), not colour
    fireEvent.click(handCard);
    expect(handCard.getAttribute("aria-pressed")).toBe("true");

    // the second activation plays the card; the result — by text
    fireEvent.click(handCard);
    await flushBot();
    expect(resultLine().textContent).toMatch(/takes? the trick/i);
  });
});

// ---------------------------------------------------------------------------
// RVW-114 — additional observable branches the first pass left unasserted
// ---------------------------------------------------------------------------

/** Round 2 (two tricks), the player leads 9♥ and the bot beats it with K♥ — a bot-won trick
 *  mid-round. TASK-048: the Tricks column counts the CURRENT ROUND's tricks, so the round must
 *  not end on this trick (a round-1 win would roll over and reset the column). */
const ROUND2_BOT_WINS: MatchSession = {
  ...ROUND2_HUMAN_LEADS,
  hands: { [Player1]: [card(9, "H"), card(7, "D")], [Player2]: [card(13, "H"), card(8, "C")] },
  deck: deckWithout([card(9, "H"), card(7, "D"), card(13, "H"), card(8, "C")]),
};

/** Round 2, the human has led A♥ and it is the bot's (non-leading) turn. */
const BOT_FOLLOWS: MatchSession = {
  ...ROUND2_BOT_LEADS,
  hands: { [Player1]: [card(7, "D")], [Player2]: [card(9, "H"), card(11, "C")] },
  trick: { leader: Player1, plays: [{ player: Player1, card: card(14, "H") }] },
  actor: Player2,
  phase: "othersTurn",
};

// A decided match the human won on points: 11 each round -> P1 33, P2 0.
const HUMAN_WINS_ROUNDS = [
  finishedRound(1, [trick(Player1, card(13, "H"), card(8, "D"))], humanScores), // P1
  finishedRound(
    2,
    [
      trick(Player1, card(14, "H"), card(7, "D")), // P1
      trick(Player2, card(12, "H"), card(11, "S")), // P2
    ],
    humanScores,
  ),
  finishedRound(
    3,
    [
      trick(Player1, card(14, "S"), card(9, "C")), // P1
      trick(Player1, card(13, "S"), card(8, "C")), // P1
      trick(Player1, card(12, "S"), card(7, "C")), // P1
    ],
    humanScores,
  ),
];
const HUMAN_WINS_MATCH: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: HUMAN_WINS_ROUNDS[2]!.tricks[2]!,
  actor: null,
  phase: "matchOver",
  history: HUMAN_WINS_ROUNDS,
  result: scoreMatch(HUMAN_WINS_ROUNDS),
  deck: [],
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

// The mirror image: the bot wins on points (P2 33, P1 0).
const BOT_WINS_ROUNDS = [
  finishedRound(1, [trick(Player2, card(13, "H"), card(8, "D"))], botScores), // P2
  finishedRound(
    2,
    [
      trick(Player2, card(14, "H"), card(7, "D")), // P2
      trick(Player1, card(12, "H"), card(11, "S")), // P1
    ],
    botScores,
  ),
  finishedRound(
    3,
    [
      trick(Player2, card(14, "S"), card(9, "C")), // P2
      trick(Player2, card(13, "S"), card(8, "C")), // P2
      trick(Player2, card(12, "S"), card(7, "C")), // P2
    ],
    botScores,
  ),
];
const BOT_WINS_MATCH: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: BOT_WINS_ROUNDS[2]!.tricks[2]!,
  actor: null,
  phase: "matchOver",
  history: BOT_WINS_ROUNDS,
  result: scoreMatch(BOT_WINS_ROUNDS),
  deck: [],
  roundTricks: [],
  bids: [],
  roundScores: {},
  rounds: 3,
  difficulty: "expected",
};

describe("RVW-114 — additional observable branches", () => {
  it('shows a bot-won trick ("Player2 takes the trick") and increments the bot\'s Tricks', async () => {
    render(<PlayPage createSession={() => ROUND2_BOT_WINS} botMoveDelayMs={0} />);
    playCard("9♥");
    await flushBot(); // the bot beats 9♥ with K♥

    expect(resultLine().textContent).toMatch(/Player2 takes the trick/);

    const scoreboard = screen.getByRole("table", { name: /score/i });
    fireEvent.click(screen.getByRole("button", { name: "Tricks" }));
    const botRow = within(scoreboard).getByRole("rowheader", { name: "Player2" }).closest("tr")!;
    const cells = within(botRow).getAllByRole("cell");
    expect(cells[cells.length - 1]!.textContent).toBe("1"); // Tricks column
  });

  it('shows a decided match the human won ("You win")', () => {
    render(<PlayPage createSession={() => HUMAN_WINS_MATCH} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/you win/i);
    expect(statusRegion().textContent).toMatch(/You 33/);
  });

  it('shows a decided match the bot won ("Player2 wins")', () => {
    render(<PlayPage createSession={() => BOT_WINS_MATCH} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/Player2 wins/i);
    expect(statusRegion().textContent).toMatch(/You 0/);
  });

  it('names the non-lead turn texts ("Your turn" when following, "Player2\'s turn" when it follows)', () => {
    // the human is answering the bot's open trick -> not leading
    expect(turnText(ROUND2_BOT_LEADS)).toBe("Your turn");
    // the bot is answering the human's open trick -> not leading
    expect(turnText(BOT_FOLLOWS)).toBe("Player2's turn");
  });

  // REQ-008 (sprint 4) re-anchored app entry: <App/> now OPENS on the menu, so the play page
  // (heading + New match) appears after activating Start match — not on the first render.
  it("<App/> renders the play page after Start match (smoke)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    expect(screen.getByRole("heading", { name: "Thirty-Two" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "New match" })).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// RVW-129 / RVW-133 — the round indicator and the bot's move delay
// ---------------------------------------------------------------------------
describe("RVW-129/133 — the round indicator and the bot move delay", () => {
  it('RVW-129 shows the round in the status region ("Round x of 3")', () => {
    render(<PlayPage createSession={() => ROUND2_HUMAN_LEADS} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/Round 2 of 3/);
  });

  it("RVW-133 the bot waits the move delay before answering (the delay is applied, not just named)", () => {
    vi.useFakeTimers();
    try {
      render(<PlayPage createSession={() => ROUND1_BOT_LEADS} />); // the default delay
      // before the delay elapses, the bot has not led — only its compact pane is on screen
      expect(screen.queryAllByText("9♥")).toHaveLength(0);

      act(() => {
        vi.advanceTimersByTime(DEFAULT_BOT_MOVE_DELAY_MS);
      });

      // once the delay elapses, the bot leads 9♥
      expect(screen.getAllByText("9♥").length).toBeGreaterThanOrEqual(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ---------------------------------------------------------------------------
// RVW-847 — round 1 (the blind round) must stay playable. The human sees the seat to their
// left's hand while BIDDING, but must play a card from their OWN hand once the round is under
// way (`playerPlay` validates against `session.hands[human]`). If the view rendered only the
// neighbour's hand, the round would be unplayable.
// ---------------------------------------------------------------------------
/** Round 1, 2 players, bidding: the bot (Player2) bids first, then the human bids last and leads.
 *  The human's own card (9♥) differs from the neighbour's (K♥) so the blind swap is observable;
 *  `rounds: 1` ends the match on this round's completion. */
const BLIND_ROUND1: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  rounds: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(9, "H")], [Player2]: [card(13, "H")] },
  trick: null,
  actor: Player2, // the bot bids first (bidding order [Player2, Player1])
  phase: "bidding",
  history: [],
  result: null,
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

describe("RVW-847 — round 1 (blind) is playable from the human's OWN hand", () => {
  it("shows the neighbour's hand while bidding, then the human's own playable hand", async () => {
    render(<PlayPage createSession={() => BLIND_ROUND1} botMoveDelayMs={0} />);

    // while bidding, the opponents' hands are revealed (Player2's K♥ shown face-up) and the
    // human's OWN card (9♥) is hidden — the round-1 blind reveal (TASK-050)
    await flushBot(); // the bot bids first
    const player2Hand = screen.getByLabelText("Player2 hand");
    expect(within(player2Hand).getByRole("img", { name: "K♥" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "9♥" })).toBeNull();
    // the human bids last (the only legal value is 0)
    fireEvent.click(screen.getByRole("button", { name: "Bid 0" }));

    // once the round is under way, the human's own hand is rendered AND playable
    const ownHand = screen.getByLabelText("Your hand");
    const ownCard = within(ownHand).getByRole("button", { name: "9♥" }) as HTMLButtonElement;
    expect(ownCard.disabled).toBe(false);

    // play the whole round through the UI: the human leads 9♥, the bot answers K♥ and takes it
    fireEvent.click(ownCard); // select
    fireEvent.click(ownCard); // play
    await flushBot();

    expect(statusRegion().textContent).toMatch(/Player2 takes the trick/);
    // rounds: 1 → the match is over, scored by points (P1 hit 0 bids for 10, P2 missed for 1)
    expect(statusRegion().textContent).toMatch(/You win/);
  });
});
