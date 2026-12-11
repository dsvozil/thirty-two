// The public "Leave a like" endpoint (DES-036 / REQ-021 / REQ-108 / DEC-046).
//
//   GET  /api/likes   → { likes: Like[] }   the LAST 10, newest first (from memory — RVW-967)
//   POST /api/likes   → 201 { like }        | 400 { error } invalid | 413 body > 4 KB
//                                           | 403 cross-origin | 429 rate limit
//
// The app's first PUBLIC, unauthenticated write surface, so every defence named in DES-036 is
// applied here, in order: the shared same-origin guard (`requireSameOrigin`, RVW-963); a 4 KB
// JSON body cap mounted BEFORE the routes (RVW-964); the per-IP token bucket (RVW-967, consumed
// BEFORE validation so the 400 path is rate-limited too — RVW-1039); server-authoritative
// validation with the entry built EXPLICITLY (never a spread of the body — RVW-965); and C0/C1 +
// bidi stripping and whitespace collapsing with the posted value never logged (RVW-970). The
// `TRUST_PROXY` env (default `false`) makes the bucket a real per-client-IP one BEHIND a declared
// proxy — see `app.ts` (RVW-1019/1040).
import express, { type NextFunction, type Request, type Response, type Router } from "express";
import { requireSameOrigin } from "../http/origin.js";
import { RECENT_LIKES, type Hearts, type LikesStore } from "./store.js";

/** The write bucket: <= 5 writes per IP per minute (RVW-967) → 429. */
export const DEFAULT_WRITE_CAPACITY = 5;
export const DEFAULT_WRITE_REFILL_PER_SEC = 5 / 60;
/** A read-appropriate bucket for GET (RVW-967) — generous, but bounded. */
export const DEFAULT_READ_CAPACITY = 60;
export const DEFAULT_READ_REFILL_PER_SEC = 1;

/** A long a name may be, after trimming (REQ-021 AC4). */
const MAX_NAME_LENGTH = 40;

/**
 * C0/C1 control characters, zero-width / bidi-format characters, line/paragraph separators and
 * the BOM. Stripped from the name BEFORE whitespace collapsing (RVW-970) so a bidi override or a
 * control code cannot smuggle a visual spoof into the guestbook.
 */
const CONTROL_AND_BIDI =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export interface LikesRouterLimits {
  /** POST /api/likes per-IP token bucket (defaults to 5 / minute). */
  readonly writeLimit?: { readonly capacity: number; readonly refillPerSecond: number };
  /** GET /api/likes per-IP token bucket (a read-appropriate default). */
  readonly readLimit?: { readonly capacity: number; readonly refillPerSecond: number };
}

export interface LikesRouterOptions extends LikesRouterLimits {
  /** The JSON-file store (owns the atomic write + the last-60 retention). */
  readonly store: LikesStore;
}

/** Read a positive number from the environment, falling back when unset or malformed. */
function envNumber(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** A per-IP token bucket — tiny, in-process, bounded (the same shape the online router uses). */
function createRateLimiter(capacity: number, refillPerSecond: number): (key: string) => boolean {
  const buckets = new Map<string, { tokens: number; updatedMs: number }>();
  const MAX_BUCKETS = 10_000;
  return (key) => {
    const nowMs = Date.now();
    if (buckets.size >= MAX_BUCKETS && !buckets.has(key)) {
      const oldest = [...buckets.entries()].sort((a, b) => a[1].updatedMs - b[1].updatedMs);
      for (let i = 0; i < Math.ceil(oldest.length / 2); i++) buckets.delete(oldest[i][0]);
    }
    const bucket = buckets.get(key) ?? { tokens: capacity, updatedMs: nowMs };
    const elapsedSeconds = Math.max(0, nowMs - bucket.updatedMs) / 1000;
    bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSeconds * refillPerSecond);
    bucket.updatedMs = nowMs;
    if (bucket.tokens < 1) {
      buckets.set(key, bucket);
      return false;
    }
    bucket.tokens -= 1;
    buckets.set(key, bucket);
    return true;
  };
}

/**
 * Normalise a submitted name: strip C0/C1 + bidi-format chars, collapse internal whitespace,
 * trim. Returns `null` unless the result is 1..40 characters (REQ-021 AC4). Non-strings and
 * names of only stripped characters are rejected.
 */
function normalizeName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const collapsed = raw.replace(CONTROL_AND_BIDI, "").replace(/\s+/g, " ").trim();
  if (collapsed.length < 1 || collapsed.length > MAX_NAME_LENGTH) return null;
  return collapsed;
}

/** Parse a strict heart rating from an untrusted body: only the integers 1, 2 or 3. */
function parseHearts(raw: unknown): Hearts | null {
  return raw === 1 || raw === 2 || raw === 3 ? raw : null;
}

/** Build the likes router (mounted by `app.ts` at `/api/likes`). */
export function createLikesRouter({ store, ...limits }: LikesRouterOptions): Router {
  const writeAllow = createRateLimiter(
    limits.writeLimit?.capacity ??
      envNumber(process.env.LIKES_WRITE_CAPACITY, DEFAULT_WRITE_CAPACITY),
    limits.writeLimit?.refillPerSecond ??
      envNumber(process.env.LIKES_WRITE_REFILL_PER_SEC, DEFAULT_WRITE_REFILL_PER_SEC),
  );
  const readAllow = createRateLimiter(
    limits.readLimit?.capacity ?? envNumber(process.env.LIKES_READ_CAPACITY, DEFAULT_READ_CAPACITY),
    limits.readLimit?.refillPerSecond ??
      envNumber(process.env.LIKES_READ_REFILL_PER_SEC, DEFAULT_READ_REFILL_PER_SEC),
  );

  const router = express.Router();

  // The bodies are public but must never be cached by a proxy (a write result / the list).
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });

  // The 4 KB JSON body cap, BEFORE the routes (RVW-964): an oversize body never reaches a
  // handler and is mapped to a JSON 413 by the error middleware below (never a client-side
  // Content-Length check).
  router.use(express.json({ limit: "4kb", type: "application/json" }));

  router.get("/", (req: Request, res: Response) => {
    if (!readAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many requests — try again shortly" });
      return;
    }
    // Served from the in-memory array (RVW-967) — the read never touches the disk.
    res.json({ likes: store.recentLikes(RECENT_LIKES) });
  });

  router.post("/", requireSameOrigin, (req: Request, res: Response) => {
    // RVW-1039: consume the per-IP write bucket BEFORE validation, so the 400 path (a flood of
    // invalid payloads) is rate-limited too — while a rejected payload still STORES NOTHING. The
    // bucket bounds the request RATE, not the stored writes (a valid submission past the bound is
    // a 429 that stores nothing; REQ-108).
    if (!writeAllow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "too many likes — try again in a minute" });
      return;
    }
    const body = (req.body ?? {}) as { name?: unknown; hearts?: unknown };
    const name = normalizeName(body.name);
    if (name === null) {
      res.status(400).json({ error: "invalid name (required, 1-40 characters)" });
      return;
    }
    const hearts = parseHearts(body.hearts);
    if (hearts === null) {
      res.status(400).json({ error: "invalid hearts (must be 1, 2 or 3)" });
      return;
    }
    // The entry is constructed EXPLICITLY — never `{ ...req.body }` (RVW-965): extra keys are
    // ignored and the date is server-set. The submitted name is never logged (RVW-970).
    // RVW-1035 / RVW-1020: a store write failure is bounded to a machine-readable JSON 503 —
    // never an unhandled HTML 500 — and the store stays fail-closed (memory unchanged).
    let like;
    try {
      like = store.addLike({ name, hearts });
    } catch {
      res.status(503).json({ error: "could not save your like — try again shortly" });
      return;
    }
    res.status(201).json({ like });
  });

  // Map body-parser's oversize error to a machine-readable JSON 413 (RVW-964); anything else
  // continues to the app's default handler.
  router.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      typeof error === "object" &&
      error !== null &&
      (error as { type?: unknown }).type === "entity.too.large"
    ) {
      res.status(413).json({ error: "request body too large (max 4 KB)" });
      return;
    }
    next(error);
  });

  return router;
}
