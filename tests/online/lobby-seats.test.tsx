// @vitest-environment jsdom
// TST-096 — the online lobby lets the creator pick the table size + bot count (TASK-046 /
// REQ-016 / REQ-012). The transport is spied, so no network is touched. It asserts the lobby
// sends the chosen `playerCount` + `bots` and that the free-seat count shown = `playerCount − bots`.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import OnlinePage from "../../src/online/OnlinePage";
import type { OnlineClient } from "../../src/online/client";
import type { CreatedRoom } from "../../src/online/protocol";

afterEach(cleanup);

/** A transport that records every `createRoom` call and never opens a real stream. */
function spyClient(): { client: OnlineClient; created: { playerCount: number; bots: number }[] } {
  const created: { playerCount: number; bots: number }[] = [];
  const client: OnlineClient = {
    async createRoom(playerCount = 2, bots = 0): Promise<CreatedRoom> {
      created.push({ playerCount, bots });
      return { code: "ROOM01", token: "tok", hostToken: "host", seat: "Player1", seatId: "seat-1", playerCount };
    },
    async joinRoom() {
      return { token: "tok", requestId: "request-1", status: "pending" };
    },
    async listRooms() { return []; },
    async requestRejoin() { return { token: "tok", requestId: "request-1", status: "pending" }; },
    async getJoinRequest() { return { status: "pending" as const, code: "ROOM01" }; },
    async getHostRoom() {
      return {
        code: "ROOM01", status: "waiting" as const, playerCount: 2, seats: [], requests: [],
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
    openEvents() {
      return () => {};
    },
  };
  return { client, created };
}

describe("TST-096 the online lobby picks the table size + bot count (TASK-046 / REQ-012)", () => {
  it("offers a seats selector (2–5) and a bots selector (0..seats−1)", () => {
    render(<OnlinePage client={spyClient().client} />);

    const seats = screen.getByLabelText("Players at the table") as HTMLSelectElement;
    expect(Array.from(seats.options).map((option) => option.value)).toEqual(["2", "3", "4", "5"]);
    expect(seats.value).toBe("2"); // default: a two-player duel

    // default 2 seats -> the bot count can be 0 or 1 (the creator always keeps a human seat)
    const bots = screen.getByLabelText("Bots (run by the server)") as HTMLSelectElement;
    expect(Array.from(bots.options).map((option) => option.value)).toEqual(["0", "1"]);
  });

  it("sends the chosen playerCount + bots to the transport (the free-seat split, REQ-016)", async () => {
    const spy = spyClient();
    render(<OnlinePage client={spy.client} />);

    fireEvent.change(screen.getByLabelText("Players at the table"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Bots (run by the server)"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Create room" }));
    await screen.findByText(/ROOM01/);

    expect(spy.created).toEqual([{ playerCount: 4, bots: 2 }]);
  });

  it("shows the free human seats = playerCount − bots, live as the selectors change", () => {
    render(<OnlinePage client={spyClient().client} />);

    // default: 2 seats, 0 bots
    expect(screen.getByText(/Free human seats: 2/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Players at the table"), { target: { value: "5" } });
    expect(screen.getByText(/Free human seats: 5/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Bots (run by the server)"), { target: { value: "3" } });
    expect(screen.getByText(/Free human seats: 2/)).toBeTruthy();
  });

  it("keeps the bot count legal when the table shrinks (bots <= seats − 1)", () => {
    render(<OnlinePage client={spyClient().client} />);

    fireEvent.change(screen.getByLabelText("Players at the table"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Bots (run by the server)"), { target: { value: "4" } });
    expect(screen.getByText(/Free human seats: 1/)).toBeTruthy();

    // shrink to 2 seats: 4 bots would leave no human seat, so the count must clamp to 1
    fireEvent.change(screen.getByLabelText("Players at the table"), { target: { value: "2" } });
    const bots = screen.getByLabelText("Bots (run by the server)") as HTMLSelectElement;
    expect(bots.value).toBe("1");
    expect(screen.getByText(/Free human seats: 1/)).toBeTruthy();
  });

  it("after create, keeps the room code visible for host management", async () => {
    const spy = spyClient();
    render(<OnlinePage client={spy.client} />);

    fireEvent.change(screen.getByLabelText("Players at the table"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Bots (run by the server)"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Create room" }));
    await screen.findByText(/ROOM01/);

    expect(screen.getByText(/ROOM01/)).toBeTruthy();
  });
});
