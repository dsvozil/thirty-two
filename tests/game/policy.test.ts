// TST-018 — the rules module is framework-free (level: policy). Source: DEC-001
// (design.md DES-001) + docs/sprints/sprint-01/test-strategy.md (TST-018).
//
// Static contract over src/game/**: the pure rules engine must not
//   * import react or react-dom (framework boundary — DEC-001),
//   * reference DOM / browser globals (window, document, localStorage) — no UI,
//   * make a network call (fetch, XMLHttpRequest, http) — REQ-101's "no network
//     round-trip at any point" (this also folds RVW-034).
//
// The scan is deliberately textual: it reads every .ts source under src/game/**. It
// keeps the documented architectural property honest, so sprint 2+ cannot silently
// drift away from it (the property previously held "by inspection" only — RVW-024).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const GAME_DIR = path.join(ROOT, "src", "game");
const BOT_SOURCE = path.join(GAME_DIR, "bot.ts");

/**
 * The ONE deliberate network surface inside `src/game/` (sprint 7 / TASK-009): the client-side
 * LLM adapter (`src/game/llm.ts`, REQ-019/REQ-107/DES-022) calls the provider browser-direct.
 * It is NOT part of the pure rule core, so the framework-free scan (TST-018) exempts it — the
 * same way TST-057 lists the online client as its single `src/` exception (DEC-032).
 */
const NETWORK_ADAPTER = path.join("src", "game", "llm.ts");

/**
 * The single source-detection regex for "makes a network call" (REQ-101 / REQ-006 AC4).
 * Shared by the sprint-1 framework scan (TST-018) and the bot scan (TST-029) so the two
 * can never drift — `https?` (not a bare `\bhttp\b`) so `https` is matched too (RVW-082).
 */
const NETWORK_PATTERN = /\b(?:fetch|XMLHttpRequest|https?)\b/;

/** Every `.ts` source of `src/game/**`, recursively, with a repo-relative path (RVW-083). */
function gameSources(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(absolute);
      } else if (entry.isFile() && entry.name.endsWith(".ts")) {
        out.push({ file: path.relative(ROOT, absolute), text: readFileSync(absolute, "utf8") });
      }
    }
  };
  walk(GAME_DIR);
  return out;
}

/** The forbidden imports/usages, each with a human-readable label. */
const FORBIDDEN: readonly { rule: string; pattern: RegExp }[] = [
  { rule: "react / react-dom import (DEC-001)", pattern: /["']react(?:-dom)?(?:\/[^"']*)?["']/ },
  { rule: "DOM / browser global (DEC-001)", pattern: /\b(?:window|document|localStorage|sessionStorage)\b/ },
  { rule: "network call (REQ-101, RVW-034)", pattern: NETWORK_PATTERN },
];

/**
 * The core rules files of `src/game/` — the engine the bot policy sits *on top of*. The
 * dependency is one-way: policy → rules. None of these may import the bot (RVW-070).
 */
const CORE_SOURCES: readonly string[] = [
  "deck.ts",
  "trick.ts",
  "scoring.ts",
  "match.ts",
  "play.ts",
  // RVW-565: the bidding rule is a core leaf (it imports only ./types since RVW-562), so the
  // engine↛bot seam scan covers it too. `session.ts` stays excluded — it is the composition
  // layer that legitimately wires the bot in.
  "bidding.ts",
  "types.ts",
  "rng.ts",
];

describe("rules module is framework-free (TST-018 / DEC-001)", () => {
  it("TST-018 scans a non-empty src/game/** source set (guard against a vacuous scan)", () => {
    expect(gameSources().length).toBeGreaterThan(0);
  });

  it("TST-018 the pure-engine scan exempts only the listed LLM adapter, which exists (non-vacuous)", () => {
    // The exemption is explicit and narrow; the file must actually exist so the exemption
    // can never silently hide a whole directory.
    expect(existsSync(path.join(ROOT, NETWORK_ADAPTER))).toBe(true);
  });

  it("TST-018 src/game/** imports neither react nor react-dom, touches no DOM/browser global, and makes no network call (DEC-001, REQ-101)", () => {
    const violations: string[] = [];
    for (const { file, text } of gameSources()) {
      // The deliberate client-side LLM adapter is the single, documented exception (TASK-009).
      if (file === NETWORK_ADAPTER) continue;
      for (const { rule, pattern } of FORBIDDEN) {
        const match = pattern.exec(text);
        if (match) violations.push(`${file}: ${rule} — matched “${match[0]}”`);
      }
    }
    expect(
      violations,
      `framework-free violations in src/game/**:\n${violations.join("\n")}`,
    ).toEqual([]);
  });
});

// RVW-070 — the policy↔rules seam is a *property*, not a comment: the bot sits on top
// of the engine, so no core rules file may import the bot. This makes "dependencies flow
// one way (policy → rules)" falsifiable — a core file that reached for `./bot` would
// break the test, not just the architecture diagram.
describe("the bot is a leaf policy — core rules files never import it (RVW-070)", () => {
  it("no core src/game file imports ./bot (one-way dependency; TST-018 extended)", () => {
    const sources = new Map(gameSources().map((source) => [path.basename(source.file), source]));
    const violations: string[] = [];
    for (const name of CORE_SOURCES) {
      const source = sources.get(name);
      expect(source, `core rules file ${name} must exist under src/game/**`).toBeDefined();
      if (source && /["']\.\/bot["']/.test(source.text)) {
        violations.push(`${source.file} imports ./bot`);
      }
    }
    expect(
      violations,
      `the bot policy must be a leaf; core files importing it breaks the one-way seam:\n${violations.join("\n")}`,
    ).toEqual([]);
  });
});

// TST-029 — the bot is local and rule-based (REQ-006 AC4 / DEC-013): the sprint-1
// framework-free scan (TST-018) narrowed onto the new bot module, plus explicit bans
// on HTTP and model/AI clients. The bot must answer from the rule set alone.
const BOT_FORBIDDEN: readonly { rule: string; pattern: RegExp }[] = [
  { rule: "network call (REQ-006 AC4)", pattern: NETWORK_PATTERN },
  {
    rule: "HTTP client import (REQ-006 AC4)",
    pattern: /["'](?:axios|node-fetch|undici|got|superagent|ky)["']/,
  },
  {
    rule: "model / AI client import (REQ-006 AC4, DEC-013)",
    pattern: /["'](?:openai|@anthropic-ai\/[^"']*|@google\/generative-ai|cohere-ai|replicate)["']/i,
  },
];

describe("the bot performs no network call and imports no model (TST-029 / REQ-006 AC4)", () => {
  it("TST-029 scans src/game/bot.ts (guard against a vacuous scan)", () => {
    expect(existsSync(BOT_SOURCE)).toBe(true);
  });

  it("TST-029 src/game/bot.ts references no network primitive and imports no HTTP/model client (REQ-006 AC4, DEC-013)", () => {
    const text = readFileSync(BOT_SOURCE, "utf8");
    const violations: string[] = [];
    for (const { rule, pattern } of BOT_FORBIDDEN) {
      const match = pattern.exec(text);
      if (match) violations.push(`${rule} — matched “${match[0]}”`);
    }
    expect(
      violations,
      `network/model violations in src/game/bot.ts:\n${violations.join("\n")}`,
    ).toEqual([]);
  });
});
