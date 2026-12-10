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

/** Every `.ts` source of `src/game/**`, with a repo-relative path for messages. */
function gameSources(): { file: string; text: string }[] {
  return readdirSync(GAME_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
    .map((entry) => {
      const absolute = path.join(GAME_DIR, entry.name);
      return { file: path.relative(ROOT, absolute), text: readFileSync(absolute, "utf8") };
    });
}

/** The forbidden imports/usages, each with a human-readable label. */
const FORBIDDEN: readonly { rule: string; pattern: RegExp }[] = [
  { rule: "react / react-dom import (DEC-001)", pattern: /["']react(?:-dom)?(?:\/[^"']*)?["']/ },
  { rule: "DOM / browser global (DEC-001)", pattern: /\b(?:window|document|localStorage|sessionStorage)\b/ },
  { rule: "network call (REQ-101, RVW-034)", pattern: /\b(?:fetch|XMLHttpRequest|http)\b/ },
];

describe("rules module is framework-free (TST-018 / DEC-001)", () => {
  it("TST-018 scans a non-empty src/game/** source set (guard against a vacuous scan)", () => {
    expect(gameSources().length).toBeGreaterThan(0);
  });

  it("TST-018 src/game/** imports neither react nor react-dom, touches no DOM/browser global, and makes no network call (DEC-001, REQ-101)", () => {
    const violations: string[] = [];
    for (const { file, text } of gameSources()) {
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

// TST-029 — the bot is local and rule-based (REQ-006 AC4 / DEC-013): the sprint-1
// framework-free scan (TST-018) narrowed onto the new bot module, plus explicit bans
// on HTTP and model/AI clients. The bot must answer from the rule set alone.
const BOT_FORBIDDEN: readonly { rule: string; pattern: RegExp }[] = [
  { rule: "network call (REQ-006 AC4)", pattern: /\b(?:fetch|XMLHttpRequest|https?)\b/ },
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
