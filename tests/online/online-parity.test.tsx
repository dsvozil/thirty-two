// @vitest-environment jsdom
// TST-106 — the online view renders the SAME components as the local single-human game
// (REQ-016 AC6 / DES-027, DEC-040). Written BEFORE the view change (atdd, Step 3.1): the online
// view currently renders a reduced "minimal" table + inline bid buttons, so the shared-component
// roles asserted below are absent and the test fails.
//
// Parity is asserted PER COMPONENT by role / accessible name — the same names the local play-page
// tests assert:
//   * BiddingStep        -> a region named "Bidding" (offering the legal "Bid n" controls)
//   * Scoreboard         -> a table named "Scoreboard" (the points panel)
//   * TrickHistory       -> a region named "History"
//   * TrickResultOverlay -> a dialog named "Trick won by …"
//
// The online view is a thin client over the server's projection: an injected fake transport
// drives it, so no network is touched (mirrors tests/online/online-view.test.tsx).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import OnlinePage from "../../src/online/OnlinePage";
import type { OnlineClient } from "../../src/online/client";
import type { Projection } from "../../src/online/protocol";
import type { Trick } from "../../src/game";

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
      return { code: "TESTROOM", token: "tok", seat: "Player1", playerCount: 2 };
    },
    async joinRoom() {
      return { token: "tok", seat: "Player2" };
    },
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

/** A 2-seat online projection mid-bidding (the viewer, Player1, must bid). */
const BASE: Projection = {
  type: "state",
  code: "TESTROOM",
  seat: "Player1",
  status: "active",
  playerCount: 2,
  seats: [
    { seat: "Player1", occupied: true, you: true },
    { seat: "Player2", occupied: true, you: false },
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
async function openRoom(fake: ReturnType<typeof fakeClient>): Promise<void> {
  render(<OnlinePage client={fake.client} />);
  fireEvent.click(screen.getByRole("button", { name: "Create room" }));
  await screen.findByText(/share this code/i, undefined, { timeout: 5000 });
}

describe("TST-106 the online view reuses the local game's components (REQ-016 AC6 / DES-027)", () => {
  it("TST-106 mounts the bidding step, the points panel and the history panel (no minimal view)", async () => {
    const fake = fakeClient();
    await openRoom(fake);
    act(() => fake.push(BASE));

    // The shared BiddingStep (same accessible name as the local page's step).
    const bidding = await screen.findByRole("region", { name: "Bidding" }, { timeout: 5000 });
    expect(within(bidding).getByRole("button", { name: "Bid 0" })).toBeTruthy();
    expect(within(bidding).getByRole("button", { name: "Bid 1" })).toBeTruthy();

    // The shared points panel and history panel (the same roles/names as the local game).
    expect(screen.getByRole("table", { name: "Scoreboard" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "History" })).toBeTruthy();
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
