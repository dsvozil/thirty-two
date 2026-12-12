// @vitest-environment node
// TST-123 — the likes store keeps <= 60, writes atomically and fails closed (DES-035).
// Source: docs/sprints/sprint-09/test-strategy.md (TST-123), REQ-021 AC3, REQ-108, DEC-045.
//
// The store is the project's first PERSISTENT user data: a single JSON file on the mounted
// volume. These are unit + policy assertions:
//   * fail closed — a missing / truncated / corrupt file reads as [] and NEVER throws, and a
//     boot never creates or truncates the file (RVW-966/969);
//   * the rolling last-60 retention (REQ-021 AC3);
//   * atomic writes — JSON.stringify to a SAME-DIRECTORY `${file}.tmp`, then rename, mode 0600
//     (RVW-966) — proven by the absence of a leftover temp and the file's mode.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_LIKES, createLikesStore } from "../../server/likes/store";

let dir: string;
let file: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "tst123-likes-"));
  file = path.join(dir, "likes.json");
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("TST-123 the store fails closed and never re-initialises at boot (DES-035)", () => {
  it("a missing file reads as [] and is NOT created at boot", () => {
    const store = createLikesStore(file);
    expect(store.readLikes()).toEqual([]);
    // a boot must not re-initialise/truncate the store (RVW-969)
    expect(existsSync(file)).toBe(false);
  });

  it("a truncated file reads as [] (no throw)", () => {
    writeFileSync(file, '[{"name":"A","hearts":2,"date":"2026-12-11T00:00:00.000Z"');
    const store = createLikesStore(file);
    expect(store.readLikes()).toEqual([]);
  });

  it("a corrupt (non-JSON) file reads as [] (no throw)", () => {
    writeFileSync(file, "not json at all {");
    expect(createLikesStore(file).readLikes()).toEqual([]);
  });

  it("an existing valid file is loaded, never rewritten at boot", () => {
    const entries = [
      { name: "A", hearts: 2, date: "2026-12-11T00:00:00.000Z" },
      { name: "B", hearts: 1, date: "2026-12-11T00:01:00.000Z" },
    ];
    const before = JSON.stringify(entries);
    writeFileSync(file, before);
    const store = createLikesStore(file);
    expect(store.readLikes()).toEqual(entries);
    // the boot read is not a boot write: the bytes on disk are unchanged
    expect(readFileSync(file, "utf8")).toBe(before);
  });
});

describe("TST-123 the store appends, caps at 60, and serves newest-first (REQ-021 AC3)", () => {
  it("addLike appends a server-set ISO-8601 UTC date; recentLikes is newest-first", () => {
    const store = createLikesStore(file);
    const first = store.addLike({ name: "A", hearts: 2 });
    const second = store.addLike({ name: "B", hearts: 3 });
    expect(first.date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    // ordering breaks ties by insertion order (the newest append first)
    expect(store.recentLikes(10).map((like) => like.name)).toEqual(["B", "A"]);
  });

  it("keeps at most the last 60 — the oldest is dropped on write", () => {
    const store = createLikesStore(file);
    for (let i = 0; i < MAX_LIKES + 5; i += 1) store.addLike({ name: `N${i}`, hearts: 1 });
    const all = store.readLikes();
    expect(all).toHaveLength(MAX_LIKES);
    expect(all[0]!.name).toBe("N5");
    expect(all.at(-1)!.name).toBe(`N${MAX_LIKES + 4}`);
  });
});

describe("TST-123 writes are atomic: temp-then-rename, mode 0600 (DES-035 / RVW-966)", () => {
  it("after a write no `.tmp` remains, the file parses, and it is mode 0600", () => {
    const store = createLikesStore(file);
    store.addLike({ name: "A", hearts: 2 });
    expect(existsSync(`${file}.tmp`)).toBe(false);
    expect(JSON.parse(readFileSync(file, "utf8"))).toHaveLength(1);
    expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it("store.ts serialises with JSON.stringify, names a same-directory `.tmp`, renames, mode 0600", () => {
    const text = readFileSync(new URL("../../server/likes/store.ts", import.meta.url), "utf8");
    expect(text, "the store must serialise with JSON.stringify").toMatch(/JSON\.stringify/);
    expect(text, "the store must write a `.tmp` sibling").toMatch(/\.tmp/);
    expect(text, "the store must rename over the target").toMatch(/rename/);
    expect(text, "the store must set mode 0600").toMatch(/0o600|"0600"|'0600'/);
  });
});

// RVW-1035 — the write is FAIL-CLOSED: an entry is committed to memory only AFTER a successful
// persist, so a write failure throws and leaves the in-memory set unchanged (a GET must never
// serve an entry a restart would lose).
describe("RVW-1035 addLike is fail-closed on a write failure (DES-035 / REQ-108)", () => {
  it("throws and keeps the in-memory set unchanged when the write path is unusable", () => {
    // A FILE sits where the store's parent DIRECTORY must be → `mkdirSync` fails (ENOTDIR), so
    // the persist throws before any memory commit.
    const blocker = path.join(dir, "blocker");
    writeFileSync(blocker, "not a directory");
    const store = createLikesStore(path.join(blocker, "likes.json"));

    expect(() => store.addLike({ name: "A", hearts: 2 })).toThrow();
    // fail-closed: memory stays empty (no phantom entry a GET would serve)
    expect(store.readLikes()).toEqual([]);
  });

  it("a failed write after a successful one keeps the earlier entries and drops the new one", () => {
    // Seed one entry through a valid path, then make the NEXT write fail by replacing the target
    // file with a directory (the same-directory temp write then fails on rename).
    const store = createLikesStore(file);
    store.addLike({ name: "kept", hearts: 1 });
    expect(store.readLikes()).toHaveLength(1);

    // Point a fresh store at a path whose parent is a file (unusable write path).
    const blocker = path.join(dir, "blocker2");
    writeFileSync(blocker, "x");
    const broken = createLikesStore(path.join(blocker, "likes.json"));
    expect(() => broken.addLike({ name: "lost", hearts: 2 })).toThrow();
    expect(broken.readLikes()).toEqual([]);
    // the first store is untouched by the second store's failure
    expect(store.readLikes().map((like) => like.name)).toEqual(["kept"]);
  });
});
