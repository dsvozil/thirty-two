// TST-060 — the static host serves the SPA and refuses the removed API (REQ-105, DES-011).
// Level: integration. Source: docs/sprints/sprint-04/test-strategy.md (TST-060).
//
// The express server is now STATIC-ONLY (DEC-024): it serves the built SPA from dist/client
// and nothing else. This test pins the three guarantees of the SPA-fallback contract
// (DES-011 / RVW-146) over a temp dist/client fixture:
//   1. an existing asset is served with the right Content-Type (+ nosniff, immutable cache);
//   2. a non-/api HTML navigation falls back to index.html (the SPA), no-cache;
//   3. every /api/* path answers 404 — never index.html with a 200 (the removed API is
//      provably gone, not softly masked behind the SPA).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../server/app";

/** A throwaway `dist/client` fixture: an index.html and one hashed asset (TST-060). */
let clientDir: string;

beforeAll(() => {
  // The fixture dir is dot-prefixed ON PURPOSE: `send`'s dotfile filter applies to the served
  // pathname, so a checkout under a dot-directory (e.g. `.worktrees/…`, or a CI cache dir)
  // would break an absolute-path `sendFile`. The dot name keeps the SPA fallback honest there.
  clientDir = mkdtempSync(path.join(tmpdir(), ".tst060-client-"));
  writeFileSync(
    path.join(clientDir, "index.html"),
    "<!doctype html><html><head><title>Thirty-Two — card duel</title></head><body><div id=\"root\"></div></body></html>",
  );
  mkdirSync(path.join(clientDir, "assets"));
  writeFileSync(path.join(clientDir, "assets", "app-9f8c1a2b.js"), "console.log('spa');\n");
  writeFileSync(path.join(clientDir, "assets", "style-9f8c1a2b.css"), "body{color:#000}\n");
});

afterAll(() => {
  rmSync(clientDir, { recursive: true, force: true });
});

describe("TST-060 the static host serves the SPA and refuses the removed API (REQ-105)", () => {
  it("TST-060 serves an existing dist/client asset with the right Content-Type and security headers", async () => {
    const res = await request(createApp({ clientDir })).get("/assets/app-9f8c1a2b.js");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/javascript/);
    // RVW-146: nosniff on every static response; hashed assets are immutable
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["cache-control"]).toMatch(/immutable/);
  });

  it("TST-060 returns index.html for a non-/api HTML navigation (the SPA fallback)", async () => {
    const res = await request(createApp({ clientDir })).get("/some/deep/page").set("Accept", "text/html");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toContain("Thirty-Two");
    // index.html is never cached (it names the current hashed assets)
    expect(res.headers["cache-control"]).toMatch(/no-cache/);
  });

  it("TST-060 404s every /api/* path — never index.html with a 200 (REQ-105, RVW-146)", async () => {
    const app = createApp({ clientDir });
    for (const path of ["/api/items", "/api/health", "/api/unknown/deep"]) {
      const res = await request(app).get(path);
      expect(res.status, `${path} must be 404 (the API is provably gone)`).toBe(404);
      expect(res.text).not.toContain("Thirty-Two");
    }
    // the removed write route is gone too
    const post = await request(app).post("/api/items").send({ title: "x" });
    expect(post.status).toBe(404);
  });

  it("TST-060 404s an asset-looking request that does not exist (never index.html)", async () => {
    const res = await request(createApp({ clientDir })).get("/assets/missing-9f8c1a2b.js");
    expect(res.status).toBe(404);
    expect(res.text).not.toContain("Thirty-Two");
  });
});
