// @vitest-environment node
// TST-116/117/118/120/121/124 — the public "Leave a like" endpoint (REQ-021, REQ-108, DES-036).
// Source: docs/sprints/sprint-09/test-strategy.md (TST-116..124), REQ-021 AC2..AC4, REQ-108.
//
// The express app is exercised with supertest. Every defence named in DES-036 is pinned here:
// server-authoritative validation (400), the 4 KB body cap (413), the per-IP token bucket (429)
// with INDEPENDENT buckets behind the proxy (trust proxy), and the same-origin guard (403).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../server/app";
import { createLikesStore, type LikesStore } from "../../server/likes/store";

let dir: string;
let store: LikesStore;
let app: ReturnType<typeof createApp>;
// A request that carries no Origin (a same-origin fetch / non-browser client) is accepted.
const good = { name: "Alex", hearts: 2 };

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "tst116-likes-"));
  store = createLikesStore(path.join(dir, "likes.json"));
  app = createApp({ clientDir: null, likes: store });
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("TST-116 POST /api/likes stores {name, hearts, date}; nothing before Send (REQ-021 AC2)", () => {
  it("GET is empty until a POST; a POST returns 201 with a server-set ISO date", async () => {
    const empty = await request(app).get("/api/likes");
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ likes: [] });

    const res = await request(app).post("/api/likes").send(good);
    expect(res.status).toBe(201);
    expect(res.body.like).toMatchObject({ name: "Alex", hearts: 2 });
    // the date is SERVER-set (ISO-8601, UTC) so a client cannot forge it
    expect(res.body.like.date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    const after = await request(app).get("/api/likes");
    expect(after.body.likes).toHaveLength(1);
  });
});

describe("TST-117 the endpoint serves the last 10, newest first (REQ-021 AC3)", () => {
  it("with 12 stored, GET returns the 10 newest, newest first; ties break by insertion", async () => {
    // Seed 12 entries directly in the store: the per-IP write limit (TST-121) is a separate
    // concern, so the retrieval bound is exercised without tripping it.
    for (let i = 0; i < 12; i += 1) {
      store.addLike({ name: `N${i}`, hearts: 1 });
    }
    const res = await request(app).get("/api/likes");
    expect(res.body.likes).toHaveLength(10);
    expect(res.body.likes[0].name).toBe("N11");
    expect(res.body.likes.at(-1).name).toBe("N2");
    // the store still retains the full (<= 60) set
    expect(store.readLikes()).toHaveLength(12);
  });
});

describe("TST-118 validation is server-authoritative: bad payloads -> 400, nothing stored (REQ-021 AC4 / REQ-108)", () => {
  const badPayloads: { label: string; body: object }[] = [
    { label: "empty name", body: { name: "", hearts: 2 } },
    { label: "whitespace name", body: { name: "   ", hearts: 2 } },
    { label: "name > 40", body: { name: "x".repeat(41), hearts: 2 } },
    { label: "hearts 0", body: { name: "A", hearts: 0 } },
    { label: "hearts 4", body: { name: "A", hearts: 4 } },
    { label: "non-integer hearts", body: { name: "A", hearts: 1.5 } },
    { label: "string hearts", body: { name: "A", hearts: "2" } },
    { label: "missing hearts", body: { name: "A" } },
    { label: "empty body", body: {} },
  ];

  it("rejects each with 400 and a machine-readable reason, storing nothing", async () => {
    for (const { label, body } of badPayloads) {
      const res = await request(app).post("/api/likes").send(body);
      expect(res.status, label).toBe(400);
      expect(typeof res.body.error, label).toBe("string");
    }
    expect(store.readLikes()).toEqual([]);
  });

  it("strips C0/C1 control + bidi chars, collapses whitespace, ignores extra keys", async () => {
    const res = await request(app)
      .post("/api/likes")
      .send({ name: "  A\u0000l\u202Eex  B ", hearts: 3, admin: true, date: "2000-01-01" });
    expect(res.status).toBe(201);
    expect(res.body.like.name).toBe("Alex B");
    expect(res.body.like.hearts).toBe(3);
    // extra keys are ignored; the date is server-set, never the posted value
    expect(res.body.like.admin).toBeUndefined();
    expect(res.body.like.date).not.toBe("2000-01-01");
  });

  it("a name of only control/bidi chars is rejected", async () => {
    const res = await request(app).post("/api/likes").send({ name: "\u0000\u202E", hearts: 2 });
    expect(res.status).toBe(400);
    expect(store.readLikes()).toEqual([]);
  });
});

describe("TST-120 an oversized request body is rejected with 413 (REQ-108 / RVW-964)", () => {
  it("a > 4 KB JSON body -> 413 and nothing stored", async () => {
    const oversized = JSON.stringify({ name: "A", hearts: 2, pad: "x".repeat(5000) });
    const res = await request(app)
      .post("/api/likes")
      .set("Content-Type", "application/json")
      .send(oversized);
    expect(res.status).toBe(413);
    expect(store.readLikes()).toEqual([]);
  });
});

describe("TST-121 the write path is rate-limited per IP; distinct XFF are independent (REQ-108 / RVW-962)", () => {
  it("the 6th write from one IP is 429 and stores nothing more; a second IP is unaffected", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post("/api/likes")
        .set("X-Forwarded-For", "203.0.113.7")
        .send({ name: `A${i}`, hearts: 1 });
      expect(res.status).toBe(201);
    }
    const denied = await request(app)
      .post("/api/likes")
      .set("X-Forwarded-For", "203.0.113.7")
      .send({ name: "A5", hearts: 1 });
    expect(denied.status).toBe(429);
    expect(store.readLikes()).toHaveLength(5);

    // `trust proxy` makes the buckets per real client IP — a distinct XFF gets its own bucket
    const other = await request(app)
      .post("/api/likes")
      .set("X-Forwarded-For", "198.51.100.9")
      .send({ name: "B", hearts: 2 });
    expect(other.status).toBe(201);
  });

  it("GET is served behind a read-appropriate limit", async () => {
    let limited: number | null = null;
    for (let i = 0; i < 70 && limited === null; i += 1) {
      const res = await request(app).get("/api/likes");
      if (res.status === 429) limited = i;
    }
    expect(limited, "GET /api/likes must eventually answer 429").not.toBeNull();
  });

  it("concurrent writes never lose or corrupt an entry (REQ-108)", async () => {
    // 20 distinct proxy IPs, so the per-IP bucket does not apply; they all race the store.
    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        request(app)
          .post("/api/likes")
          .set("X-Forwarded-For", `203.0.113.${i + 1}`)
          .send({ name: `C${i}`, hearts: 1 }),
      ),
    );
    const all = store.readLikes();
    expect(all).toHaveLength(20);
    expect(new Set(all.map((like) => like.name)).size).toBe(20);
  });
});

describe("TST-124 a cross-site POST is rejected (same-origin guard, DES-036 / RVW-963)", () => {
  it("a foreign Origin -> 403; a cross-site Sec-Fetch-Site -> 403 — nothing stored", async () => {
    const foreign = await request(app)
      .post("/api/likes")
      .set("Origin", "https://evil.example")
      .send(good);
    expect(foreign.status).toBe(403);

    const crossSite = await request(app)
      .post("/api/likes")
      .set("Sec-Fetch-Site", "cross-site")
      .send(good);
    expect(crossSite.status).toBe(403);

    expect(store.readLikes()).toEqual([]);
  });
});
