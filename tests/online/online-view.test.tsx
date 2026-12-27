// @vitest-environment jsdom
// The online match view is a thin client over the server's projection (TASK-038 / REQ-017).
// An injected fake transport drives the view: it renders the pushed projection and dispatches
// intents to the server (Bid / card click) — it derives no rule (REQ-007 AC6).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import OnlinePage from "../../src/online/OnlinePage";
import type { OnlineClient } from "../../src/online/client";
import type { Projection } from "../../src/online/protocol";

afterEach(cleanup);

/** A fake transport: `push` stands in for an SSE `state` frame arriving from the server. */
function fakeClient(): {
  client: OnlineClient;
  calls: { play: unknown[]; bid: unknown[] };
  push: (projection: Projection) => void;
} {
  const calls = { play: [] as unknown[], bid: [] as unknown[] };
  let sink: ((projection: Projection) => void) | null = null;
  // TASK-040: under parallel load the SSE effect may not have subscribed yet when a frame is
  // pushed. Buffer the latest frame and deliver it on subscribe, so the test is not racy.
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
    async play(_code, _token, card) {
      calls.play.push(card);
    },
    async bid(_code, _token, amount) {
      calls.bid.push(amount);
    },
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
    calls,
    push: (projection) => {
      if (sink !== null) sink(projection);
      else pending = projection;
    },
  };
}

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
    yourTurn: true,
    roundSize: 1,
    rounds: 16,
    isLastBidder: false,
    bidEqualiser: null,
    roundResults: {
      Player1: { bid: null, tricks: 0, outcome: null, scored: false },
      Player2: { bid: null, tricks: 0, outcome: null, scored: false },
    },
    tricksWon: { Player1: 0, Player2: 0 },
    lastResolvedTrick: null,
  },
};

/** Create a room and wait until the stream is open (the waiting banner is shown). */
async function openRoom(fake: ReturnType<typeof fakeClient>): Promise<void> {
  render(<OnlinePage client={fake.client} />);
  fireEvent.click(screen.getByRole("button", { name: "Create room" }));
  await screen.findByText(/TESTROOM/, undefined, { timeout: 5000 });
}

describe("the online match view renders the server's projection and dispatches intents (TASK-038)", () => {
  it("shows the offered legal bids and sends the chosen bid to the server", async () => {
    const fake = fakeClient();
    await openRoom(fake);

    act(() => fake.push(BASE));
    const group = await screen.findByRole("group", { name: "Your bid" }, { timeout: 5000 });
    expect(within(group).getByRole("button", { name: "Bid 0" })).toBeTruthy();
    expect(within(group).getByRole("button", { name: "Bid 1" })).toBeTruthy();

    fireEvent.click(within(group).getByRole("button", { name: "Bid 1" }));
    await act(async () => {});
    expect(fake.calls.bid).toEqual([1]);
  });

  it("plays a card when it is the viewer's turn and the hand is enabled", async () => {
    const fake = fakeClient();
    await openRoom(fake);

    const playPhase: Projection = {
      ...BASE,
      session: { ...BASE.session!, phase: "playerTurn", legalBids: [], hand: [{ suit: "H", rank: 14 }] },
    };
    act(() => fake.push(playPhase));

    // TASK-074 / REQ-016 AC6: the online hand is now the SHARED `PlayerHand`, so playing is the
    // same deliberate two-step interaction as the local game (RVW-116): the first activation
    // selects the card, the second plays it. Before, the online hand played on a single click.
    const card = await screen.findByRole("button", { name: "A♥" }, { timeout: 5000 });
    expect((card as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(card); // select
    fireEvent.click(card); // play
    await act(async () => {});
    expect(fake.calls.play).toEqual([{ suit: "H", rank: 14 }]);
  });

  it("marks the current round leader from the server projection", async () => {
    const fake = fakeClient();
    await openRoom(fake);

    act(() => fake.push({
      ...BASE,
      session: { ...BASE.session!, roundFirstLeader: "Player2" },
    }));

    const marker = await screen.findByRole("img", { name: "Round leader" }, { timeout: 5000 });
    expect(marker.closest(".seat-pane")?.textContent).toContain("Player2");
    expect(screen.getAllByRole("img", { name: "Round leader" })).toHaveLength(1);
  });
});
