// @vitest-environment jsdom
// TST-106 / TST-130 — the online view renders the SAME components as the local single-human game
// (REQ-016 AC6 / DES-027). TST-106 (sprint 8) proved parity for the bidding step, the points
// panel, the history panel and the trick-result overlay. TASK-074 (sprint 9) EXTENDS it to the
// sprint-9 UI changes AND closes a REAL parity gap: the online hand used to be rendered INLINE
// (a hand-rolled button row in `OnlineMatch.tsx`), so the human's own seat-pane (TASK-075), the
// sorted-by-value layout and the advisory splitter (TASK-062) never appeared online. It now
// routes through the SHARED `PlayerHand`, so the online hand is identical to the local one.
//
// Parity is asserted PER COMPONENT by role / accessible name — the SAME names the local play-page
// tests assert:
//   * BiddingStep        -> a region named "Bidding" (offering the legal "Bid n" controls)
//   * PlayerHand         -> a region named "Your hand" (with the human's `.hand-status` pane +
//                           the same sorted hand + "beats the trick" splitter) — TASK-074/075/062
//   * Scoreboard         -> a table named "Scoreboard" (the LEAN leaderboard, TASK-073)
//   * TrickHistory       -> a region named "History" (seat-coloured names, TASK-072)
//   * TrickResultOverlay -> a dialog named "Trick won by …" (with the Bid + Status columns, TASK-069)
//   * StatusRegion       -> a single role="status" live region (lean — turn/bid/result sr-only)
//
// The online view is a thin client over the server's projection: an injected fake transport
// drives it, so no network is touched (mirrors tests/online/online-view.test.tsx).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import OnlinePage from "../../src/online/OnlinePage";
import PlayPage from "../../src/play/PlayPage";
import type { OnlineClient } from "../../src/online/client";
import type { Projection } from "../../src/online/protocol";
import { colors } from "../../src/theme";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

afterEach(cleanup);

/** A fake transport: `push` stands in for an SSE `state` frame arriving from the server. */
function fakeClient(): {
  client: OnlineClient;
  push: (projection: Projection) => void;
} {
  let sink: ((projection: Projection) => void) | null = null;
  let pending: Projection | null = null;
  const client: OnlineClient = {
    async createRoom() {
      return { code: "TESTROOM", token: "tok", hostToken: "host", seat: "Player1", seatId: "seat-1", playerCount: 2 };
    },
    async joinRoom() {
      return { token: "tok", requestId: "request-1", status: "pending" };
    },
    async listRooms() { return []; },
    async requestRejoin() { return { token: "tok", requestId: "request-1", status: "pending" }; },
    async getJoinRequest() { return { status: "pending" as const, code: "TESTROOM" }; },
    async getHostRoom() {
      return {
        code: "TESTROOM", status: "waiting" as const, playerCount: 2, seats: [], requests: [],
        canStart: false, orderSelected: false, orderLocked: false,
      };
    },
    async approveRequest() {},
    async dismissRequest() {},
    async dismissSeat() {},
    async setSeatOrder() {},
    async startRoom() {},
    async closeRoom() {},
    async heartbeat() {},
    async play() {},
    async bid() {},
    openEvents(_code, _token, handlers) {
      sink = handlers.onState;
      if (pending !== null) {
        const frame = pending;
        pending = null;
        sink(frame);
      }
      return () => {
        sink = null;
      };
    },
  };
  return {
    client,
    push: (projection) => {
      if (sink !== null) sink(projection);
      else pending = projection;
    },
  };
}

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** A 2-seat online projection mid-bidding round 1 (the viewer, Player1, must bid). */
const BASE: Projection = {
  type: "state",
  code: "TESTROOM",
  seat: "Player1",
  status: "active",
  playerCount: 2,
  seats: [
    { seat: "Player1", seatId: "seat-1", occupied: true, you: true, isBot: false, connection: "connected" },
    { seat: "Player2", seatId: "seat-2", occupied: true, you: false, isBot: false, connection: "disconnected" },
  ],
  session: {
    players: ["Player1", "Player2"],
    round: 1,
    rounds: 16,
    roundFirstLeader: "Player1",
    phase: "bidding",
    actor: "Player1",
    hand: [{ suit: "H", rank: 13 }],
    handCounts: { Player1: 1, Player2: 1 },
    bids: [],
    trick: null,
    history: [],
    roundTricks: [],
    roundScores: { Player1: 0, Player2: 0 },
    result: null,
    difficulty: "expected",
    legalBids: [0, 1],
    roundSize: 1,
    isLastBidder: false,
    bidEqualiser: null,
    roundResults: {
      Player1: { bid: null, tricks: 0, outcome: null, scored: false },
      Player2: { bid: null, tricks: 0, outcome: null, scored: false },
    },
    tricksWon: { Player1: 0, Player2: 0 },
    lastResolvedTrick: null,
    yourTurn: true,
  },
};

/** Round 2, the viewer (Player1) leading — a NON-blind round, so the hand is shown. */
const PLAYING: Projection = {
  ...BASE,
  session: {
    ...BASE.session!,
    round: 2,
    rounds: 3,
    roundSize: 2,
    phase: "playerTurn",
    actor: "Player1",
    yourTurn: true,
    legalBids: [],
    // an UNSORTED hand (7♦, K♥) — the shared PlayerHand sorts it by value (K♥ first)
    hand: [{ suit: "D", rank: 7 }, { suit: "H", rank: 13 }],
    handCounts: { Player1: 2, Player2: 2 },
    bids: [{ player: "Player1", amount: 1 }, { player: "Player2", amount: 0 }],
    roundResults: {
      Player1: { bid: 1, tricks: 1, outcome: null, scored: false },
      Player2: { bid: 0, tricks: 0, outcome: null, scored: false },
    },
    tricksWon: { Player1: 1, Player2: 0 },
  },
};

/** Round 2, the viewer (Player1) ANSWERING the bot's J♥ with a beating card in hand. */
const ANSWERING: Projection = {
  ...PLAYING,
  session: {
    ...PLAYING.session!,
    trick: { leader: "Player2", plays: [{ player: "Player2", card: { suit: "H", rank: 11 } }] },
  },
};

/** The same room once a trick has just resolved (Player1 took it with the K♥). */
const RESOLVED_TRICK: Trick = {
  leader: "Player2",
  plays: [
    { player: "Player2", card: { suit: "H", rank: 9 } },
    { player: "Player1", card: { suit: "H", rank: 13 } },
  ],
  winner: "Player1",
};

const OVERLAY: Projection = {
  ...BASE,
  session: {
    ...BASE.session!,
    phase: "playerTurn",
    legalBids: [],
    trick: RESOLVED_TRICK,
    roundTricks: [RESOLVED_TRICK],
    // TASK-068: the round is mid-play (`history` empty), so the projection is UNSCORED — the
    // server's `roundResults` returns a null outcome / `scored: false` until the round completes.
    roundResults: {
      Player1: { bid: 1, tricks: 1, outcome: null, scored: false },
      Player2: { bid: 0, tricks: 0, outcome: null, scored: false },
    },
    tricksWon: { Player1: 1, Player2: 0 },
    lastResolvedTrick: RESOLVED_TRICK,
  },
};

/** Create a room and wait until the stream is open (the waiting banner is shown). */
async function openRoom(fake: ReturnType<typeof fakeClient>): Promise<HTMLElement> {
  const { container } = render(<OnlinePage client={fake.client} />);
  fireEvent.click(screen.getByRole("button", { name: "Create room" }));
  await screen.findByText(/TESTROOM/, undefined, { timeout: 5000 });
  return container;
}

describe("TST-106 the online view reuses the local game's components (REQ-016 AC6 / DES-027)", () => {
  it("TST-106 mounts the bidding step, the hand, the points panel and the history panel (no minimal view)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));

    // The shared BiddingStep (same accessible name as the local page's step).
    const bidding = await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    expect(within(bidding).getByRole("button", { name: "Bid 0" })).toBeTruthy();
    expect(within(bidding).getByRole("button", { name: "Bid 1" })).toBeTruthy();

    // The shared hand (TASK-074: the online hand is now the SHARED `PlayerHand`, not inline).
    expect(screen.getByRole("region", { name: "Your hand" })).toBeTruthy();

    // The shared points panel and history panel (the same roles/names as the local game).
    expect(screen.getByRole("table", { name: "Scoreboard" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "History" })).toBeTruthy();
  });

  it("uses the projected last-bidder legal bids and explains the excluded equalising bid", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(LAST_BIDDER));

    const bidding = await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    expect(within(bidding).getByRole("button", { name: "Bid 0" })).toBeTruthy();
    expect(within(bidding).queryByRole("button", { name: "Bid 1" })).toBeNull();
    expect(within(bidding).getByText(/You bid last.*equal 1.*1 is removed/i)).toBeTruthy();
  });

  it("TST-106 mounts the shared trick-result overlay when a trick resolves", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });

    act(() => fake.push(OVERLAY));

    // The shared TrickResultOverlay (role dialog, named by its "Trick won by …" heading).
    const overlay = await screen.findByRole("dialog", { name: /Trick won by/i }, { timeout: 5000 });
    expect(overlay).toBeTruthy();
    // …and the points / history panels stay mounted — the online view is NOT reduced.
    expect(screen.getByRole("table", { name: "Scoreboard" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "History" })).toBeTruthy();
  });

  it("RVW-927 a reconnecting client does NOT pop the overlay for an already-resolved trick", async () => {
    const fake = fakeClient();
    await openRoom(fake);

    // The FIRST projection the client mounts already carries a resolved trick — exactly the
    // state a reconnect/refresh yields. The overlay must NOT open for that pre-existing trick.
    act(() => fake.push(OVERLAY));
    await screen.findByRole("table", { name: "Scoreboard" }, { timeout: 5000 });
    expect(screen.queryByRole("dialog", { name: /Trick won by/i })).toBeNull();
  });
});

// TST-130 — the sprint-9 UI changes are at parity too (the parity gap fix + the shared panels).
describe("TST-130 online parity includes the sprint-9 UI (REQ-016 AC6 / TASK-074)", () => {
  it("TST-130 the online hand is the SHARED PlayerHand with the human's own seat pane (TASK-075)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));

    const hand = await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });
    // the human's own bid/tricks pane — the online hand gained it in TASK-074
    const pane = hand.querySelector<HTMLElement>(".hand-status .seat-pane");
    expect(pane, "the online hand must carry the shared seat pane").not.toBeNull();
    expect(pane!.querySelector('[data-pane="bid"]')?.textContent).toContain("bid 1");
    expect(pane!.querySelector('[data-pane="tricks"]')?.textContent).toContain("1 trick");
  });

  it("TST-130 the online hand is SORTED and carries the 'beats the trick' splitter (TASK-062)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(ANSWERING));

    const hand = await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });
    // the shared PlayerHand renders a keyboard-reachable separator for the beating cards
    const separator = hand.querySelector<HTMLElement>('[role="separator"]');
    expect(separator, "the online hand must carry the shared splitter").not.toBeNull();
    expect(separator!.getAttribute("aria-label")).toBe("Cards that beat the current trick");
    // the hand is sorted by value (K♥ before 7♦) — the shared `sortByValueDescending`
    const labels = Array.from(hand.querySelectorAll("button")).map((b) => b.textContent);
    expect(labels).toEqual(["K♥", "7♦"]);
  });

  it("TST-130 the online hand colours a red suit's card (TASK-067)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));

    const hand = await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });
    // the shared `PlayerHand` colours the card text from the ONE suit→colour decision (via
    // `cardFace`/`theme.cardColor`) — K♥ is a red heart, the same as the local hand
    const heart = within(hand).getByRole("button", { name: "K♥" }) as HTMLElement;
    expect(heart.style.color).toBe(toRgb(colors.cardRed));
  });

  it("TST-130 the online status region is the lean live region (turn line sr-only — TASK-071)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));
    await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });

    // The host management panel also exposes its own status; target the shared game live region.
    const status = screen.getAllByRole("status").find((region) =>
      region.textContent?.includes("Round 2 of 3"),
    );
    expect(status).toBeTruthy();
    expect(status!.textContent).toContain("Round 2 of 3");
    // the turn line is present but clipped (sr-only) — the sprint-9 lean status, same as local
    const turnLine = Array.from(status!.querySelectorAll("p")).find((p) =>
      /Your turn|You lead/i.test(p.textContent ?? ""),
    ) as HTMLElement;
    expect(turnLine).toBeTruthy();
    expect(turnLine.style.position).toBe("absolute");
    expect(turnLine.style.width).toBe("1px");
    expect(turnLine.style.display).not.toBe("none");
  });

  it("TST-130 the online points panel is the lean leaderboard (seat + Points only — TASK-073)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));

    const table = await screen.findByRole("table", { name: "Scoreboard" }, { timeout: 5000 });
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((head) => (head.textContent ?? "").trim());
    expect(headers).toEqual(["Player", "Points"]);
    // …no removed data seams leak into the panel
    expect(table.querySelector("[data-pane]")).toBeNull();
  });

  it("TST-130 the online history colours each name by its seat (TASK-072)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    act(() => fake.push(OVERLAY));

    const history = await screen.findByRole("region", { name: "History" }, { timeout: 5000 });
    const names = history.querySelectorAll<HTMLElement>(".seat-name");
    expect(names.length).toBeGreaterThanOrEqual(2);
    names.forEach((span) => {
      expect(span.dataset.seatColor, "each history name carries its seat colour").toBeTruthy();
    });
    // the trick winner is emphasised (bold) — the same rule as the local history
    const winners = Array.from(names).filter((span) => span.dataset.winner === "true");
    expect(winners.length).toBe(1);
    expect(winners[0]!.style.fontWeight).toBe("bold");
  });

  it("TST-130 the online sumup overlay carries the Bid + Status columns (TASK-069)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    act(() => fake.push(OVERLAY));

    const overlay = await screen.findByRole("dialog", { name: /Trick won by/i }, { timeout: 5000 });
    const table = within(overlay).getByRole("table");
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((head) => (head.textContent ?? "").trim());
    expect(headers).toContain("Bid");
    expect(headers.some((head) => /status/i.test(head))).toBe(true);
    // the live status seam is present (data-status) with a text cue (never colour alone)
    expect(table.querySelector("[data-status]")).not.toBeNull();
  });

  it("TST-130 the online view mounts the SAME shared components as the local game", async () => {
    // LOCAL — a round-2 play state (non-blind), the same shape the online projection carries.
    const localSession: MatchSession = {
      players: [Player1, Player2],
      human: Player1,
      round: 2,
      rounds: 3,
      roundFirstLeader: Player1,
      hands: { [Player1]: [card(7, "D"), card(13, "H")], [Player2]: [card(8, "C"), card(9, "C")] },
      trick: null,
      actor: Player1,
      phase: "playerTurn",
      history: [],
      result: null,
      deck: createDeck()
        .filter((c) => ![card(7, "D"), card(13, "H"), card(8, "C"), card(9, "C")].map(cardId).includes(cardId(c))),
      roundTricks: [],
      bids: [],
      roundScores: { [Player1]: 0, [Player2]: 0 },
      difficulty: "expected",
    };
    const localView = render(<PlayPage createSession={() => localSession} botMoveDelayMs={100000} />);
    const SHARED = [
      { role: "region", name: "Table" },
      { role: "region", name: "Your hand" },
      { role: "table", name: "Scoreboard" },
      { role: "region", name: "History" },
    ] as const;
    for (const { role, name } of SHARED) {
      expect(within(localView.container).getByRole(role, { name }), `local ${role} ${name}`).toBeTruthy();
    }
    localView.unmount();

    // ONLINE — the same five components must be reachable by the identical role/name.
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));
    for (const { role, name } of SHARED) {
      expect(
        await screen.findByRole(role, { name }, { timeout: 5000 }),
        `online ${role} ${name}`,
      ).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------------------
// TST-130 (BEHAVIOURAL) — RVW-1000/1007/1008/1009/1010/1034 (online parity) + TASK-076/077
// backfill. TST-130 asserted only roles/names; these assert the BEHAVIOUR the sprint-9 fix makes
// true — the boundary overlay, the announced bid/result, the inert board, the shared chrome and
// the badge — so a structural-only regression can no longer pass.
// ---------------------------------------------------------------------------

/** The round-1 trick (Player1 led A♥, Player2 answered 9♥, P1 won) — a completed round's trick. */
const TRICK1: Trick = {
  leader: "Player1",
  plays: [
    { player: "Player1", card: { suit: "H", rank: 14 } },
    { player: "Player2", card: { suit: "H", rank: 9 } },
  ],
  winner: "Player1",
};

const ROUND1: Round = {
  number: 1,
  tricks: [TRICK1],
  bids: [
    { player: "Player1", amount: 1 },
    { player: "Player2", amount: 0 },
  ],
  scores: { Player1: 11, Player2: 10 },
};

/** Round 1 is COMPLETE; the session has advanced to round 2 at the boundary (phase roundOver). */
const ROUND_OVER: Projection = {
  ...BASE,
  session: {
    ...BASE.session!,
    round: 2,
    rounds: 3,
    roundSize: 2,
    phase: "roundOver",
    actor: "Player1",
    yourTurn: false,
    legalBids: [],
    hand: [
      { suit: "D", rank: 7 },
      { suit: "D", rank: 8 },
    ],
    handCounts: { Player1: 2, Player2: 2 },
    bids: [],
    trick: TRICK1,
    history: [ROUND1],
    roundTricks: [],
    lastResolvedTrick: TRICK1,
    roundResults: {
      Player1: { bid: 1, tricks: 1, outcome: "hit", scored: true },
      Player2: { bid: 0, tricks: 0, outcome: "hit", scored: true },
    },
    tricksWon: { Player1: 1, Player2: 0 },
  },
};

/** A bot has already bid in round 2, while the last resolved trick is still round 1's. */
const NEXT_ROUND_BIDDING: Projection = {
  ...ROUND_OVER,
  session: {
    ...ROUND_OVER.session!,
    phase: "bidding",
    actor: "Player1",
    yourTurn: true,
    bids: [{ player: "Player2", amount: 0 }],
    trick: null,
    lastResolvedTrick: TRICK1,
    roundResults: {
      Player1: { bid: null, tricks: 0, outcome: null, scored: false },
      Player2: { bid: 0, tricks: 0, outcome: null, scored: false },
    },
  },
};

/** Player1 is the round leader (last bidder); bid 1 would equalise the total of 1. */
const LAST_BIDDER: Projection = {
  ...BASE,
  session: {
    ...BASE.session!,
    bids: [{ player: "Player2", amount: 0 }],
    legalBids: [0],
    isLastBidder: true,
    bidEqualiser: 1,
  },
};

/** A BLIND round 1 mid-bidding: the opponents' hands are scoped-revealed (DES-030). */
const BLIND: Projection = {
  ...BASE,
  session: {
    ...BASE.session!,
    phase: "bidding",
    round: 1,
    roundSize: 1,
    actor: "Player1",
    yourTurn: true,
    legalBids: [0, 1],
    bids: [],
    blindReveal: { Player2: [{ suit: "H", rank: 9 }] },
  },
};

describe("TST-130 behavioural parity — the online view behaves like the local game (REQ-016 AC6)", () => {
  it("RVW-1000/1034 opens the trick-result overlay at a round BOUNDARY (final trick of a round)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE)); // first projection — no trick yet (the count-growth guard)
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });

    // the round's LAST trick resolves and the session advances to round 2 (roundOver) — the exact
    // boundary the old phase guard (`phase !== "roundOver"`) suppressed.
    act(() => fake.push(ROUND_OVER));
    const dialog = await screen.findByRole("dialog", { name: /Trick won by/i }, { timeout: 5000 });
    expect(dialog).toBeTruthy();
    // …and it shows the SCORED round's sumup (RVW-1036 via the server projection), not "not final".
    expect(within(dialog).getByText("10 + 1 = 11")).toBeTruthy();
    expect(within(dialog).getByText(/Trick 1 of round 1/)).toBeTruthy();
  });

  it("keeps the completed round's sumup when next-round bot bidding advances the projection", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });

    act(() => fake.push(NEXT_ROUND_BIDDING));
    const dialog = await screen.findByRole("dialog", { name: /Trick won by/i }, { timeout: 5000 });

    expect(within(dialog).getByText("10 + 1 = 11")).toBeTruthy();
    expect(within(dialog).getByText(/Trick 1 of round 1/)).toBeTruthy();
    expect(within(dialog).queryByText(/points not final yet/i)).toBeNull();
  });

  it("RVW-1007 mounts the shared board chrome (header + Round N of M progress + How to play/New match)", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    act(() => fake.push(PLAYING));
    await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });

    const header = container.querySelector<HTMLElement>("header.game-header");
    expect(header, "the online view must mount the shared .game-header chrome").not.toBeNull();
    // the same progress line the local page shows
    expect(within(header!).getByText(/Round 2 of 3 · trick/)).toBeTruthy();
    // the in-match help + new-match controls (REQ-008 AC8) — the breakpoint classes reach them
    expect(container.querySelector(".game-header-actions")).not.toBeNull();
    const howToPlay = within(header!).getByRole("button", { name: "How to play" });
    expect(within(header!).getByRole("button", { name: "New match" })).toBeTruthy();
    // the help opens over the online dialog (the room is preserved)
    fireEvent.click(howToPlay);
    expect(screen.getByRole("dialog", { name: "How to play" })).toBeTruthy();
  });

  it("RVW-1015 shows the VISIBLE turn cue on the shared header progress line (parity with local)", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    act(() => fake.push(PLAYING));
    await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });

    const cue = container.querySelector<HTMLElement>(".game-header-turn");
    expect(cue, "the online header must carry the visible turn cue").not.toBeNull();
    // PLAYING: the viewer (Player1) leads round 2 → "You lead"
    expect(cue!.textContent).toBe("You lead");
    // VISIBLE — not the sr-only clip pattern the StatusRegion uses for the live region
    expect(cue!.style.position).not.toBe("absolute");
  });

  it("RVW-1008/TASK-077 shows the bid-vs-max badge on the progress line while PLAYING", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    act(() => fake.push(PLAYING));
    await screen.findByRole("region", { name: "Your hand" }, { timeout: 5000 });

    const meta = container.querySelector<HTMLElement>(".game-header .game-header-meta");
    expect(meta).not.toBeNull();
    // bids 1 + 0 = 1 of 2 — the running total stays visible during play (REQ-010 AC7)
    expect(within(meta!).getByRole("img", { name: /bids total 1 of 2/i })).toBeTruthy();
  });

  it("RVW-1009/1037 announces the latest bid in the shared live region", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(PLAYING));
    const announcement = await screen.findByText(/Player2 bids 0/, undefined, { timeout: 5000 });
    const status = announcement.closest('[role="status"]');
    expect(status).not.toBeNull();
    // the latest bid (Player2's 0) is now announced (the projection's `bids`), not dropped (was null)
    expect(status!.textContent).toContain("Player2 bids 0");
  });

  it("RVW-1037 announces the trick result (from the projection's lastResolvedTrick)", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    // Push the resolved trick as the FIRST projection: no overlay opens (the reconnect guard), so
    // the live region is reachable and its announced result can be asserted.
    act(() => fake.push(OVERLAY));
    const status = container.querySelector(".status-region");
    expect(status?.textContent).toMatch(/You take the trick with K♥/);
  });

  it("RVW-1010/1038 makes the online board inert while the overlay is open", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    act(() => fake.push(BASE));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    act(() => fake.push(OVERLAY));
    await screen.findByRole("dialog", { name: /Trick won by/i }, { timeout: 5000 });

    const board = container.querySelector<HTMLElement>(".play-board");
    expect(board).not.toBeNull();
    expect(board!.hasAttribute("inert"), "the covered board must be inert (SC 2.4.3)").toBe(true);
  });

  it("TASK-076 (RVW-1005a) shows the viewer's own pane in a BLIND round alongside the reveal", async () => {
    const fake = fakeClient();
    const container = await openRoom(fake);
    act(() => fake.push(BLIND));
    await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });

    // the viewer's own seat pane (the shared BlindHand/SeatPane) is present in the blind round…
    expect(container.querySelector(".blind-hand .seat-pane")).not.toBeNull();
    // …AND the opponent's hand is revealed face-up beside it (never instead of)
    const revealed = container.querySelector<HTMLElement>('section.bot-hand[data-revealed="true"]');
    expect(revealed).not.toBeNull();
    expect(within(revealed!).getByRole("img", { name: "9♥" })).toBeTruthy();
  });
});
