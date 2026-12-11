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
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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
