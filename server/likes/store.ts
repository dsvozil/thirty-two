// The "Leave a like" store (DES-035 / REQ-021 / REQ-108 / DEC-045).
//
// The app's first PERSISTENT user data: a single JSON file on the server's mounted volume
// (`LIKES_FILE`; default `/data/likes.json` in production, `data/likes.json` locally). The file
// holds an array of `{ name, hearts, date }` — newest LAST — and keeps at most the last 60.
//
// Three invariants, all pinned by TST-123:
//   · FAIL CLOSED — a missing, truncated or corrupt file reads as `[]` and NEVER throws; a boot
//     never creates or truncates the file (RVW-966/969). RVW-1035: an `addLike` write failure
//     ALSO fails closed — memory is committed only AFTER a successful persist, so a GET never
//     serves an entry a restart would lose;
//   · SERVE FROM MEMORY — the set is loaded once at boot, so a read never hits the disk (RVW-967);
//   · ATOMIC + SERIALISED WRITES — `JSON.stringify` to a SAME-DIRECTORY `${file}.tmp`, then
//     `rename`, mode 0600, so a concurrent write can never leave a partial file (RVW-966/967).
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/** A heart rating: 1, 2 or 3 (REQ-021 AC1/AC4). */
export type Hearts = 1 | 2 | 3;

/** One guestbook entry. `date` is SERVER-set (ISO-8601 UTC) so a client cannot forge it. */
export interface Like {
  readonly name: string;
  readonly hearts: Hearts;
  readonly date: string;
}

/** The store keeps at most this many entries (REQ-021 AC3). */
export const MAX_LIKES = 60;
/** GET /api/likes serves at most the last this many (REQ-021 AC3). */
export const RECENT_LIKES = 10;

/** The default JSON file: the mounted volume in production, a local `data/` dir otherwise. */
export const DEFAULT_LIKES_FILE =
  process.env.LIKES_FILE ??
  (process.env.NODE_ENV === "production" ? "/data/likes.json" : "data/likes.json");

/** The store's surface (a factory seam so a test can inject a temp path). */
export interface LikesStore {
  readonly filePath: string;
  /** The full retained set, oldest first (a copy — the in-memory array is never handed out). */
  readLikes(): Like[];
  /** The last `n` entries, NEWEST first (ordering ties break by insertion order). */
  recentLikes(n: number): Like[];
  /**
   * Append one entry (server-set date) and flush to disk; returns the created entry.
   * RVW-1035: THROWS if the flush fails, leaving the in-memory set unchanged (fail-closed) — the
   * caller bounds the failure to a JSON 5xx.
   */
  addLike(input: { name: string; hearts: Hearts }): Like;
}

/** Strict heart check — only the integers 1, 2 or 3. */
function isHearts(value: unknown): value is Hearts {
  return value === 1 || value === 2 || value === 3;
}

/** Keep only well-formed entries (a partially-corrupt file degrades to what is valid). */
function sanitizeLoaded(raw: unknown): Like[] {
  if (!Array.isArray(raw)) return [];
  const out: Like[] = [];
  for (const entry of raw) {
    if (entry === null || typeof entry !== "object") continue;
    const { name, hearts, date } = entry as { name?: unknown; hearts?: unknown; date?: unknown };
    if (typeof name !== "string" || !isHearts(hearts) || typeof date !== "string") continue;
    out.push({ name, hearts, date });
  }
  return out.slice(-MAX_LIKES);
}

/** Open (or lazily create) the likes store backed by `filePath`. */
export function createLikesStore(filePath: string = DEFAULT_LIKES_FILE): LikesStore {
  // The boot read is the ONLY disk read; a failure fails closed to [] and writes nothing
  // (RVW-966/969). The file is never created or truncated here.
  const likes: Like[] = (() => {
    try {
      if (!existsSync(filePath)) return [];
      return sanitizeLoaded(JSON.parse(readFileSync(filePath, "utf8")));
    } catch {
      return [];
    }
  })();

  function persist(entries: readonly Like[]): void {
    // A same-directory temp so `rename` cannot fail with EXDEV (RVW-966); mode 0600 because the
    // file may hold self-supplied names.
    mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
    const tmp = `${filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(entries), { mode: 0o600 });
    chmodSync(tmp, 0o600); // ensure 0600 even if a stale temp already existed
    renameSync(tmp, filePath);
  }

  return {
    filePath,
    readLikes() {
      return likes.map((like) => ({ ...like }));
    },
    recentLikes(n) {
      const count = Math.max(0, Math.floor(n));
      return likes
        .slice(Math.max(0, likes.length - count))
        .reverse()
        .map((like) => ({ ...like }));
    },
    addLike({ name, hearts }) {
      const like: Like = { name, hearts, date: new Date().toISOString() };
      // RVW-1035 (FAIL-CLOSED): build the PROSPECTIVE set, persist it FIRST, and only then commit
      // it to memory. If the write throws (read-only / full volume), the in-memory set is LEFT
      // UNCHANGED — no entry a GET would serve but a restart would lose — and the error
      // propagates so the router answers a bounded JSON 5xx (never an unhandled HTML 500).
      const next = [...likes, like];
      if (next.length > MAX_LIKES) next.splice(0, next.length - MAX_LIKES);
      persist(next); // synchronous → serialised: no interleaving, so no entry is lost or torn
      likes.length = 0;
      likes.push(...next);
      return { ...like };
    },
  };
}
