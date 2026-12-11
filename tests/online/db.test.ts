// @vitest-environment node
// TST-084 (repository unit) — the online store persists a room (TASK-037 / REQ-106).
// The `node:sqlite` repository is the persistence seam (DES-018): a room row survives a
// process boundary, so a reconnecting client (REQ-016 AC3) can read the same state back.
//
// Source: docs/sprints/sprint-06/test-strategy.md (TST-084), DEC-032/DEC-033.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openStore, type OnlineStore } from "../../server/online/db";

let dir: string;
let dbPath: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "tst084-db-"));
  dbPath = path.join(dir, "nested", "online.db");
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("TST-084 the online store persists rooms (REQ-106, TASK-037)", () => {
  it("TST-084 creates the parent directory and round-trips a room by code", () => {
    const store = openStore(dbPath);
    expect(store.roomExists("ABCD2345")).toBe(false);
    store.saveRoom("ABCD2345", JSON.stringify({ hello: "world" }), "2026-12-11T00:00:00.000Z");

    expect(store.roomExists("ABCD2345")).toBe(true);
    const row = store.loadRoom("ABCD2345");
    expect(row?.state).toBe(JSON.stringify({ hello: "world" }));
    expect(row?.created_at).toBe("2026-12-11T00:00:00.000Z");
    store.close();
  });

  it("TST-084 a fresh store over the same file recovers the room (the process boundary — REQ-106)", () => {
    const first = openStore(dbPath);
    first.saveRoom("CODE0001", JSON.stringify({ round: 2 }), "2026-12-11T00:00:00.000Z");
    first.close();

    // A second "process": a new store over the same file sees the row.
    const second = openStore(dbPath);
    expect(second.loadRoom("CODE0001")?.state).toBe(JSON.stringify({ round: 2 }));
    second.close();
  });

  it("TST-084 save upserts (created_at preserved) and delete removes the row", () => {
    const store = openStore(dbPath);
    store.saveRoom("UPSERT01", "one", "2026-12-11T00:00:00.000Z");
    store.saveRoom("UPSERT01", "two", "2026-12-11T01:00:00.000Z");
    const row = store.loadRoom("UPSERT01");
    expect(row?.state).toBe("two");
    expect(row?.created_at).toBe("2026-12-11T00:00:00.000Z"); // unchanged on update
    expect(row?.updated_at).toBe("2026-12-11T01:00:00.000Z");

    expect(store.deleteRoom("UPSERT01")).toBe(true);
    expect(store.deleteRoom("UPSERT01")).toBe(false);
    expect(store.loadRoom("UPSERT01")).toBeNull();
    store.close();
  });

  it("TST-084 an in-memory store works (test seam) and a different online.db keeps rooms separate", () => {
    const memory = openStore(":memory:");
    memory.saveRoom("MEM00001", "x", "2026-12-11T00:00:00.000Z");
    expect(memory.roomExists("MEM00001")).toBe(true);
    memory.close();

    const file: OnlineStore = openStore(dbPath);
    expect(file.roomExists("MEM00001")).toBe(false);
    file.close();
  });
});

describe("RVW-700/746 countRooms + listStale back the reclaim sweep and capacity guard", () => {
  it("RVW-700 listStale returns only rooms older than the cutoff; countRooms tracks the table", () => {
    const store = openStore(dbPath);
    store.saveRoom("OLD00001", "{}", "2026-12-11T00:00:00.000Z");
    store.saveRoom("NEW00001", "{}", "2026-12-11T01:00:00.000Z");
    expect(store.countRooms()).toBe(2);

    // A cutoff between the two timestamps reclaims only the older room.
    expect(store.listStale("2026-12-11T00:30:00.000Z")).toEqual(["OLD00001"]);
    // Everything is stale at a cutoff after both.
    expect(store.listStale("2026-12-12T00:00:00.000Z")).toEqual(["OLD00001", "NEW00001"]);
    // Nothing is stale before both.
    expect(store.listStale("2026-12-10T00:00:00.000Z")).toEqual([]);

    store.deleteRoom("OLD00001");
    expect(store.countRooms()).toBe(1);
    store.close();
  });
});
