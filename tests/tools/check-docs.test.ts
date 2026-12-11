// TASK-034 — the deterministic docs checker is proven to READ DATA by a self-test that seeds
// violations in a throwaway project tree:
//   * an H4 `#### TST-…` heading (the format the audit's parser cannot see) → heading-format;
//   * a current-sprint REQ whose `tested_by` bullet omits a TST that validates it → reverse-trace.
// The clean tree produces no findings, and the violation tree's messages name the seeded ids —
// so the checker cannot pass vacuously.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

interface Finding {
  readonly severity: string;
  readonly category: string;
  readonly file: string;
  readonly message: string;
}

interface Checker {
  runChecks(root: string): Finding[];
}

/** Load the ESM checker by URL — it is a plain `.mjs` tool, not part of the TS program. */
async function loadChecker(): Promise<Checker> {
  const url = new URL("../../tools/check-docs.mjs", import.meta.url).href;
  return (await import(/* @vite-ignore */ url)) as Checker;
}

const roots: string[] = [];

/** Create a throwaway project tree with a sprint-10 reqs.md + test-strategy.md. */
function makeTree(reqs: string, strategy: string): string {
  const root = mkdtempSync(path.join(tmpdir(), "check-docs-"));
  roots.push(root);
  const dir = path.join(root, "docs", "sprints", "sprint-10");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "reqs.md"), reqs);
  writeFileSync(path.join(dir, "test-strategy.md"), strategy);
  return root;
}

const CLEAN_REQS = `### REQ-900 — A changed requirement

- **Since:** sprint 10
- **Changed:** sprint 10 — added
- **Traces:** derives_from (TASK-900) | tested_by (TST-900) | supersedes (—) | superseded_by (—)
`;

const CLEAN_STRATEGY = `### TST-900 — a validating test

- **Validates:** REQ-900
- **Implements:** DES-900
`;

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("TASK-034 — the deterministic docs checker", () => {
  it("finds nothing in a clean tree (no vacuous pass: the parser must run)", async () => {
    const { runChecks } = await loadChecker();
    expect(runChecks(makeTree(CLEAN_REQS, CLEAN_STRATEGY))).toEqual([]);
  });

  it("flags an H4 TST heading (the audit parser only reads H3)", async () => {
    const { runChecks } = await loadChecker();
    const strategy = `#### TST-901 — wrong level\n\n- **Validates:** REQ-900\n`;
    const findings = runChecks(makeTree(CLEAN_REQS, strategy));
    const format = findings.filter((f) => f.category === "heading-format");
    expect(format).toHaveLength(1);
    expect(format[0]!.message).toContain("TST-901");
    expect(format[0]!.message).toMatch(/H3/);
    expect(format[0]!.severity).toBe("LOW");
  });

  it("flags a changed-sprint REQ whose tested_by bullet omits a validating TST", async () => {
    const { runChecks } = await loadChecker();
    const reqs = `### REQ-902 — changed this sprint\n\n- **Since:** sprint 9\n- **Changed:** sprint 10 — tweaked\n- **Traces:** derives_from (TASK-902) | tested_by (—) | supersedes (—) | superseded_by (—)\n`;
    const strategy = `### TST-902 — validates REQ-902\n\n- **Validates:** REQ-902\n`;
    const findings = runChecks(makeTree(reqs, strategy));
    const reverse = findings.filter((f) => f.category === "reverse-trace");
    expect(reverse).toHaveLength(1);
    expect(reverse[0]!.message).toContain("REQ-902");
    expect(reverse[0]!.message).toContain("TST-902");
    expect(reverse[0]!.severity).toBe("MEDIUM");
  });

  it("does NOT flag the reverse-trace once the REQ's tested_by names the TST (reads the bullet)", async () => {
    const { runChecks } = await loadChecker();
    const reqs = `### REQ-902 — changed this sprint\n\n- **Since:** sprint 9\n- **Changed:** sprint 10 — tweaked\n- **Traces:** derives_from (TASK-902) | tested_by (TST-902) | supersedes (—) | superseded_by (—)\n`;
    const strategy = `### TST-902 — validates REQ-902\n\n- **Validates:** REQ-902\n`;
    expect(runChecks(makeTree(reqs, strategy))).toEqual([]);
  });
});
