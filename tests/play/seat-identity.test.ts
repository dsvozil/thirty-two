// Sprint-8 policy/unit test (atdd) for TASK-054 — the **seat-identity invariant**
// (REQ-014 AC4 / DES-026, TST-105 in docs/sprints/sprint-08/test-strategy.md).
//
// DES-026 (permanent — the user's "mark this down for ever" directive): the seat **colour** and
// the seat **tag/name** MUST come from ONE 0-based seat index — they cannot diverge by
// construction. Written BEFORE the mapping exists (Step 3.1): the identity test below fails
// while no single `seatIdentity` module exists.
//
// TST-105 — for every seat index 1–5, when the seat colour and the seat tag/name are produced,
// then both come from the same seat-index mapping (no hard-coded colour↔name pair anywhere).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Player1, Player2 } from "../../src/game";
import { seatColor, seatColors } from "../../src/theme";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "src");

/** Every source module under `src/` (the scan surface for the "single source" checks). */
function srcSources(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
        out.push({ file: path.relative(ROOT, absolute), text: readFileSync(absolute, "utf8") });
      }
    }
  };
  walk(SRC);
  return out;
}

/** The single seat-identity mapping (resolved lazily so the test reports a clean RED while absent). */
function identityModule(): Promise<typeof import("../../src/play/seatIdentity")> {
  return import("../../src/play/seatIdentity");
}

describe("TST-105 seat colour and seat tag/name are single-sourced (REQ-014 AC4 / DES-026)", () => {
  it("TST-105 scans a non-empty source set (guard against a vacuous scan)", () => {
    expect(srcSources().length).toBeGreaterThan(0);
  });

  it("TST-105 the seat colour, tag and name all derive from the SAME seat index (1–5)", async () => {
    const { seatIdentity, seatTag } = await identityModule();
    for (const index of [0, 1, 2, 3, 4]) {
      const identity = seatIdentity(index, Player1, Player1);
      // the colour comes from the seat index (theme.seatColors), the tag is its 1-based form
      expect(identity.color).toBe(seatColor(index));
      expect(identity.color).toBe(seatColors[index]);
      expect(identity.tag).toBe(`(P${index + 1})`);
      // the tag is the compact 1-based label of the same index
      expect(seatTag(index)).toBe(`(P${index + 1})`);
    }
    // distinct seats stay distinct (both colour and tag)
    const colors = [0, 1, 2, 3, 4].map((i) => seatIdentity(i, Player1, Player1).color);
    expect(new Set(colors).size).toBe(5);
    // the name is produced from the same call (the human is "You", a bot is its alias)
    expect(seatIdentity(0, Player1, Player1).name).toBe("You");
    expect(seatIdentity(1, Player2, Player1).name).toBe("Player2");
  });

  it("TST-105 no source hard-codes a (Pn) tag — it must be derived from the seat index", () => {
    const violations: string[] = [];
    for (const { file, text } of srcSources()) {
      const match = /\(P[1-5]\)/.exec(text);
      if (match) violations.push(`${file}: hard-coded seat tag ${match[0]}`);
    }
    expect(violations, `hard-coded seat tags:\n${violations.join("\n")}`).toEqual([]);
  });

  it("TST-105 the seat palette is declared in exactly one module (no colour copied per label)", () => {
    // every seat tint literal must live in theme.ts alone — no second file pairs a colour with a name
    const owners = srcSources()
      .filter(({ text }) => seatColors.some((tint) => text.includes(tint)))
      .map(({ file }) => file);
    expect(owners).toEqual(["src/theme.ts"]);
  });
});
