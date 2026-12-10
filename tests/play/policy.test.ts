// TST-034 / TST-045 — policy scans over the play-page modules.
//   * TST-034 (REQ-007 AC5, DEC-001): the play page imports game behaviour only from
//     src/game/ and contains no local compareCards / resolveTrick / decideCard.
//   * TST-045 (REQ-101, RVW-099): the play page makes no network call and uses no raw
//     HTML injection.
// Textual and static, in the style of the sprint-1 TST-018 boundary scan.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PLAY_DIR = path.join(ROOT, "src", "play");

/** Every play-page source: the page dir, the App entry and the colour-token module. */
function pageSources(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  for (const entry of readdirSync(PLAY_DIR, { withFileTypes: true })) {
    if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
      const absolute = path.join(PLAY_DIR, entry.name);
      out.push({ file: path.relative(ROOT, absolute), text: readFileSync(absolute, "utf8") });
    }
  }
  for (const extra of ["src/App.tsx", "src/theme.ts"]) {
    const absolute = path.join(ROOT, extra);
    out.push({ file: extra, text: readFileSync(absolute, "utf8") });
  }
  return out;
}

describe("TST-034 the play page imports game behaviour only from src/game/ (REQ-007 AC5)", () => {
  it("TST-034 scans a non-empty play-page source set (guard against a vacuous scan)", () => {
    expect(pageSources().length).toBeGreaterThan(0);
  });

  it("TST-034 no play-page module re-implements compareCards / resolveTrick / decideCard (DEC-001)", () => {
    const violations: string[] = [];
    const rule = /(?:function|const|let|var)\s+(compareCards|resolveTrick|decideCard)\b/;
    for (const { file, text } of pageSources()) {
      const match = rule.exec(text);
      if (match) violations.push(`${file}: defines ${match[1]} locally`);
    }
    expect(violations, `local rule re-implementation:\n${violations.join("\n")}`).toEqual([]);
  });

  it("TST-034 game imports resolve to the src/game index, never a deep game module", () => {
    const violations: string[] = [];
    for (const { file, text } of pageSources()) {
      for (const match of text.matchAll(/from\s+["']([^"']+)["']/g)) {
        const specifier = match[1]!;
        if (/(^|\/)game\//.test(specifier)) {
          violations.push(`${file}: deep game import "${specifier}" (import the src/game index)`);
        }
      }
    }
    expect(violations, `deep game imports:\n${violations.join("\n")}`).toEqual([]);
    // the page really does import the game surface (not vacuously clean)
    expect(pageSources().some(({ text }) => /from\s+["']\.\.\/game["']/.test(text))).toBe(true);
  });

  // RVW-113 — the earlier 3-name denylist was too weak to see rule logic creeping into the
  // view. Strengthened with a POSITIVE import allowlist and a check that the page consumes
  // the session's selectors instead of reaching into the session shape.
  it("TST-034 every play-page import is on the allowed surface (positive allowlist)", () => {
    const ALLOWED = /^(react|react-dom|react\/jsx-runtime|\.\.\/game|\.\.\/theme|\.\/[A-Za-z0-9_./-]+)$/;
    const violations: string[] = [];
    for (const { file, text } of pageSources()) {
      for (const match of text.matchAll(/from\s+["']([^"']+)["']/g)) {
        const specifier = match[1]!;
        if (!ALLOWED.test(specifier)) {
          violations.push(`${file}: unexpected import "${specifier}" (rules come from ../game only)`);
        }
      }
    }
    expect(violations, `unexpected play-page imports:\n${violations.join("\n")}`).toEqual([]);
  });

  it("TST-034 the play page reads no rule field (session.trick.winner) — it uses the selectors", () => {
    const violations: string[] = [];
    for (const { file, text } of pageSources()) {
      if (/\.trick\??\.winner\b/.test(text)) {
        violations.push(`${file}: reads trick.winner (consume isLeading/lastResolvedTrick)`);
      }
    }
    expect(violations, `rule-field reads in the view:\n${violations.join("\n")}`).toEqual([]);
    // not vacuously clean: the page really consumes the session's selectors
    const page = pageSources().find(({ file }) => file === "src/play/PlayPage.tsx")!;
    expect(page.text).toMatch(/\bactingSide\b/);
    expect(page.text).toMatch(/\bisLeading\b/);
    expect(page.text).toMatch(/\btricksWon\b/);
  });
});

describe("TST-045 the play page makes no network call and uses no raw HTML injection (REQ-101 / RVW-099)", () => {
  const FORBIDDEN: readonly { rule: string; pattern: RegExp }[] = [
    { rule: "network call (REQ-101)", pattern: /\b(?:fetch|XMLHttpRequest|WebSocket)\b/ },
    { rule: "raw HTML injection (RVW-099)", pattern: /dangerouslySetInnerHTML/ },
  ];

  it("TST-045 no play-page module references a network primitive or dangerouslySetInnerHTML", () => {
    const violations: string[] = [];
    for (const { file, text } of pageSources()) {
      for (const { rule, pattern } of FORBIDDEN) {
        const match = pattern.exec(text);
        if (match) violations.push(`${file}: ${rule} — matched “${match[0]}”`);
      }
    }
    expect(violations, `play-page violations:\n${violations.join("\n")}`).toEqual([]);
  });
});
