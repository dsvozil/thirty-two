// The online HTTP + SSE skin (TASK-028 / DES-018). A thin express Router over the room
// service (`room.ts`): it parses the request, delegates to the service (which runs the engine
// and persists the room), and serialises each client ONLY its own projection (DES-019).
//
// Endpoints:
//   POST /api/online/rooms                  create a room → { code, token, seat }
//   GET  /api/online/rooms                  public, credential-free room directory
//   POST /api/online/rooms/:code/join       request admission → { requestId, token }
//   POST /api/online/rooms/:code/rejoin     request host approval to reclaim a seat
//   GET  /api/online/rooms/:code/host       host-only room management projection
//   POST /api/online/rooms/:code/host/*     host admission, order, start and close controls
//   GET  /api/online/rooms/:code/events     SSE — push this player's filtered view (REQ-016 AC2)
//   GET  /api/online/rooms/:code            the current projection (reconnect poll, REQ-016 AC3)
//   POST /api/online/rooms/:code/play       play a card { card } [+ bearer token] (engine-validated)
//   POST /api/online/rooms/:code/bid        place a bid  { amount } [+ bearer token] (engine-validated)
//
// This module declares express routes; `app.ts` only MOUNTS it (so the static host stays a
// route-free file — TST-057). The rule engine is never re-implemented here: intents go
// through `room.ts`, which calls `src/game/` (TST-085).
//
// --- Bounds (RVW-703/722) — the numbers are documented and every one is env-overridable ---
//   ONLINE_MAX_ROOMS            max rooms stored at once (default 500)      → create → 503
//   ONLINE_MAX_SSE_PER_ROOM     max live SSE streams per room (default 8)   → /events → 503
//   ONLINE_RATE_CAPACITY        POST /rooms + /join token bucket (default 60)
//   ONLINE_RATE_REFILL_PER_SEC  bucket refill rate (default 1/s)            → exceeded → 429
//   ONLINE_INTENT_RATE_CAPACITY       POST /play + /bid token bucket (default 600; TASK-040)
//   ONLINE_INTENT_RATE_REFILL_PER_SEC intent-bucket refill rate (default 10/s; TASK-040)
// The room cap is enforced in the service (it owns the store); the SSE cap and the per-IP
// token bucket live here (pure HTTP concerns). No bound is silent: each answers a status.
import express, { type NextFunction, type Request, type Response, type Router } from "express";
import type { Card, Rank, Suit } from "../../src/game/index.js";
import { requireSameOrigin } from "../http/origin.js";
import { createRateLimiter, envNumber } from "../http/rate-limit.js";
import {
  ROOM_CODE_PATTERN,
  RoomCapacityError,
  normalizeRoomCode,
  project,
  type RoomService,
  type RoomState,
} from "./room.js";

const SUITS: readonly Suit[] = ["H", "D", "S", "C"];
const MAX_DISPLAY_NAME_LENGTH = 20;

function parseDisplayName(
  value: unknown,
): { readonly valid: true; readonly name?: string } | { readonly valid: false } {
  if (value === undefined) return { valid: true };
  if (typeof value !== "string") return { valid: false };
  const name = value.trim();
  if (name.length > MAX_DISPLAY_NAME_LENGTH) return { valid: false };
  return name === "" ? { valid: true } : { valid: true, name };
}

/** Default live SSE streams allowed per room (RVW-722) — override with ONLINE_MAX_SSE_PER_ROOM. */
export const DEFAULT_MAX_SSE_PER_ROOM = 8;
/** Default POST /rooms + /join token-bucket capacity, per client IP (RVW-703). */
export const DEFAULT_RATE_CAPACITY = 60;
/** Default token-bucket refill, tokens per second, per client IP. */
export const DEFAULT_RATE_REFILL_PER_SEC = 1;
/** Default intent (play/bid) token-bucket capacity, per client IP (TASK-040) — generous for play. */
export const DEFAULT_INTENT_RATE_CAPACITY = 600;
/** Default intent-bucket refill, tokens per second (TASK-040). */
export const DEFAULT_INTENT_RATE_REFILL_PER_SEC = 10;

/** Parse a card from an untrusted request body, or `null` when it is not a well-formed card. */
function parseCard(body: unknown): Card | null {
  if (typeof body !== "object" || body === null) return null;
  const { suit, rank } = body as { suit?: unknown; rank?: unknown };
  if (typeof suit !== "string" || !SUITS.includes(suit as Suit)) return null;
  if (typeof rank !== "number" || !Number.isInteger(rank) || rank < 7 || rank > 14) return null;
  return { suit: suit as Suit, rank: rank as Rank };
}

/**
 * The intent token (RVW-702/720): prefer the `Authorization: Bearer` header — it does not
 * land in access logs, browser history or Referer, unlike the SSE query token. The body
 * `token` stays as a fallback so a pre-existing client keeps working. (SSE itself must keep
 * the query token: `EventSource` cannot set headers — see the note on the /events route.)
 */
function intentToken(req: Request): string {
  const header = req.get("authorization");
  if (header !== undefined) {
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (match !== null) return match[1]!.trim();
  }
  const body = (req.body ?? {}) as { token?: unknown };
  return typeof body.token === "string" ? body.token : "";
}

function bearerToken(req: Request): string {
  const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") ?? "");
  return match?.[1]?.trim() ?? "";
}

function routeParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export interface OnlineRouterLimits {
  /** Live SSE streams allowed per room; defaults to ONLINE_MAX_SSE_PER_ROOM or 8. */
  readonly maxSsePerRoom?: number;
  /** The POST /rooms + /join per-IP token bucket. */
  readonly rateLimit?: { readonly capacity: number; readonly refillPerSecond: number };
  /** The POST /play + /bid per-IP token bucket (TASK-040) — defaults to 600 / 10 per second. */
  readonly intentRateLimit?: { readonly capacity: number; readonly refillPerSecond: number };
}

export interface OnlineRouterOptions extends OnlineRouterLimits {
  /** The room service (owns the engine + store). */
  readonly service: RoomService;
  /** SSE keep-alive interval in ms (default 15000). */
  readonly heartbeatMs?: number;
}

/** Build the online router (mounted by `app.ts` at `/api/online`). */
export function createOnlineRouter({ service, heartbeatMs = 15_000, ...limits }: OnlineRouterOptions): Router {
  const maxSsePerRoom =
    limits.maxSsePerRoom ?? envNumber(process.env.ONLINE_MAX_SSE_PER_ROOM, DEFAULT_MAX_SSE_PER_ROOM);
  const rateCapacity =
    limits.rateLimit?.capacity ?? envNumber(process.env.ONLINE_RATE_CAPACITY, DEFAULT_RATE_CAPACITY);
  const rateRefill =
    limits.rateLimit?.refillPerSecond ??
    envNumber(process.env.ONLINE_RATE_REFILL_PER_SEC, DEFAULT_RATE_REFILL_PER_SEC);
  const rateAllow = createRateLimiter(rateCapacity, rateRefill);
  const intentCapacity =
    limits.intentRateLimit?.capacity ??
    envNumber(process.env.ONLINE_INTENT_RATE_CAPACITY, DEFAULT_INTENT_RATE_CAPACITY);
  const intentRefill =
    limits.intentRateLimit?.refillPerSecond ??
    envNumber(process.env.ONLINE_INTENT_RATE_REFILL_PER_SEC, DEFAULT_INTENT_RATE_REFILL_PER_SEC);
  const intentAllow = createRateLimiter(intentCapacity, intentRefill);
  /** Live SSE stream count per room (RVW-722). */
  const sseCount = new Map<string, number>();

  const router = express.Router();

  // Baseline security headers on EVERY online response (RVW-723/724/725): the bodies are
  // private per-seat projections, so nothing may be stored by a cache, framed, or leaked as a
  // referrer. (app.ts adds the non-caching ones globally; this layers `no-store` on the API.)
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  router.use(express.json());

  // Cross-origin state changes are refused (RVW-725, RVW-963): `requireSameOrigin` is the
  // shared guard (Origin + Sec-Fetch-Site) in `server/http/origin.ts`, reused by the likes
  // router so the two write surfaces cannot drift. Defence in depth here — the intents are
  // already bearer-scoped, so a cross-origin caller would need a seat token regardless.

  // TASK-040: the intent surface (play/bid) has its own per-IP bucket, so a seat token cannot
  // be used to flood the authoritative engine — separate from the create/join bucket above.
  const requireIntentRate = (req: Request, res: Response, next: NextFunction): void => {
    if (intentAllow(req.ip ?? "unknown")) {
      next();
      return;
    }
    res.status(429).json({ error: "too many moves — slow down" });
  };

  router.post("/rooms", requireSameOrigin, (req, res) => {
    if (!rateAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many room requests — try again shortly" });
      return;
    }
    const body = (req.body ?? {}) as { playerCount?: unknown; bots?: unknown; displayName?: unknown };
    const playerCount = typeof body.playerCount === "number" ? body.playerCount : undefined;
    const bots = typeof body.bots === "number" ? body.bots : undefined;
    const displayName = parseDisplayName(body.displayName);
    if (!displayName.valid) {
      res.status(400).json({ error: "display name must be 20 characters or fewer" });
      return;
    }
    try {
      const created = service.createRoom({ playerCount, bots, displayName: displayName.name });
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof RoomCapacityError) {
        res.status(503).json({ error: "the server is at room capacity — try again later" });
        return;
      }
      throw error;
    }
  });

  router.get("/rooms", (req, res) => {
    if (!rateAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many room requests — try again shortly" });
      return;
    }
    res.json(service.listPublicRooms());
  });

  router.post("/rooms/:code/join", requireSameOrigin, (req, res) => {
    if (!rateAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many room requests — try again shortly" });
      return;
    }
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const body = (req.body ?? {}) as { displayName?: unknown };
    const displayName = parseDisplayName(body.displayName);
    if (!displayName.valid) {
      res.status(400).json({ error: "display name must be 20 characters or fewer" });
      return;
    }
    const joined = service.joinRoom(code, displayName.name);
    if (joined === "not-found") {
      res.status(404).json({ error: "room not found" });
      return;
    }
    if (joined === "full") {
      res.status(409).json({ error: "room is full" });
      return;
    }
    if (joined === "closed") {
      res.status(409).json({ error: "this room is no longer accepting new players" });
      return;
    }
    res.status(202).json(joined);
  });

  router.post("/rooms/:code/rejoin", requireSameOrigin, (req, res) => {
    if (!rateAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many room requests — try again shortly" });
      return;
    }
    const code = normalizeRoomCode(req.params.code);
    const body = (req.body ?? {}) as { displayName?: unknown };
    const displayName = parseDisplayName(body.displayName);
    if (!ROOM_CODE_PATTERN.test(code) || !displayName.valid) {
      res.status(400).json({ error: "invalid room code or display name" });
      return;
    }
    const result = service.requestRejoin(code, intentToken(req), displayName.name);
    if (result === "not-found") {
      res.status(404).json({ error: "room not found" });
      return;
    }
    if (result === "unauthorized") {
      res.status(401).json({ error: "the saved seat credential is not valid for this room" });
      return;
    }
    if (result === "closed") {
      res.status(409).json({ error: "this match is finished" });
      return;
    }
    res.status(202).json({ ...result, status: "pending" });
  });

  router.get("/rooms/:code/requests/:requestId", (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const requestId = routeParam(req.params.requestId);
    const status = ROOM_CODE_PATTERN.test(code)
      ? service.getJoinRequest(code, requestId, intentToken(req))
      : null;
    if (status === null) {
      res.status(404).json({ error: "join request not found" });
      return;
    }
    res.json(status);
  });

  router.get("/rooms/:code/host", (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const view = ROOM_CODE_PATTERN.test(code)
      ? service.hostView(code, bearerToken(req))
      : null;
    if (view === null) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.json(view);
  });

  router.post("/rooms/:code/host/requests/:requestId/approve", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const result = service.approveRequest(code, bearerToken(req), routeParam(req.params.requestId));
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "not-found") res.status(404).json({ error: "join request not found" });
    else if (result === "full") res.status(409).json({ error: "no open seat is available" });
    else if (result === "closed") res.status(409).json({ error: "the room no longer accepts new players" });
    else res.json({ ok: true });
  });

  router.post("/rooms/:code/host/requests/:requestId/dismiss", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const result = service.dismissRequest(code, bearerToken(req), routeParam(req.params.requestId));
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "not-found") res.status(404).json({ error: "join request not found" });
    else if (result === "closed") res.status(409).json({ error: "an active player cannot be dismissed from a match" });
    else res.json({ ok: true });
  });

  router.post("/rooms/:code/host/seats/:seatId/dismiss", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const result = service.dismissSeat(code, bearerToken(req), routeParam(req.params.seatId));
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "not-found") res.status(404).json({ error: "player seat not found" });
    else if (result === "closed") res.status(409).json({ error: "seats are locked after the match starts" });
    else res.json({ ok: true });
  });

  router.post("/rooms/:code/host/order", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const body = (req.body ?? {}) as { seatIds?: unknown };
    if (!ROOM_CODE_PATTERN.test(code) || !Array.isArray(body.seatIds) ||
      !body.seatIds.every((seatId) => typeof seatId === "string")) {
      res.status(400).json({ error: "invalid seat order" });
      return;
    }
    const result = service.setSeatOrder(code, bearerToken(req), body.seatIds);
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "closed") res.status(409).json({ error: "seats are locked after the match starts" });
    else if (result === "invalid") res.status(409).json({ error: "the room is not full or the seat order is invalid" });
    else res.json({ ok: true });
  });

  router.post("/rooms/:code/host/start", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const result = service.startRoom(code, bearerToken(req));
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "closed") res.status(409).json({ error: "the match has already started" });
    else if (result === "not-ready") res.status(409).json({ error: "all seats must be filled before starting" });
    else res.json({ ok: true });
  });

  router.post("/rooms/:code/host/close", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    const result = service.closeRoom(code, bearerToken(req));
    if (result === "unauthorized") res.status(401).json({ error: "unauthorized" });
    else if (result === "not-found") res.status(404).json({ error: "room not found" });
    else res.status(204).end();
  });

  router.post("/rooms/:code/heartbeat", requireSameOrigin, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    if (!service.heartbeat(code, intentToken(req))) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.json({ ok: true });
  });

  router.get("/rooms/:code", (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const auth = ROOM_CODE_PATTERN.test(code) ? service.authenticate(code, token) : null;
    if (auth === null) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.json(service.project(code, auth.seat));
  });

  // Server-Sent Events: one long-lived stream per client, each carrying ONLY that player's
  // projection (DES-019). A dropped stream can simply be re-opened with the same token.
  //
  // TOKEN TRANSPORT (RVW-702/720): the bearer token travels in the QUERY STRING here because
  // the browser `EventSource` API cannot set an `Authorization` header. The trade-off — a
  // token is visible to access logs, browser history and Referer — is mitigated by three
  // things: `Referrer-Policy: no-referrer` and `Cache-Control: no-store` on this response,
  // and the fact that the server never logs the query string. A short-lived single-use stream
  // ticket would remove the exposure entirely but is out of scope for this sprint.
  router.get("/rooms/:code/events", (req, res: Response) => {
    const code = normalizeRoomCode(req.params.code);
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const auth = ROOM_CODE_PATTERN.test(code) ? service.authenticate(code, token) : null;
    if (auth === null) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    if ((sseCount.get(code) ?? 0) >= maxSsePerRoom) {
      res.status(503).json({ error: "too many live streams for this room" });
      return;
    }
    sseCount.set(code, (sseCount.get(code) ?? 0) + 1);

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 1000\n\n");

    // The subscription delivers the freshly loaded room ONCE per broadcast (RVW-711); the
    // projection is rebuilt per subscriber from that single authoritative copy.
    let closed = false;
    let unsubscribe = (): void => {};
    const heartbeat = setInterval(() => res.write(": ping\n\n"), heartbeatMs);
    const cleanup = (): void => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
      const live = (sseCount.get(code) ?? 1) - 1;
      if (live <= 0) sseCount.delete(code);
      else sseCount.set(code, live);
    };
    const push = (room: RoomState): void => {
      if (closed) return;
      const current = service.authenticate(code, token);
      if (current === null) {
        res.write("event: revoked\ndata: {\"error\":\"seat access requires host approval\"}\n\n");
        res.end();
        cleanup();
        return;
      }
      res.write(`event: state\ndata: ${JSON.stringify(project(room, current.seat))}\n\n`);
    };
    unsubscribe = service.subscribe(code, push);
    const initial = service.getRoom(code);
    if (initial !== null) push(initial);
    req.on("close", cleanup);
  });

  router.post("/rooms/:code/avatar", requireSameOrigin, requireIntentRate, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const body = (req.body ?? {}) as { avatarId?: unknown };
    if (!ROOM_CODE_PATTERN.test(code) || typeof body.avatarId !== "number" || !Number.isInteger(body.avatarId) || body.avatarId < 0 || body.avatarId > 7) {
      res.status(400).json({ error: "invalid avatar" }); return;
    }
    respondIntent(service.setAvatar(code, intentToken(req), body.avatarId), res);
  });

  router.post("/rooms/:code/play", requireSameOrigin, requireIntentRate, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const body = (req.body ?? {}) as { card?: unknown };
    const token = intentToken(req);
    const card = parseCard(body.card);
    if (!ROOM_CODE_PATTERN.test(code)) {
      res.status(400).json({ error: "invalid room code" });
      return;
    }
    if (card === null) {
      res.status(400).json({ error: "invalid card" });
      return;
    }
    respondIntent(service.play(code, token, card), res);
  });

  router.post("/rooms/:code/bid", requireSameOrigin, requireIntentRate, (req, res) => {
    const code = normalizeRoomCode(req.params.code);
    const body = (req.body ?? {}) as { amount?: unknown };
    const token = intentToken(req);
    if (!ROOM_CODE_PATTERN.test(code)) {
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
