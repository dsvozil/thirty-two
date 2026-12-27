// @vitest-environment node
// TST-079..082 + TST-084 — the server-authoritative online layer (TASK-028 / TASK-037).
// Source: docs/sprints/sprint-06/test-strategy.md (TST-079..082, TST-084), REQ-016, REQ-106,
// DES-018/DES-019, DEC-032/DEC-033.
//
// The express app is exercised with supertest for the intent/room endpoints, plus a small
// hand-rolled SSE reader (a real HTTP GET) for the push channel — a real SSE client is
// awkward in vitest, so the reader parses the `data:` frames of the running stream.
import { mkdtempSync, rmSync } from "node:fs";
import http, { type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Card, PlayerId } from "../../src/game/index.js";
import { createApp } from "../../server/app";
import { openStore, type OnlineStore } from "../../server/online/db";
import { createRoomService, type Projection, type RoomService } from "../../server/online/room";

let dir: string;
let dbPath: string;
let store: OnlineStore;
let service: RoomService;
let server: Server;
let base: string;
const readers: SseReader[] = [];

beforeEach(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "tst079-online-"));
  dbPath = path.join(dir, "online.db");
  store = openStore(dbPath);
  service = createRoomService({ store });
  const app = createApp({ clientDir: null, online: service });
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  for (const reader of readers.splice(0)) reader.close();
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

/** A tiny SSE reader: parses `data:` frames from a live stream into a queue of projections. */
interface SseReader {
  next(timeoutMs?: number): Promise<Projection>;
  close(): void;
}

function openSse(code: string, token: string, atBase: string = base): Promise<SseReader> {
  return new Promise((resolve, reject) => {
    const req = http.get(`${atBase}/api/online/rooms/${code}/events?token=${encodeURIComponent(token)}`, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`SSE handshake failed: ${res.statusCode}`));
        return;
      }
      res.setEncoding("utf8");
      const queue: Projection[] = [];
      const waiters: ((p: Projection) => void)[] = [];
      let buffer = "";
      const deliver = (event: Projection): void => {
        const waiter = waiters.shift();
        if (waiter) waiter(event);
        else queue.push(event);
      };
      res.on("data", (chunk: string) => {
        buffer += chunk;
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const dataLine = block.split("\n").find((line) => line.startsWith("data:"));
          if (dataLine) deliver(JSON.parse(dataLine.slice("data:".length).trim()) as Projection);
          boundary = buffer.indexOf("\n\n");
        }
      });
      const reader: SseReader = {
        next(timeoutMs = 2000) {
          const queued = queue.shift();
          if (queued) return Promise.resolve(queued);
          return new Promise<Projection>((res2, rej2) => {
            const timer = setTimeout(() => rej2(new Error("SSE read timeout")), timeoutMs);
            waiters.push((p) => {
              clearTimeout(timer);
              res2(p);
            });
          });
        },
        close() {
          req.destroy();
        },
      };
      readers.push(reader);
      resolve(reader);
    });
    req.on("error", reject);
  });
}

/** Every `{ suit, rank }` card object anywhere in a JSON value (to prove no leak). */
function collectCards(value: unknown): Card[] {
  const found: Card[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else if (node !== null && typeof node === "object") {
      const record = node as Record<string, unknown>;
      if (typeof record.suit === "string" && typeof record.rank === "number") {
        found.push({ suit: record.suit as Card["suit"], rank: record.rank as Card["rank"] });
      } else {
        for (const item of Object.values(record)) walk(item);
      }
    }
  };
  walk(value);
  return found;
}

const cardKey = (card: Card): string => `${card.rank}${card.suit}`;

/** The HTTP status of a GET that we do NOT want to keep open (e.g. a refused SSE stream). */
function rawStatus(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      const status = res.statusCode ?? 0;
      res.resume();
      resolve(status);
    });
    req.on("error", reject);
  });
}

async function createRoom(app: ReturnType<typeof createApp>, body?: Record<string, unknown>) {
  const res = await request(app).post("/api/online/rooms").send(body ?? {});
  return res;
}

async function admitPlayer(
  app: ReturnType<typeof createApp>,
  code: string,
  hostToken: string,
  displayName = "Player",
): Promise<{ token: string; seat: PlayerId; seatId: string }> {
  const pending = await request(app)
    .post(`/api/online/rooms/${code}/join`)
    .send({ displayName });
  expect(pending.status).toBe(202);
  const approved = await request(app)
    .post(`/api/online/rooms/${code}/host/requests/${pending.body.requestId}/approve`)
    .set("Authorization", `Bearer ${hostToken}`)
    .send({});
  expect(approved.status).toBe(200);
  const state = await request(app)
    .get(`/api/online/rooms/${code}/requests/${pending.body.requestId}`)
    .set("Authorization", `Bearer ${pending.body.token}`);
  expect(state.body.status).toBe("approved");
  return {
    token: pending.body.token as string,
    seat: state.body.seat as PlayerId,
    seatId: state.body.seatId as string,
  };
}

async function startRoom(
  app: ReturnType<typeof createApp>,
  code: string,
  hostToken: string,
): Promise<void> {
  const host = await request(app)
    .get(`/api/online/rooms/${code}/host`)
    .set("Authorization", `Bearer ${hostToken}`);
  expect(host.status).toBe(200);
  const seatIds = (host.body.seats as { seatId: string; connection: string }[])
    .filter((seat) => seat.connection !== "dismissed")
    .map((seat) => seat.seatId);
  const order = await request(app)
    .post(`/api/online/rooms/${code}/host/order`)
    .set("Authorization", `Bearer ${hostToken}`)
    .send({ seatIds });
  expect(order.status).toBe(200);
  const started = await request(app)
    .post(`/api/online/rooms/${code}/host/start`)
    .set("Authorization", `Bearer ${hostToken}`)
    .send({});
  expect(started.status).toBe(200);
}

describe("TST-079 two players create + join the same room (REQ-016 AC1)", () => {
  it("TST-079 a public join request requires host approval and explicit ordered start", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ seat: "Player1", playerCount: 2 });
    expect(created.body.code).toMatch(/^[A-Z2-9]{8}$/);
    expect(typeof created.body.token).toBe("string");

    // waiting: no match yet
    expect(service.getRoom(created.body.code)?.status).toBe("waiting");
    expect(service.getRoom(created.body.code)?.session).toBeNull();

    const joined = await request(app).post(`/api/online/rooms/${created.body.code}/join`).send({ displayName: "Second" });
    expect(joined.status).toBe(202);
    expect(typeof joined.body.token).toBe("string");
    expect(typeof joined.body.requestId).toBe("string");
    expect(service.getRoom(created.body.code)?.status).toBe("waiting");

    const accepted = await request(app)
      .post(`/api/online/rooms/${created.body.code}/host/requests/${joined.body.requestId}/approve`)
      .set("Authorization", `Bearer ${created.body.hostToken}`)
      .send({});
    expect(accepted.status).toBe(200);
    expect(service.getRoom(created.body.code)?.status).toBe("waiting");
    await startRoom(app, created.body.code, created.body.hostToken);

    const room = service.getRoom(created.body.code);
    expect(room?.status).toBe("active");
    expect(room?.seats.map((s) => s.seat)).toEqual(["Player1", "Player2"]);
    expect(room?.session?.players).toEqual(["Player1", "Player2"]);
  });

  it("TST-079 joining a full room is rejected (409) and an unknown room is 404", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    await request(app).post(`/api/online/rooms/${created.body.code}/join`).send({});
    const again = await request(app).post(`/api/online/rooms/${created.body.code}/join`).send({});
    expect(again.status).toBe(409);
    const missing = await request(app).post("/api/online/rooms/ZZZZ9999/join").send({});
    expect(missing.status).toBe(404);
  });

  it("TST-079 a room with a bot seat starts only after host order confirmation (REQ-016)", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app, { playerCount: 2, bots: 1 });
    expect(created.status).toBe(201);
    expect(service.getRoom(created.body.code)?.status).toBe("waiting");
    await startRoom(app, created.body.code, created.body.hostToken);
    const room = service.getRoom(created.body.code)!;
    expect(room.status).toBe("active");
    expect(room.seats.filter((s) => s.bot).map((s) => s.seat)).toEqual(["Player2"]);
    // the server ran `botStep` for the bot: the turn is back with the only human (or the match is over)
    expect(room.session!.actor === "Player1" || room.session!.phase === "matchOver").toBe(true);
  });

  it("TST-079 without an injected online service the static host still 404s /api/online (REQ-105)", async () => {
    const staticOnly = createApp({ clientDir: null });
    const res = await request(staticOnly).post("/api/online/rooms").send({});
    expect(res.status).toBe(404);
  });
});

describe("TST-080 a solo player completes a full match through the API, bots run server-side", () => {
  it("TST-080 bid + play intents drive the real engine to a finished match (REQ-016 AC2, TASK-028)", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app, { playerCount: 2, bots: 1 });
    const code: string = created.body.code;
    const token: string = created.body.token;
    await startRoom(app, code, created.body.hostToken);

    const getView = async (): Promise<Projection> =>
      (await request(app).get(`/api/online/rooms/${code}`).query({ token })).body as Projection;

    let view = await getView();
    let guard = 0;
    while (view.status === "active" && guard++ < 500) {
      const session = view.session!;
      if (!session.yourTurn) break; // the server advances bots, so control should be ours
      const response = session.legalBids.length > 0
        ? await request(app).post(`/api/online/rooms/${code}/bid`).send({ token, amount: session.legalBids[0] })
        : await request(app)
            .post(`/api/online/rooms/${code}/play`)
            .send({ token, card: session.hand[0] });
      expect(response.status, JSON.stringify(response.body)).toBe(200);
      view = await getView();
    }

    expect(guard).toBeLessThan(500);
    expect(view.status).toBe("over");
    expect(view.session!.result).not.toBeNull();
  });
});

describe("TST-080 an intent relays to the other client (REQ-016 AC2)", () => {
  it("TST-080 a bid by the acting seat appears on the opponent's stream within the bound", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const joined = await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;
    const tokens: Record<string, string> = { Player1: created.body.token, Player2: joined.token };

    const p1 = await openSse(code, tokens.Player1!);
    const p2 = await openSse(code, tokens.Player2!);
    const first = await p1.next(); // active match, bidding
    await p2.next(); // consume p2's initial push too (both streams are primed before the move)
    const actor = first.session!.actor!;
    expect(["Player1", "Player2"]).toContain(actor);

    // the acting seat bids 0 (always legal for the first bidders; if last, 0 is legal unless r=0)
    const otherSeat: PlayerId = actor === "Player1" ? "Player2" : "Player1";
    const response = await request(app)
      .post(`/api/online/rooms/${code}/bid`)
      .send({ token: tokens[actor], amount: 0 });
    expect(response.status, JSON.stringify(response.body)).toBe(200);

    // the OPPONENT's stream receives the move
    const relayed = await p2.next();
    expect(relayed.session!.bids.length).toBeGreaterThanOrEqual(1);
    expect(relayed.session!.bids[0]!.player).toBe(actor);
    // and the reactor's own stream too
    const own = await p1.next();
    expect(own.session!.bids[0]!.player).toBe(actor);
    expect(otherSeat).not.toBe(actor);

    p1.close();
    p2.close();
  });

  it("TST-080 an out-of-turn or illegal intent is refused by the engine (400) — REQ-016 AC5", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const joined = await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;
    const room = service.getRoom(code)!;
    const actor = room.session!.actor!;
    const notActor: PlayerId = actor === "Player1" ? "Player2" : "Player1";
    const tokens: Record<string, string> = { Player1: created.body.token, Player2: joined.token };

    // the non-acting seat cannot bid
    const wrong = await request(app).post(`/api/online/rooms/${code}/bid`).send({ token: tokens[notActor], amount: 0 });
    expect(wrong.status).toBe(400);
    // a bad token is unauthorized
    const unauth = await request(app).post(`/api/online/rooms/${code}/bid`).send({ token: "nope", amount: 0 });
    expect(unauth.status).toBe(401);
  });
});

describe("TST-081 a disconnect holds and a reconnect resumes the state (REQ-016 AC3, REQ-106)", () => {
  it("TST-081 re-opening the SSE with the same token yields the same state", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;

    const first = await openSse(code, created.body.token);
    const before = await first.next();
    first.close(); // the client drops

    const second = await openSse(code, created.body.token);
    const after = await second.next();
    expect(after.seat).toBe(before.seat);
    expect(after.session!.round).toBe(before.session!.round);
    expect(after.session!.actor).toBe(before.session!.actor);
    expect(after.status).toBe(before.status);
    second.close();
  });
});

describe("TST-082 the opponent's hand never crosses the wire outside the scoped blind reveal (REQ-016 AC5)", () => {
  it("TST-082 player X's payload carries X's hand; Y's hand only under the scoped blindReveal (never the token hashes)", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const joined = await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;
    const room = service.getRoom(code)!;
    const hands = room.session!.hands;
    const p1Hand = hands.Player1!;
    const p2Hand = hands.Player2!;
    const tokenHashes = room.seats.map((s) => s.tokenHash).filter((h): h is string => h !== null);

    const p1 = await openSse(code, created.body.token);
    const view: Projection = await p1.next();

    // the viewer sees EXACTLY their own hand
    expect(view.session!.hand.map(cardKey).sort()).toEqual(p1Hand.map(cardKey).sort());
    // the opponent's hand is present only as a COUNT in the default projection
    expect(view.session!.handCounts.Player2).toBe(p2Hand.length);

    // DES-030 / DEC-041 (REQ-016 AC5, REQ-020): round 1 is a BLIND round, so its bidding window
    // legitimately reveals the OPPONENTS' hands — but ONLY under the scoped, never-persisted
    // `blindReveal` field the server computes for the window. Outside that scoped field, no
    // opponent card object may appear anywhere in the payload.
    const { blindReveal, ...sessionOutsideReveal } = view.session!;
    expect(blindReveal, "round 1 is a blind bidding window — the scoped reveal is expected").toBeDefined();
    expect(Object.keys(blindReveal!)).toEqual(["Player2"]);
    expect(blindReveal!.Player2!.map(cardKey).sort()).toEqual(p2Hand.map(cardKey).sort());
    expect(blindReveal!.Player1).toBeUndefined(); // the viewer's own hand is never duplicated

    const outsideReveal = collectCards(sessionOutsideReveal).map(cardKey);
    for (const card of p2Hand) {
      expect(outsideReveal, `opponent card ${cardKey(card)} leaked outside blindReveal`).not.toContain(
        cardKey(card),
      );
    }
    // and no bearer token hash is ever serialised
    const raw = JSON.stringify(view);
    for (const hash of tokenHashes) expect(raw).not.toContain(hash);
    p1.close();
  });
});

describe("TST-084 the match state is persisted server-side (REQ-106)", () => {
  it("TST-084 after an intent, a FRESH store over the same file recovers the room state", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const joined = await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;
    const tokens: Record<string, string> = { Player1: created.body.token, Player2: joined.token };
    const actor = service.getRoom(code)!.session!.actor!;
    const bidBefore = service.getRoom(code)!.session!.bids.length;

    const ok = await request(app).post(`/api/online/rooms/${code}/bid`).send({ token: tokens[actor], amount: 0 });
    expect(ok.status).toBe(200);

    // a NEW service over the same file (a fresh process) sees the advanced state.
    const freshStore = openStore(dbPath);
    const freshService = createRoomService({ store: freshStore });
    const recovered = freshService.getRoom(code);
    expect(recovered).not.toBeNull();
    expect(recovered!.session!.bids.length).toBe(bidBefore + 1);
    freshStore.close();
  });

  it("TST-084 the persisted room holds no plaintext bearer token (only hashes)", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const row = store.loadRoom(created.body.code)!;
    expect(row.state).not.toContain(created.body.token);
  });
});

describe("TST-087 a room is reclaimed after the held window (REQ-016 AC3, REQ-106, RVW-700/746)", () => {
  it("TST-087 a room older than the TTL is swept on the next create; one inside the window survives", () => {
    let clock = "2026-12-11T00:00:00.000Z";
    const ttlService = createRoomService({ store, now: () => clock, ttlMs: 30 * 60 * 1000 });
    const first = ttlService.createRoom();
    expect(ttlService.getRoom(first.code)).not.toBeNull();

    // 29 minutes later a new room is created — `first` is still inside the window.
    clock = new Date(Date.parse("2026-12-11T00:00:00.000Z") + 29 * 60 * 1000).toISOString();
    const second = ttlService.createRoom();
    expect(ttlService.getRoom(first.code)).not.toBeNull();

    // 31 minutes after `first`: the next create sweeps it; `second` is still inside the window.
    clock = new Date(Date.parse("2026-12-11T00:00:00.000Z") + 31 * 60 * 1000).toISOString();
    ttlService.createRoom();
    expect(ttlService.getRoom(first.code)).toBeNull();
    expect(ttlService.getRoom(second.code)).not.toBeNull();
  });

  it("TST-087 an active match remains recoverable after the waiting-room TTL", () => {
    let clock = "2026-12-11T00:00:00.000Z";
    const ttlService = createRoomService({ store, now: () => clock, ttlMs: 30 * 60 * 1000 });
    // A one-human match cannot finish without that player, but it must not expire during inactivity.
    const solo = ttlService.createRoom({ playerCount: 2, bots: 1 });
    const soloState = ttlService.getRoom(solo.code)!;
    expect(ttlService.setSeatOrder(solo.code, solo.hostToken, soloState.seats.map((seat) => seat.seatId))).toBe("ok");
    expect(ttlService.startRoom(solo.code, solo.hostToken)).toBe("ok");
    expect(ttlService.getRoom(solo.code)!.status).toBe("active");

    clock = new Date(Date.parse("2026-12-11T00:00:00.000Z") + 31 * 60 * 1000).toISOString();
    ttlService.createRoom();
    expect(ttlService.getRoom(solo.code)).not.toBeNull();
  });
});

describe("RVW-703/722 the create / join / stream surface is bounded (DoS guards)", () => {
  it("RVW-703 the total-room cap rejects further creates with 503", async () => {
    const capped = createRoomService({ store, maxRooms: 1 });
    const app = createApp({ clientDir: null, online: capped });
    const first = await request(app).post("/api/online/rooms").send({});
    expect(first.status).toBe(201);
    const second = await request(app).post("/api/online/rooms").send({});
    expect(second.status).toBe(503);
  });

  it("RVW-703 a per-IP token bucket answers 429 once the bucket is exhausted", async () => {
    const app = createApp({
      clientDir: null,
      online: service,
      onlineLimits: { rateLimit: { capacity: 2, refillPerSecond: 0 } },
    });
    expect((await request(app).post("/api/online/rooms").send({})).status).toBe(201);
    expect((await request(app).post("/api/online/rooms").send({})).status).toBe(201);
    expect((await request(app).post("/api/online/rooms").send({})).status).toBe(429);
  });

  it("RVW-722 a second live stream beyond the per-room cap is refused with 503", async () => {
    const capped = createApp({
      clientDir: null,
      online: service,
      onlineLimits: { maxSsePerRoom: 1 },
    });
    const created = await request(capped).post("/api/online/rooms").send({});
    const admitted = await admitPlayer(capped, created.body.code, created.body.hostToken);
    await startRoom(capped, created.body.code, created.body.hostToken);
    expect(admitted.seat).toBe("Player2");
    const code: string = created.body.code;
    const cappedServer = await new Promise<Server>((resolve) => {
      const s = capped.listen(0, "127.0.0.1", () => resolve(s));
    });
    const cappedBase = `http://127.0.0.1:${(cappedServer.address() as AddressInfo).port}`;
    try {
      const first = await openSse(code, created.body.token, cappedBase);
      await first.next(); // the stream is live and counted
      const refused = await rawStatus(
        `${cappedBase}/api/online/rooms/${code}/events?token=${encodeURIComponent(created.body.token)}`,
      );
      expect(refused).toBe(503);
      first.close();
    } finally {
      cappedServer.closeAllConnections();
      await new Promise<void>((resolve) => cappedServer.close(() => resolve()));
    }
  });
});

describe("RVW-723/724/725 the online responses carry the private / hardened baseline", () => {
  it("RVW-724 create, join and poll are no-store with nosniff and no framework banner", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    expect(created.headers["cache-control"]).toBe("no-store");
    expect(created.headers["x-content-type-options"]).toBe("nosniff");
    expect(created.headers["x-frame-options"]).toBe("DENY");
    expect(created.headers["referrer-policy"]).toBe("no-referrer");
    expect(created.headers["x-powered-by"]).toBeUndefined();

    const joined = await request(app).post(`/api/online/rooms/${created.body.code}/join`).send({});
    expect(joined.headers["cache-control"]).toBe("no-store");

    const poll = await request(app)
      .get(`/api/online/rooms/${created.body.code}`)
      .query({ token: created.body.token });
    expect(poll.headers["cache-control"]).toBe("no-store");
  });

  it("RVW-725 a cross-origin Origin on a state-changing route is refused (403); same-origin passes", async () => {
    const app = createApp({ clientDir: null, online: service });
    const cross = await request(app)
      .post("/api/online/rooms")
      .set("Host", "game.test")
      .set("Origin", "https://evil.example")
      .send({});
    expect(cross.status).toBe(403);

    const same = await request(app)
      .post("/api/online/rooms")
      .set("Host", "game.test")
      .set("Origin", "http://game.test")
      .send({});
    expect(same.status).toBe(201);
  });

  it("TASK-040 a cross-site Sec-Fetch-Site is refused on a state-changing route (403); same-origin passes", async () => {
    const app = createApp({ clientDir: null, online: service });
    const cross = await request(app)
      .post("/api/online/rooms")
      .set("Sec-Fetch-Site", "cross-site")
      .send({});
    expect(cross.status).toBe(403);

    const same = await request(app)
      .post("/api/online/rooms")
      .set("Sec-Fetch-Site", "same-origin")
      .send({});
    expect(same.status).toBe(201);
  });

  it("TASK-040 the intent (play/bid) surface has its own per-IP token bucket → 429", async () => {
    const app = createApp({
      clientDir: null,
      online: service,
      onlineLimits: { intentRateLimit: { capacity: 1, refillPerSecond: 0 } },
    });
    const created = await createRoom(app, { playerCount: 2, bots: 1 });
    const code: string = created.body.code;
    const token: string = created.body.token;
    await startRoom(app, code, created.body.hostToken);
    // the first intent passes the limiter (the invalid bid is rejected by the engine, 400)
    const first = await request(app)
      .post(`/api/online/rooms/${code}/bid`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: -1 });
    expect(first.status).toBe(400);
    // the second intent is refused by the exhausted intent bucket
    const second = await request(app)
      .post(`/api/online/rooms/${code}/bid`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: -1 });
    expect(second.status).toBe(429);
  });

  it("RVW-702 a play intent accepts the bearer token in an Authorization header (no body token)", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app, { playerCount: 2, bots: 1 });
    const code: string = created.body.code;
    const token: string = created.body.token;
    await startRoom(app, code, created.body.hostToken);

    const view = (await request(app).get(`/api/online/rooms/${code}`).query({ token })).body as Projection;
    // The header carries the token; the body does NOT (the hardened client transport).
    const session = view.session!;
    const response =
      session.legalBids.length > 0
        ? await request(app)
            .post(`/api/online/rooms/${code}/bid`)
            .set("Authorization", `Bearer ${token}`)
            .send({ amount: session.legalBids[0] })
        : await request(app)
            .post(`/api/online/rooms/${code}/play`)
            .set("Authorization", `Bearer ${token}`)
            .send({ card: session.hand[0] });
    expect(response.status, JSON.stringify(response.body)).toBe(200);
  });
});

// RVW-951: a WIRE-LEVEL (SSE-frame) assertion alongside the in-process TST-112 — the blind
// reveal is scoped on the network path too: an SSE frame delivered OUTSIDE the blind bidding
// window carries NO opponent card (REQ-016 AC5 / DES-030 / DEC-041).
describe("RVW-951 the SSE wire carries no opponent card outside the blind window", () => {
  it("RVW-951 a reconnected stream outside the bidding window leaks no opponent hand card", async () => {
    const app = createApp({ clientDir: null, online: service });
    const created = await createRoom(app);
    const joined = await admitPlayer(app, created.body.code, created.body.hostToken);
    await startRoom(app, created.body.code, created.body.hostToken);
    const code: string = created.body.code;
    const tokens: Record<string, string> = {
      Player1: created.body.token,
      Player2: joined.token,
    };

    // During the blind window (round 1, bidding) the stream is live.
    const p1 = await openSse(code, tokens.Player1!);
    const p2 = await openSse(code, tokens.Player2!);
    const first = await p1.next();
    await p2.next();
    expect(first.session!.phase).toBe("bidding"); // round 1 opens blind

    // Finish round-1 bidding over HTTP (the sanctioned blind window); no card is played yet.
    let guard = 0;
    while (
      (service.getRoom(code)!.session!.phase === "bidding" ||
        service.getRoom(code)!.session!.phase === "roundOver") &&
      guard++ < 10
    ) {
      const actor = service.getRoom(code)!.session!.actor!;
      const amount = service.project(code, actor)!.session!.legalBids[0]!;
      const response = await request(app)
        .post(`/api/online/rooms/${code}/bid`)
        .send({ token: tokens[actor]!, amount });
      expect(response.status, JSON.stringify(response.body)).toBe(200);
    }
    expect(service.getRoom(code)!.session!.phase).not.toBe("bidding");
    expect(service.getRoom(code)!.session!.trick).toBeNull(); // no card played yet -> hand intact

    // Reconnect: the FIRST frame is the post-bidding state, OUTSIDE the blind window.
    const after = await openSse(code, tokens.Player1!);
    const view = await after.next();
    expect(view.session!.blindReveal).toBeUndefined();
    const leaked = collectCards(view).map(cardKey);
    for (const card of service.getRoom(code)!.session!.hands.Player2!) {
      expect(leaked, `opponent card ${cardKey(card)} leaked over SSE`).not.toContain(cardKey(card));
    }
  });
});
