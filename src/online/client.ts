// The online client — the ONLY module in `src/` that talks to a server (TASK-028/TASK-038).
//
// The local match is untouched and remains client-only (REQ-105): this module is the single,
// listed exception (see the policy scan TST-057). It is a thin transport: POST intents, read
// the SSE stream, hand the server's projection to the view — it derives no rule (REQ-007 AC6).
import type { Card } from "../game";
import type {
  CreatedRoom,
  HostRoomView,
  JoinRequestStatus,
  JoinedRoom,
  Projection,
  PublicRoom,
} from "./protocol";

/** The transport the online views use (injectable, so a test can render without a network). */
export interface OnlineClient {
  /**
   * Create a room (REQ-016 AC1 / TASK-046). `playerCount` seats (2–5, default 2); `bots` of them
   * are run by the server (default 0), and the rest are FREE human seats others can join.
   */
  createRoom(playerCount?: number, bots?: number, displayName?: string): Promise<CreatedRoom>;
  /** Request a seat in a public room; the host must approve it. */
  joinRoom(code: string, displayName?: string): Promise<JoinedRoom>;
  listRooms(): Promise<readonly PublicRoom[]>;
  requestRejoin(code: string, token: string, displayName?: string): Promise<JoinedRoom>;
  getJoinRequest(code: string, requestId: string, token: string): Promise<JoinRequestStatus>;
  getHostRoom(code: string, hostToken: string): Promise<HostRoomView>;
  approveRequest(code: string, hostToken: string, requestId: string): Promise<void>;
  dismissRequest(code: string, hostToken: string, requestId: string): Promise<void>;
  dismissSeat(code: string, hostToken: string, seatId: string): Promise<void>;
  setSeatOrder(code: string, hostToken: string, seatIds: readonly string[]): Promise<void>;
  startRoom(code: string, hostToken: string): Promise<void>;
  closeRoom(code: string, hostToken: string): Promise<void>;
  heartbeat(code: string, token: string): Promise<void>;
  setAvatar(code: string, token: string, avatarId: number): Promise<void>;
  /** Play a card (REQ-016 AC2) — validated server-side by the engine. */
  play(code: string, token: string, card: Card): Promise<void>;
  /** Place a bid (REQ-016 AC2) — validated server-side by the engine. */
  bid(code: string, token: string, amount: number): Promise<void>;
  /**
   * Open the SSE stream and deliver each pushed projection. Returns a close function
   * (REQ-016 AC2/AC3 — re-opening with the same token resumes the match).
   */
  openEvents(
    code: string,
    token: string,
    handlers: {
      onState: (projection: Projection) => void;
      onError?: (message: string) => void;
      onRevoked?: (message: string) => void;
    },
  ): () => void;
}

/** The API base — relative to the page origin (served by the same express host). */
const API_BASE = "/api/online";

/** An HTTP/SSE client for the online mode. `base` is prepended (default: same origin). */
export function createHttpClient(base = ""): OnlineClient {
  const api = `${base}${API_BASE}`;

  async function postJson(url: string, body: unknown, token?: string): Promise<Response> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    // Preferred transport for the seat token on intents (RVW-702/720): an Authorization
    // header never lands in access logs, browser history or Referer. The server also still
    // accepts a body `token` as a fallback, so this is a safe client-side tightening.
    if (token !== undefined && token !== "") headers.Authorization = `Bearer ${token}`;
    return fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  async function getJson<T>(url: string, token?: string): Promise<T> {
    const headers: Record<string, string> = {};
    if (token !== undefined && token !== "") headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`request failed (${res.status})`);
    return (await res.json()) as T;
  }

  async function hostPost(code: string, hostToken: string, path: string, body: unknown = {}): Promise<void> {
    const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/host/${path}`, body, hostToken);
    if (!res.ok) throw new Error(`host request failed (${res.status})`);
  }

  return {
    async createRoom(playerCount = 2, bots = 0, displayName) {
      // TASK-046: the creator picks the table size and how many seats the server runs as bots.
      const res = await postJson(`${api}/rooms`, { playerCount, bots, displayName });
      if (!res.ok) throw new Error(`could not create a room (${res.status})`);
      return (await res.json()) as CreatedRoom;
    },

    async joinRoom(code, displayName) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/join`, { displayName });
      if (res.status === 404) throw new Error("room not found");
      if (res.status === 409) throw new Error("that room is already full");
      if (!res.ok) throw new Error(`could not join the room (${res.status})`);
      return (await res.json()) as JoinedRoom;
    },

    async listRooms() {
      return getJson<readonly PublicRoom[]>(`${api}/rooms`);
    },

    async requestRejoin(code, token, displayName) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/rejoin`, { displayName }, token);
      if (!res.ok) throw new Error(`could not request to rejoin (${res.status})`);
      return (await res.json()) as JoinedRoom;
    },

    async getJoinRequest(code, requestId, token) {
      return getJson<JoinRequestStatus>(
        `${api}/rooms/${encodeURIComponent(code)}/requests/${encodeURIComponent(requestId)}`,
        token,
      );
    },

    async getHostRoom(code, hostToken) {
      return getJson<HostRoomView>(`${api}/rooms/${encodeURIComponent(code)}/host`, hostToken);
    },

    approveRequest(code, hostToken, requestId) {
      return hostPost(code, hostToken, `requests/${encodeURIComponent(requestId)}/approve`);
    },

    dismissRequest(code, hostToken, requestId) {
      return hostPost(code, hostToken, `requests/${encodeURIComponent(requestId)}/dismiss`);
    },

    dismissSeat(code, hostToken, seatId) {
      return hostPost(code, hostToken, `seats/${encodeURIComponent(seatId)}/dismiss`);
    },

    setSeatOrder(code, hostToken, seatIds) {
      return hostPost(code, hostToken, "order", { seatIds });
    },

    startRoom(code, hostToken) {
      return hostPost(code, hostToken, "start");
    },

    closeRoom(code, hostToken) {
      return hostPost(code, hostToken, "close");
    },

    async heartbeat(code, token) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/heartbeat`, {}, token);
      if (!res.ok) throw new Error(`heartbeat failed (${res.status})`);
    },

    async setAvatar(code, token, avatarId) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/avatar`, { avatarId }, token);
      if (!res.ok) throw new Error(`avatar selection failed (${res.status})`);
    },

    async play(code, token, card) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/play`, { card }, token);
      if (!res.ok) throw new Error("that move was not allowed");
    },

    async bid(code, token, amount) {
      const res = await postJson(`${api}/rooms/${encodeURIComponent(code)}/bid`, { amount }, token);
      if (!res.ok) throw new Error("that bid was not allowed");
    },

    openEvents(code, token, { onState, onError, onRevoked }) {
      // The token MUST be a query parameter here: the browser `EventSource` API cannot set an
      // Authorization header (RVW-702/720). The server sets `Referrer-Policy: no-referrer` and
      // `Cache-Control: no-store` on the stream and never logs the query string, which is the
      // documented mitigation for this one unavoidable exposure.
      const source = new EventSource(
        `${api}/rooms/${encodeURIComponent(code)}/events?token=${encodeURIComponent(token)}`,
      );
      const handle = (event: MessageEvent): void => {
        try {
          onState(JSON.parse(event.data as string) as Projection);
        } catch {
          // a malformed frame is ignored — the next state push is authoritative
        }
      };
      source.addEventListener("state", handle as EventListener);
      source.addEventListener("revoked", (() => {
        source.close();
        onRevoked?.("seat access is waiting for host approval");
      }) as EventListener);
      source.onerror = () => onError?.("the connection dropped — reconnecting…");
      return () => source.close();
    },
  };
}
