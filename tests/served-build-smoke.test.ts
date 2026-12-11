// @vitest-environment node
// TST-131 — the SERVED build is probed, not just the source (OQ-009 / REQ-016 AC6; the sprint-7
// lesson RVW-800/820).
//
// jsdom enforces no CSP and models no network headers, so a served-artefact defect (a stale
// index.html pointing at a deleted asset, a missing security header, the removed API softly
// masked behind the SPA) is invisible to the rest of the suite. This test builds the app, serves
// the REAL `dist/client` through the production express host, and asserts the served responses —
// via the reusable, no-new-dependency script `tools/smoke-served-build.mjs` (also wired as the
// `npm run smoke:served` pipeline step).
//
// OQ-009 STATUS: PARTIALLY RESOLVED. This closes the SERVED-BUILD half (headers + fallback +
// asset integrity + the removed-API 404). The live TWO-CLIENT browser match is NOT run here —
// Playwright is off (`testing.visual.enabled: false`, DEC-018) and would need a browser download
// that this offline environment cannot guarantee — so that half stays deferred with its reason
// recorded (the script prints the same note). We do NOT claim a browser check we did not run (P15).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("TST-131 the served build passes the smoke (OQ-009, REQ-016 AC6)", () => {
  it("TST-131 tools/smoke-served-build.mjs builds, serves and probes the artefact (exit 0)", () => {
    const result = spawnSync("node", [path.join("tools", "smoke-served-build.mjs")], {
      cwd: ROOT,
      encoding: "utf8",
      timeout: 180_000,
    });
    const output = [result.stdout ?? "", result.stderr ?? "", result.error?.message ?? ""].join("\n");
    expect(result.status, `the served-build smoke must pass:\n${output}`).toBe(0);
    // it really probed (not a vacuous pass): the script reports the checks and the OQ-009 scope
    expect(output).toMatch(/smoke-served-build: \d+ checks passed/);
    expect(output).toContain("OQ-009 partially resolved");
  }, 180_000);

  it("TST-131 the smoke is wired into the pipeline (the `smoke:served` npm script)", () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.["smoke:served"]).toBe("node tools/smoke-served-build.mjs");
    expect(existsSync(path.join(ROOT, "tools", "smoke-served-build.mjs"))).toBe(true);
  });
});
