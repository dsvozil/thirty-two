// The online persistence layer (TASK-037 / REQ-106 / DEC-032, DEC-033).
//
// A tiny repository over `node:sqlite` — Node's built-in SQLite (no new dependency, DEC-033).
// It stores each online room as one row (`rooms`), keyed by its unguessable code; the room's
// state (match session + seats) is serialised to TEXT in the `state` column. The RULE ENGINE
// never touches SQL: the engine (`src/game/`) is pure and knows nothing of this module — the
// repository seam is the only place a statement is prepared.
//
// SECURITY: every statement is a prepared statement with BOUND parameters (`?`) — no value is
// ever concatenated into SQL (SQL-injection defence, DES-019). The database path defaults to
// `data/online.db` (override with the `ONLINE_DB` env var), and its directory is created if
// absent so a fresh checkout starts clean.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/** One persisted room row, exactly as stored. */
export interface RoomRow {
  readonly code: string;
  /** The serialised room state (JSON) — the authoritative match + seat table. */
  readonly state: string;
  readonly created_at: string;
  readonly updated_at: string;
}

/**
 * The repository seam the room service uses (TASK-037): a deliberately small surface so the
 * store can be swapped (a file DB in production, `:memory:` in tests) without the online
 * layer or the engine noticing. Every method is synchronous — `node:sqlite` is synchronous.
 */
export interface OnlineStore {
  /** Where the database lives (a path, or `:memory:` for an ephemeral store). */
  readonly path: string;
  /** Insert or update a room by code (`created_at` is preserved on update). */
  saveRoom(code: string, state: string, now: string): void;
  /** Read a room by code, or `null` when it does not exist. */
  loadRoom(code: string): RoomRow | null;
  /** Read every stored room; the service projects only public summary fields. */
  listRooms(): RoomRow[];
  /** True when a room row exists for `code`. */
  roomExists(code: string): boolean;
  /** Delete a room; returns true when a row was removed. */
  deleteRoom(code: string): boolean;
  /** How many room rows are currently stored (the capacity guard — RVW-703). */
  countRooms(): number;
  /**
   * The codes of rooms whose `updated_at` is strictly older than `cutoff` (an ISO 8601
   * instant), oldest first — the reclaim sweep for the bounded hold window (RVW-700/746).
   */
  listStale(cutoff: string): string[];
  /** Close the underlying database handle. */
  close(): void;
}

/** The default database file (override with the `ONLINE_DB` environment variable). */
export const DEFAULT_DB_PATH = "data/online.db";

/**
 * Open (or create) the SQLite store and ensure the schema exists.
 *
 * @param dbPath the database file, or `:memory:` for an ephemeral in-process store. Defaults
 *   to `process.env.ONLINE_DB`, else {@link DEFAULT_DB_PATH}.
 * @returns the repository, bound to prepared statements.
 */
export function openStore(dbPath: string = process.env.ONLINE_DB ?? DEFAULT_DB_PATH): OnlineStore {
  if (dbPath !== ":memory:") {
    // Create the containing directory so a fresh checkout (no `data/`) starts clean.
    mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(
    `CREATE TABLE IF NOT EXISTS rooms (
       code TEXT PRIMARY KEY,
       state TEXT NOT NULL,
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL
     )`,
  );

  // Prepared once, reused — all values bound as parameters (never interpolated).
  const upsert = db.prepare(
    `INSERT INTO rooms (code, state, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`,
  );
  const selectByCode = db.prepare(
    `SELECT code, state, created_at, updated_at FROM rooms WHERE code = ?`,
  );
  const selectAll = db.prepare(
    `SELECT code, state, created_at, updated_at FROM rooms ORDER BY updated_at DESC`,
  );
  const existsByCode = db.prepare(`SELECT 1 AS present FROM rooms WHERE code = ?`);
  const deleteByCode = db.prepare(`DELETE FROM rooms WHERE code = ?`);
  const countAll = db.prepare(`SELECT COUNT(*) AS n FROM rooms`);
  // ISO 8601 UTC instants sort lexicographically, so `<` is a correct time comparison.
  const selectStale = db.prepare(`SELECT code FROM rooms WHERE updated_at < ? ORDER BY updated_at`);

  return {
    path: dbPath,
    saveRoom(code, state, now) {
      upsert.run(code, state, now, now);
    },
    loadRoom(code) {
      const row = selectByCode.get(code);
      if (row === undefined) return null;
      return {
        code: String(row.code),
        state: String(row.state),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
      };
    },
    listRooms() {
      const rows = selectAll.all() as { code: unknown; state: unknown; created_at: unknown; updated_at: unknown }[];
      return rows.map((row) => ({
        code: String(row.code),
        state: String(row.state),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
      }));
    },
    roomExists(code) {
      return existsByCode.get(code) !== undefined;
    },
    deleteRoom(code) {
      return Number(deleteByCode.run(code).changes) > 0;
    },
    countRooms() {
      const row = countAll.get() as { n: unknown } | undefined;
      return row === undefined ? 0 : Number(row.n);
    },
    listStale(cutoff) {
      const rows = selectStale.all(cutoff) as { code: unknown }[];
      return rows.map((row) => String(row.code));
    },
    close() {
      db.close();
    },
  };
}
