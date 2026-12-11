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
import { contentSecurityPolicy, createApp, llmProviderOrigin } from "../server/app";
import { DEFAULT_LLM_ENDPOINT } from "../src/game";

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

  it("TASK-031 the served SPA carries a restrictive Content-Security-Policy", async () => {
    const app = createApp({ clientDir });
    const asset = await request(app).get("/assets/app-9f8c1a2b.js");
    const csp = asset.headers["content-security-policy"];
    expect(csp, "the static asset must carry a CSP").toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'none'");

    // the same policy guards the HTML navigation (the SPA shell)
    const page = await request(app).get("/some/deep/page").set("Accept", "text/html");
    expect(page.headers["content-security-policy"]).toBe(csp);
    // and the removed /api surface answers with the policy too (baseline middleware)
    const api = await request(app).get("/api/anything");
    expect(api.headers["content-security-policy"]).toBe(csp);
  });
});

// RVW-800/820 — the CSP must not block the browser-direct LLM egress (REQ-019 / DES-022). The
// adapter calls the provider from the browser, so `connect-src 'self'` alone would silently
// force the rule-based bot in production (the tests never enforced the served CSP before).
describe("RVW-800/820 — the served CSP permits the configured LLM provider origin", () => {
  const providerOrigin = new URL(DEFAULT_LLM_ENDPOINT).origin; // https://api.openai.com

  it("connect-src includes 'self' and the LLM endpoint's origin (never a wildcard)", async () => {
    const res = await request(createApp({ clientDir }))
      .get("/some/deep/page")
      .set("Accept", "text/html");
    const csp = String(res.headers["content-security-policy"]);
    const connect = csp
      .split(";")
      .map((directive) => directive.trim())
      .find((directive) => directive.startsWith("connect-src"));
    expect(connect, "the CSP must carry a connect-src directive").toBeDefined();
    expect(connect).toContain("'self'"); // the online mode's own-origin EventSource/fetch
    expect(connect).toContain(providerOrigin); // the browser-direct LLM call (REQ-019)
    expect(connect).not.toContain("*"); // the origin is named exactly, never widened
  });

  it("LLM_ENDPOINT overrides the allowed origin; an absent/unparsable value falls back", () => {
    expect(llmProviderOrigin({ LLM_ENDPOINT: "https://example.test/v1/chat/completions" })).toBe(
      "https://example.test",
    );
    expect(contentSecurityPolicy({ LLM_ENDPOINT: "https://example.test/v1/chat" })).toContain(
      "connect-src 'self' https://example.test",
    );
    // a bad value or no env → the documented default origin
    expect(llmProviderOrigin({ LLM_ENDPOINT: "not a url" })).toBe(providerOrigin);
    expect(llmProviderOrigin({})).toBe(providerOrigin);
  });
});
