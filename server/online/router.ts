// The online HTTP + SSE skin (TASK-028 / DES-018). A thin express Router over the room
// service (`room.ts`): it parses the request, delegates to the service (which runs the engine
// and persists the room), and serialises each client ONLY its own projection (DES-019).
//
// Endpoints:
//   POST /api/online/rooms                  create a room → { code, token, seat }
//   POST /api/online/rooms/:code/join       seat a second player → { token, seat }
//   GET  /api/online/rooms/:code/events     SSE — push this player's filtered view (REQ-016 AC2)
//   GET  /api/online/rooms/:code            the current projection (reconnect poll, REQ-016 AC3)
//   POST /api/online/rooms/:code/play       play a card { token, card } (engine-validated)
//   POST /api/online/rooms/:code/bid        place a bid  { token, amount } (engine-validated)
//
// This module declares express routes; `app.ts` only MOUNTS it (so the static host stays a
// route-free file — TST-057). The rule engine is never re-implemented here: intents go
// through `room.ts`, which calls `src/game/` (TST-085).
import express, { type Response, type Router } from "express";
import type { Card, Rank, Suit } from "../../src/game/index.js";
import { type RoomService } from "./room.js";

const SUITS: readonly Suit[] = ["H", "D", "S", "C"];

/** Parse a card from an untrusted request body, or `null` when it is not a well-formed card. */
function parseCard(body: unknown): Card | null {
  if (typeof body !== "object" || body === null) return null;
  const { suit, rank } = body as { suit?: unknown; rank?: unknown };
  if (typeof suit !== "string" || !SUITS.includes(suit as Suit)) return null;
  if (typeof rank !== "number" || !Number.isInteger(rank) || rank < 7 || rank > 14) return null;
  return { suit: suit as Suit, rank: rank as Rank };
}

/** A code is an uppercase base32 string; reject anything else before hitting the store. */
function validCode(code: unknown): code is string {
  return typeof code === "string" && /^[A-Z2-9]{4,32}$/.test(code);
}

export interface OnlineRouterOptions {
  /** The room service (owns the engine + store). */
  readonly service: RoomService;
  /** SSE keep-alive interval in ms (default 15000). */
  readonly heartbeatMs?: number;
}

/** Build the online router (mounted by `app.ts` at `/api/online`). */
export function createOnlineRouter({ service, heartbeatMs = 15_000 }: OnlineRouterOptions): Router {
  const router = express.Router();
  router.use(express.json());

  router.post("/rooms", (req, res) => {
    const body = (req.body ?? {}) as { playerCount?: unknown; bots?: unknown };
    const playerCount = typeof body.playerCount === "number" ? body.playerCount : undefined;
    const bots = typeof body.bots === "number" ? body.bots : undefined;
    const created = service.createRoom({ playerCount, bots });
    res.status(201).json(created);
  });

  router.post("/rooms/:code/join", (req, res) => {
    const code = req.params.code;
    if (!validCode(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const joined = service.joinRoom(code);
    if (joined === "not-found") {
      res.status(404).json({ error: "room not found" });
      return;
    }
    if (joined === "full") {
      res.status(409).json({ error: "room is full" });
      return;
    }
    res.json(joined);
  });

  router.get("/rooms/:code", (req, res) => {
    const code = req.params.code;
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const auth = validCode(code) ? service.authenticate(code, token) : null;
    if (auth === null) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.json(service.project(code, auth.seat));
  });

  // Server-Sent Events: one long-lived stream per client, each carrying ONLY that player's
  // projection (DES-019). A dropped stream can simply be re-opened with the same token.
  router.get("/rooms/:code/events", (req, res: Response) => {
    const code = req.params.code;
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const auth = validCode(code) ? service.authenticate(code, token) : null;
    if (auth === null) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const seat = auth.seat;
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 1000\n\n");

    const push = (): void => {
      const projection = service.project(code, seat);
      if (projection !== null) res.write(`event: state\ndata: ${JSON.stringify(projection)}\n\n`);
    };
    push(); // the initial state, so a fresh client renders immediately

    const unsubscribe = service.subscribe(code, push);
    const heartbeat = setInterval(() => res.write(": ping\n\n"), heartbeatMs);
    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  router.post("/rooms/:code/play", (req, res) => {
    const code = req.params.code;
    const body = (req.body ?? {}) as { token?: unknown; card?: unknown };
    const token = typeof body.token === "string" ? body.token : "";
    const card = parseCard(body.card);
    if (!validCode(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    if (card === null) {
      res.status(400).json({ error: "invalid card" });
      return;
    }
    respondIntent(service.play(code, token, card), res);
  });

  router.post("/rooms/:code/bid", (req, res) => {
    const code = req.params.code;
    const body = (req.body ?? {}) as { token?: unknown; amount?: unknown };
    const token = typeof body.token === "string" ? body.token : "";
    if (!validCode(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    if (typeof body.amount !== "number" || !Number.isInteger(body.amount)) {
      res.status(400).json({ error: "invalid bid" });
      return;
    }
    respondIntent(service.bid(code, token, body.amount), res);
  });

  return router;
}

/** Serialise an intent outcome: 200 on success, else the transport status + reason. */
function respondIntent(
  outcome: ReturnType<RoomService["play"]>,
  res: Response,
): void {
  if (outcome.ok) {
    res.json({ ok: true });
    return;
  }
  res.status(outcome.status).json({ error: outcome.reason });
}
