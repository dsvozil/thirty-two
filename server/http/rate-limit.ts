// The shared HTTP request-bounding helpers (RVW-1021), extracted from the three copies that had
// drifted into `server/likes/router.ts`, `server/online/router.ts` and `server/online/room.ts`.
//
// Both helpers are pure and in-process:
//   · `envNumber` — read a positive number from the environment, falling back when unset or
//     malformed (so a bad `ONLINE_*` / `LIKES_*` value never zeroes a bound);
//   · `createRateLimiter` — a tiny per-key token bucket with a bounded map, so a flood of
//     distinct keys (IPs) cannot grow it without limit. One shared implementation means the
//     likes write bucket, the create/join bucket and the intent bucket cannot diverge.

/** Read a positive number from the environment, falling back when unset or malformed. */
export function envNumber(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * A per-key (per-IP) token bucket — tiny, in-process, bounded. Returns a `(key) => boolean`
 * that consumes one token for `key`, refilling at `refillPerSecond` up to `capacity`; `false`
 * means the bucket is empty (the caller answers 429).
 *
 * The map is capped at {@link MAX_BUCKETS}: once full, a NEW key evicts the oldest half by
 * last-touch, so a flood of distinct keys cannot grow memory without limit.
 */
export function createRateLimiter(
  capacity: number,
  refillPerSecond: number,
): (key: string) => boolean {
  const buckets = new Map<string, { tokens: number; updatedMs: number }>();
  const MAX_BUCKETS = 10_000;
  return (key) => {
    const nowMs = Date.now();
    if (buckets.size >= MAX_BUCKETS && !buckets.has(key)) {
      // evict the oldest half by last-touch — old keys are the least likely to be re-used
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
