// TST-056 — the project's static type-check passes (REQ-104). Level: policy.
// Source: docs/sprints/sprint-04/test-strategy.md (TST-056), REQ-104, DEC-021.
//
// Why a policy test and not a unit test: vitest does NOT type-check and `npm run build`
// compiles only the server sources, so a client/tests type error can slip through the whole
// suite and the build unnoticed — exactly the v0.3.0 defect (advisor ticket #4), where the
// sprint-3 review fix `e75929a` broke `npm run typecheck` AFTER the test campaign recorded
// "typecheck: clean". This test runs the same check the DELIVER preflight now runs
// (DEC-021), so "the static checks pass" is verified, not asserted.
//
// Tool choice: `npm run typecheck` (not `tsc -p tsconfig.json --noEmit`) — REQ-104's metric
// is the exit status of `npm run typecheck` itself, and that script also compiles the server
// project, so the whole static-check contract is exercised in one policy assertion. It runs
// in ~4 s, acceptable for the policy tier.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SELF = path.relative(ROOT, fileURLToPath(import.meta.url));

describe("TST-056 `npm run typecheck` exits 0 (REQ-104)", () => {
  it("TST-056 the project's static type-check passes (REQ-104 / DEC-021)", () => {
    const result = spawnSync("npm", ["run", "typecheck"], {
      cwd: ROOT,
      encoding: "utf8",
      timeout: 120_000,
    });
    const parts = [result.stdout ?? "", result.stderr ?? ""];
    if (result.error) parts.push(`spawn error: ${result.error.message}`);
    const output = parts.join("\n").trim();
    expect(
      result.status,
      `REQ-104: \`npm run typecheck\` must exit 0 — the project's static checks must pass ` +
        `(the DELIVER preflight runs this, DEC-021).\n\n${output}`,
    ).toBe(0);
  }, 120_000);
});

// TST-057 — the shipped artefact carries no starter API surface (REQ-105). Level: policy.
// Source: docs/sprints/sprint-04/test-strategy.md (TST-057), REQ-105, RVW-096/147, DEC-024.
//
// The course starter shipped an express JSON API with an unauthenticated `POST /api/items`
// write route and a sqlite database. The game is client-only and never called it, so it must
// not ship (DES-011). This scan asserts the removal is COMPLETE — a dangling import of the
// deleted `server/db` would break the build-stage test (RVW-147) — while the express STATIC
// host that serves the SPA stays (DEC-024).

/** Every .ts/.tsx source under a directory, recursively, with a repo-relative path. */
function sourcesUnder(dir: string): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
        out.push({ file: path.relative(ROOT, absolute), text: readFileSync(absolute, "utf8") });
      }
    }
  };
  walk(dir);
  return out;
}

describe("TST-057 the shipped artefact carries no starter API surface (REQ-105)", () => {
  it("TST-057 src/api.ts, server/db.ts and tests/api.test.ts are deleted (REQ-105, DEC-024)", () => {
    for (const gone of ["src/api.ts", "server/db.ts", "tests/api.test.ts"]) {
      expect(existsSync(path.join(ROOT, gone)), `${gone} must be deleted (REQ-105)`).toBe(false);
    }
  });

  it("TST-057 no /api/ or fetch reference remains under src/ except the listed network modules", () => {
    // Three deliberate, listed network modules exist so the "client-only" scan is scoped, not
    // blind: the online client (sprint 6 / DEC-032), the client-side LLM adapter
    // (sprint 7 / TASK-009 / REQ-019 / DES-022) and the public likes client
    // (sprint 9 / TASK-065 / REQ-021 / REQ-108 / DEC-045). Every OTHER src/ module stays network-free.
    const NETWORK_MODULES = [
      path.join("src", "online", "client.ts"),
      path.join("src", "game", "llm.ts"),
      path.join("src", "likes", "client.ts"),
    ];
    const violations: string[] = [];
    const networkFiles: string[] = [];
    for (const { file, text } of sourcesUnder(path.join(ROOT, "src"))) {
      if (!/\/api\//.test(text) && !/\b(?:fetch|EventSource)\b/.test(text)) continue;
      networkFiles.push(file);
      if (!NETWORK_MODULES.includes(file)) {
        violations.push(`${file}: references /api/ or a network primitive (only a listed network module may)`);
      }
    }
    expect(violations, `API surface leaked outside the listed network modules:\n${violations.join("\n")}`).toEqual([]);
    // not vacuously clean: both listed network modules are the ones the scan found
    for (const module of NETWORK_MODULES) expect(networkFiles).toContain(module);
  });

  it("TST-057 server/app.ts declares no HTTP route and no JSON body parser (static host only)", () => {
    const text = readFileSync(path.join(ROOT, "server", "app.ts"), "utf8");
    expect(text, "server/app.ts must not declare routes (REQ-105)").not.toMatch(
      /app\.(?:get|post|put|patch|delete|all|options|head)\s*\(/,
    );
    expect(text, "server/app.ts must register no JSON body parser").not.toMatch(/express\.json\b/);
    // the express STATIC host stays — it serves the built SPA (DEC-024)
    expect(text, "server/app.ts must keep serving the SPA via express.static").toMatch(
      /express\.static\s*\(/,
    );
  });

  it("TST-057 nothing references the deleted server/db module (server/ or tests/)", () => {
    const violations: string[] = [];
    // The deleted module is the TOP-LEVEL `server/db.ts` (imported as `./db`), not the sprint-6
    // `server/online/db.ts` (whose local import `./db.js` is a different file).
    for (const { file, text } of [
      ...sourcesUnder(path.join(ROOT, "server")),
      ...sourcesUnder(path.join(ROOT, "tests")),
    ]) {
      if (file === SELF) continue; // this scanner names the forbidden tokens in its own source
      if (/(?:server\/db\b|\.\.\/server\/db(?:\.js)?|\bopenDb\b)/.test(text)) {
        violations.push(`${file}: references the deleted database module`);
      }
    }
    expect(violations, `dangling database references:\n${violations.join("\n")}`).toEqual([]);
  });
});

// RVW-803 — the deterministic docs checker must actually run against the REAL repo tree, not
// only against a seeded throwaway fixture (tests/tools/check-docs.test.ts proves it reads data;
// this proves the shipped tree is clean, so a genuine heading/reverse-trace drift fails the
// suite and the `npm run check-docs` script is wired).
describe("RVW-803 the docs checker runs over the real repo tree", () => {
  it("the `check-docs` npm script exists and the real tree reports no findings", async () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.["check-docs"]).toBe("node tools/check-docs.mjs");

    const url = new URL("../tools/check-docs.mjs", import.meta.url).href;
    const { runChecks } = (await import(/* @vite-ignore */ url)) as {
      runChecks(root: string): unknown[];
    };
    const findings = runChecks(ROOT);
    expect(findings, `check-docs findings on the real tree:\n${JSON.stringify(findings, null, 2)}`).toEqual([]);
  });
});
