// @vitest-environment jsdom
// Acceptance tests for TASK-005 / REQ-007 (playable match page) and REQ-103 (accessibility).
// Derived from REQ-007 AC1..AC7, REQ-103, and the TST-030..037 + TST-040 definitions in
// docs/sprints/sprint-03/test-strategy.md.
//
// These are written BEFORE the play page exists (atdd, Step 3.1): they exercise the real
// engine/session through the UI, asserting by role / accessible name, over deterministic
// fixture deals. The bot's move is pinned by the fixture (the engine's decideCard output).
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
  scoreRound,
  type Card,
  type CardValue,
  type MatchSession,
  type PlayerId,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (value: CardValue, suit: Suit): Card => ({ value, suit });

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

/**
 * The result line of REQ-007 AC2. The AC's pattern is `^\d+[HDSC] beats \d+[HDSC]` (the
 * engine's letter form); the UI renders the suit SYMBOL (DES-008 names cards `7♥`), so the
 * pattern below accepts both notations and pins the same card notation.
 */
function resultLine(): HTMLElement {
  return within(statusRegion()).getByText(/^\d+[HDSC♥♦♠♣] beats \d+[HDSC♥♦♠♣]/);
}

/** The bot "thinks" then plays; flush its pending timer (tests pass botMoveDelayMs=0). */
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

const HUMAN_CARD = card(7, "H");
const BOT_CARD = card(3, "H");

/** Round 1, the player leads; the bot cannot beat 7♥ so it answers 3♥ (REQ-007 AC2). */
const ROUND1_HUMAN_LEADS: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [HUMAN_CARD], [Player2]: [BOT_CARD] },
  trick: null,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([HUMAN_CARD, BOT_CARD]),
  roundTricks: [],
};

/** Round 1, the bot leads 3♥; the player answers — the hand is guarded until then (AC3). */
const ROUND1_BOT_LEADS: MatchSession = {
  ...ROUND1_HUMAN_LEADS,
  roundFirstLeader: Player2,
  phase: "botTurn",
};

/**
 * Round 2, the player leads 8♥; the bot holds **two** cards (3♥ and 5♣), so `decideCard`
 * must actually choose (RVW-111). Neither beats 8, so it returns its **lowest** (3♥) — and
 * `5♣`, the non-chosen card, must never appear. The human wins the trick and leads on, so
 * the hand stays interactive and no bot cascade follows.
 */
const ROUND2_HUMAN_LEADS: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 2,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(8, "H"), card(1, "D")], [Player2]: [card(3, "H"), card(5, "C")] },
  trick: null,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(8, "H"), card(1, "D"), card(3, "H"), card(5, "C")]),
  roundTricks: [],
};

/** A resolved trick helper for the hand-built drawn match (REQ-003 AC3). */
function trick(leader: PlayerId, leaderCard: Card, followerCard: Card): Trick {
  return { leader, leaderCard, followerCard, winner: resolveTrick(leader, leaderCard, followerCard) };
}

function finishedRound(number: 1 | 2 | 3, tricks: Trick[]): Round {
  return { number, tricks, winner: scoreRound(tricks) };
}

// The REQ-003 AC3 example, played with real cards: human wins round 1, round 2 drawn 1-1,
// human loses round 3 1-2 -> rounds 1-1, tricks 3-3, result "draw".
const DRAWN_ROUND1 = finishedRound(1, [trick(Player1, card(7, "H"), card(2, "D"))]);
const DRAWN_ROUND2 = finishedRound(2, [
  trick(Player2, card(4, "C"), card(4, "H")),
  trick(Player2, card(1, "H"), card(8, "D")),
]);
const DRAWN_ROUND3 = finishedRound(3, [
  trick(Player1, card(5, "S"), card(6, "H")),
  trick(Player2, card(3, "S"), card(3, "D")),
  trick(Player2, card(2, "H"), card(5, "D")),
]);
const DRAWN_HISTORY = [DRAWN_ROUND1, DRAWN_ROUND2, DRAWN_ROUND3];

const DRAW_MATCH: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: DRAWN_ROUND3.tricks[2]!,
  phase: "matchOver",
  history: DRAWN_HISTORY,
  result: scoreMatch(DRAWN_HISTORY),
  deck: [],
  roundTricks: [],
};

describe("REQ-007 AC1 (TST-030) — initial render: hand, face-down bot hand, whose turn", () => {
  it("TST-030 shows the player's hand, r face-down bot cards, and one role=status turn line", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the player's hand is playable
    expect(screen.getByRole("button", { name: "7♥" })).toBeTruthy();
    // the bot's hand is exactly r = 1 face-down card (REQ-001: round r deals r cards)
    expect(screen.getAllByLabelText("face-down card")).toHaveLength(1);
    // the single role="status" region names whose turn it is (the leader)
    expect(statusRegion().textContent).toMatch(/you lead/i);
  });
});

describe("REQ-007 AC2 (TST-031) — the player leads and the bot answers", () => {
  it("TST-031 the bot must CHOOSE from two cards: it answers with decideCard's card (3♥), not the other (5♣)", async () => {
    render(<PlayPage createSession={() => ROUND2_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the bot holds TWO face-down cards, so this assertion is not tautological (RVW-111)
    expect(screen.getAllByLabelText("face-down card")).toHaveLength(2);

    playCard("8♥");
    await flushBot(); // the bot cannot beat 8, so decideCard returns its lowest card (3♥)

    // the played card and the bot's CHOSEN card appear on the table
    expect(screen.getAllByText("8♥").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3♥").length).toBeGreaterThanOrEqual(1);
    // the bot's OTHER card is neither played nor leaked anywhere in the DOM
    expect(document.body.textContent).not.toContain("5♣");
    expect(document.body.innerHTML).not.toContain("5C");

    // the result line reads `8♥ beats 3♥ — ...`
    expect(resultLine().textContent).toMatch(/^8♥ beats 3♥/);

    // the scoreboard's Tricks cell for the winner increments by exactly 1
    const scoreboard = screen.getByRole("table", { name: /score/i });
    const youRow = within(scoreboard).getByRole("rowheader", { name: "You" }).closest("tr")!;
    const cells = within(youRow).getAllByRole("cell");
    expect(cells[cells.length - 1]!.textContent).toBe("1"); // Tricks column
  });
});

describe("REQ-007 AC3 (TST-032) — the bot leads and the player answers; the hand is guarded", () => {
  it("TST-032 the hand is non-interactive until the bot has led, then becomes interactive", async () => {
    render(<PlayPage createSession={() => ROUND1_BOT_LEADS} botMoveDelayMs={0} />);

    // before the bot has led, the player's cards are non-interactive
    const before = screen.getByRole("button", { name: "7♥" }) as HTMLButtonElement;
    expect(before.disabled).toBe(true);

    await flushBot(); // the bot leads 3♥

    // the player sees the bot's played card and the hand becomes interactive to answer
    expect(screen.getAllByText("3♥").length).toBeGreaterThanOrEqual(1);
    const after = screen.getByRole("button", { name: "7♥" }) as HTMLButtonElement;
    expect(after.disabled).toBe(false);
  });
});

describe("REQ-007 AC4 (TST-033) — match end and New match", () => {
  it("TST-033 shows the drawn result in the status summary, then New match restarts", () => {
    let call = 0;
    const createSession = (): MatchSession => (call++ === 0 ? DRAW_MATCH : ROUND1_HUMAN_LEADS);
    render(<PlayPage createSession={createSession} botMoveDelayMs={0} />);

    // the final result (rounds won, tricks, draw) is shown in the role="status" summary
    expect(statusRegion().textContent).toMatch(/draw/i);
    expect(statusRegion().textContent).toMatch(/1–1|1-1/);
    expect(statusRegion().textContent).toMatch(/3–3|3-3/);

    // New match starts a fresh match (a new deal / newly drawn leader)
    fireEvent.click(screen.getByRole("button", { name: "New match" }));
    expect(statusRegion().textContent).toMatch(/you lead/i);
    expect(screen.getByRole("button", { name: "7♥" })).toBeTruthy();
  });
});

/** Round 2, the bot has led 4♦; the human answers 5♥, wins, and leads the next trick. */
const ROUND2_BOT_LEADS: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 2,
  roundFirstLeader: Player2,
  hands: { [Player1]: [card(5, "H"), card(2, "C")], [Player2]: [card(3, "H")] },
  trick: { leader: Player2, leaderCard: card(4, "D") },
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(5, "H"), card(2, "C"), card(3, "H"), card(4, "D")]),
  roundTricks: [],
};

describe("RVW-115 — focus is moved deliberately after a play (never lost to <body>)", () => {
  it("after a play that disables the hand, focus lands on the status region", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);
    playCard("7♥"); // round 1 completes -> the bot leads round 2, so the hand is disabled

    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(statusRegion());
  });

  it("after a play that leaves the hand interactive, focus moves to the first remaining card", () => {
    render(<PlayPage createSession={() => ROUND2_BOT_LEADS} botMoveDelayMs={0} />);
    playCard("5♥"); // beats 4♦ -> the human leads the next trick

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "2♣" }));
  });
});

describe("REQ-007 AC6 (TST-035) — the bot's hand exposes no card id", () => {
  it("TST-035 no bot card value/suit id appears in the DOM or any accessible name", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    // the bot holds 3♥; neither its symbol label nor its engine id may appear anywhere
    expect(document.body.textContent).not.toContain("3♥");
    expect(document.body.innerHTML).not.toContain("3H");
    // only the count is exposed
    expect(screen.getAllByLabelText("face-down card")).toHaveLength(1);
  });
});

describe("REQ-007 AC7 / REQ-103 (TST-036, TST-037) — keyboard operability", () => {
  it("TST-036 every interactive control is keyboard-reachable", () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    const handCard = screen.getByRole("button", { name: "7♥" });
    handCard.focus();
    expect(document.activeElement).toBe(handCard);

    const newMatch = screen.getByRole("button", { name: "New match" });
    newMatch.focus();
    expect(document.activeElement).toBe(newMatch);
  });

  // RVW-112 — relabelled honestly: jsdom runs no default actions and the suite adds no
  // keyboard-event dependency (DEC-018), so this verifies the CLICK handler / activation
  // wiring, not a real Enter/Space. The genuine key check lives in the TST-039 manual list.
  it("TST-037 (click-handler regression) a focused card's activation runs the handler: select, then play", async () => {
    render(<PlayPage createSession={() => ROUND1_HUMAN_LEADS} botMoveDelayMs={0} />);

    const handCard = screen.getByRole("button", { name: "7♥" });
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
    const handCard = screen.getByRole("button", { name: "7♥" });
    fireEvent.focus(handCard);
    expect(handCard.getAttribute("aria-pressed")).not.toBe("true");

    // the deliberate selection — by attribute (aria-pressed), not colour
    fireEvent.click(handCard);
    expect(handCard.getAttribute("aria-pressed")).toBe("true");

    // the second activation plays the card; the result — by text
    fireEvent.click(handCard);
    await flushBot();
    expect(resultLine().textContent).toMatch(/beats/i);
  });
});

// ---------------------------------------------------------------------------
// RVW-114 — additional observable branches the first pass left unasserted
// ---------------------------------------------------------------------------

/** Round 1, the player leads 3♥ and the bot beats it with 7♥ — the bot takes the trick. */
const ROUND1_BOT_WINS: MatchSession = {
  ...ROUND1_HUMAN_LEADS,
  hands: { [Player1]: [card(3, "H")], [Player2]: [card(7, "H")] },
  deck: deckWithout([card(3, "H"), card(7, "H")]),
};

/** Round 2, the human has led 8♥ and it is the bot's (non-leading) turn. */
const BOT_FOLLOWS: MatchSession = {
  ...ROUND2_BOT_LEADS,
  hands: { [Player1]: [card(1, "D")], [Player2]: [card(3, "H"), card(5, "C")] },
  trick: { leader: Player1, leaderCard: card(8, "H") },
  phase: "botTurn",
};

// A decided match: the human wins rounds 1 and 2, the bot wins round 3 -> "You win" 2-1.
// (The `trick` helper resolves the winner from the cards: the leader's card must beat the
// follower's for the leader to take it, so each bot-led trick leads with the higher card.)
const HUMAN_WINS_ROUNDS = [
  finishedRound(1, [trick(Player1, card(7, "H"), card(2, "D"))]),
  finishedRound(2, [
    trick(Player1, card(8, "H"), card(1, "D")),
    trick(Player1, card(6, "S"), card(3, "C")),
  ]),
  finishedRound(3, [
    trick(Player2, card(6, "H"), card(5, "S")),
    trick(Player2, card(3, "S"), card(3, "D")),
    trick(Player2, card(5, "D"), card(2, "H")),
  ]),
];
const HUMAN_WINS_MATCH: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: HUMAN_WINS_ROUNDS[2]!.tricks[2]!,
  phase: "matchOver",
  history: HUMAN_WINS_ROUNDS,
  result: scoreMatch(HUMAN_WINS_ROUNDS),
  deck: [],
  roundTricks: [],
};

// The mirror image: the bot wins rounds 1 and 2, the human wins round 3 -> "The bot wins".
const BOT_WINS_ROUNDS = [
  finishedRound(1, [trick(Player2, card(7, "H"), card(2, "D"))]),
  finishedRound(2, [
    trick(Player2, card(8, "H"), card(1, "D")),
    trick(Player2, card(6, "S"), card(3, "C")),
  ]),
  finishedRound(3, [
    trick(Player1, card(6, "H"), card(5, "S")),
    trick(Player1, card(3, "S"), card(3, "D")),
    trick(Player1, card(5, "D"), card(2, "H")),
  ]),
];
const BOT_WINS_MATCH: MatchSession = {
  human: Player1,
  bot: Player2,
  round: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [], [Player2]: [] },
  trick: BOT_WINS_ROUNDS[2]!.tricks[2]!,
  phase: "matchOver",
  history: BOT_WINS_ROUNDS,
  result: scoreMatch(BOT_WINS_ROUNDS),
  deck: [],
  roundTricks: [],
};

describe("RVW-114 — additional observable branches", () => {
  it("shows a bot-won trick (\"the bot takes the trick\") and increments the bot's Tricks", async () => {
    render(<PlayPage createSession={() => ROUND1_BOT_WINS} botMoveDelayMs={0} />);
    playCard("3♥");
    await flushBot(); // the bot beats 3♥ with 7♥

    expect(resultLine().textContent).toMatch(/the bot takes the trick/);

    const scoreboard = screen.getByRole("table", { name: /score/i });
    const botRow = within(scoreboard).getByRole("rowheader", { name: "Bot" }).closest("tr")!;
    const cells = within(botRow).getAllByRole("cell");
    expect(cells[cells.length - 1]!.textContent).toBe("1"); // Tricks column
  });

  it('shows a decided match the human won ("You win")', () => {
    render(<PlayPage createSession={() => HUMAN_WINS_MATCH} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/you win/i);
    expect(statusRegion().textContent).toMatch(/rounds 2–1|rounds 2-1/);
  });

  it('shows a decided match the bot won ("The bot wins")', () => {
    render(<PlayPage createSession={() => BOT_WINS_MATCH} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/the bot wins/i);
    expect(statusRegion().textContent).toMatch(/rounds 1–2|rounds 1-2/);
  });

  it('names the non-lead turn texts ("Your turn" when following, "The bot\'s turn" when it follows)', () => {
    // the human is answering the bot's open trick -> not leading
    expect(turnText(ROUND2_BOT_LEADS)).toBe("Your turn");
    // the bot is answering the human's open trick -> not leading
    expect(turnText(BOT_FOLLOWS)).toBe("The bot's turn");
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
  it("RVW-129 shows the round in the status region (\"Round x of 3\")", () => {
    render(<PlayPage createSession={() => ROUND2_HUMAN_LEADS} botMoveDelayMs={0} />);
    expect(statusRegion().textContent).toMatch(/Round 2 of 3/);
  });

  it("RVW-133 the bot waits the move delay before answering (the delay is applied, not just named)", () => {
    vi.useFakeTimers();
    try {
      render(<PlayPage createSession={() => ROUND1_BOT_LEADS} />); // the default delay
      // before the delay elapses, the bot has not led — only its face-down card is on screen
      expect(screen.queryAllByText("3♥")).toHaveLength(0);

      act(() => {
        vi.advanceTimersByTime(DEFAULT_BOT_MOVE_DELAY_MS);
      });

      // once the delay elapses, the bot leads 3♥
      expect(screen.getAllByText("3♥").length).toBeGreaterThanOrEqual(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
