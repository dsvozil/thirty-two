// TST-093 — REQ-102 ("every rule is covered by an automated test") is validated by the coverage
// floor, not merely asserted in prose. This is the dedicated validating test the residual audit
// (TASK-033) asked for: the audit's MEDIUM was that REQ-102 (a meta-NFR) had no TST linking it.
//
// The check reads the vitest coverage configuration (vite.config.ts) and asserts it still
// measures every surface the test strategy names — the rules engine (src/game), the play UI
// (src/play, src/App.tsx, src/theme.ts) and the online server (server/online) — with a line floor
// of at least 60 %. Importing the config (rather than regexing the file) keeps the assertion
// coupled to the ACTUAL configuration, so a dropped target fails the test.
import { describe, expect, it } from "vitest";
import viteConfig from "../../vite.config";

interface CoverageConfig {
  readonly include?: readonly string[];
  readonly thresholds?: { readonly lines?: number };
}

describe("TST-093 — the coverage floor validates REQ-102", () => {
  it("TST-093 the coverage config exists with a >= 60% line floor", () => {
    const coverage = (viteConfig as { test?: { coverage?: CoverageConfig } }).test?.coverage;
    expect(coverage, "vite.config must configure coverage").toBeTruthy();
    expect(coverage!.thresholds?.lines ?? 0).toBeGreaterThanOrEqual(60);
  });

  it("TST-093 the coverage include list covers every rule and UI surface the strategy names", () => {
    const coverage = (viteConfig as { test?: { coverage?: CoverageConfig } }).test!.coverage!;
    const include = (coverage.include ?? []).join("\n");
    for (const target of [
      "src/game", // the rules engine (REQ-001/002/005/006/010/011)
      "src/play", // the play page + its components
      "src/App.tsx", // the overlay host (REQ-008)
      "src/theme.ts", // the colour tokens (REQ-103)
      "server/online", // the online server (REQ-016/106)
    ]) {
      expect(include, `coverage must measure ${target}`).toContain(target);
    }
  });
});
