// @vitest-environment node
// TST-085 — the online layer runs the REAL engine and keeps SQL parameterised (REQ-016).
// Source: docs/sprints/sprint-06/test-strategy.md (TST-085), DES-018/DES-019/REQ-016 AC5.
//
// Two invariants, checked textually over `server/online/**` and `src/online/**`:
//   1. the rule engine is IMPORTED from `src/game/` and never re-implemented server-side — so
//      the authoritative rules cannot silently drift from the client's;
//   2. every SQL statement is a prepared statement with bound parameters (no value is ever
//      concatenated into SQL) — the DES-019 injection defence.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Every `.ts`/`.tsx` source under a directory, recursively, with a repo-relative path. */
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

/** The engine's rule names — none may be DEFINED outside `src/game/`. */
const RULE_DECL =
  /(?:function|const|let|var)\s+(compareCards|resolveTrick|decideCard|decideBid|legalBids|legalBidsFor|biddingOrder|validateBid|scoreRound|scoreMatch|meanRank|equalisingBid|rankLabel|cardId|createDeck|dealRound|shuffle|nextSeat|resolveTrick)\b/;

/** Imports that are allowed without being the engine: node builtins and express. */
const ALLOWED_EXTERNAL = /^(?:node:|express$)/;

describe("TST-085 the online layer imports the engine; it does not re-implement a rule (REQ-016)", () => {
  const serverSources = sourcesUnder(path.join(ROOT, "server", "online"));
  const clientSources = sourcesUnder(path.join(ROOT, "src", "online"));
  const all = [...serverSources, ...clientSources];

  it("TST-085 scans a non-empty source set (guard against a vacuous scan)", () => {
    expect(serverSources.length).toBeGreaterThan(0);
  });

  it("TST-085 no online module re-implements an engine rule (server or client)", () => {
    const violations: string[] = [];
    for (const { file, text } of all) {
      const match = RULE_DECL.exec(text);
      if (match) violations.push(`${file}: defines ${match[1]} locally`);
    }
    expect(violations, `local rule re-implementation:\n${violations.join("\n")}`).toEqual([]);
  });

  it("TST-085 the server's only non-relative imports are node builtins and express", () => {
    const violations: string[] = [];
    for (const { file, text } of serverSources) {
      for (const match of text.matchAll(/from\s+["']([^"']+)["']/g)) {
        const specifier = match[1]!;
        const relative = specifier.startsWith(".");
        if (!relative && !ALLOWED_EXTERNAL.test(specifier)) {
          violations.push(`${file}: imports "${specifier}" (rules come from src/game only)`);
        }
      }
    }
    expect(violations, `unexpected server online imports:\n${violations.join("\n")}`).toEqual([]);
    // not vacuously clean: the online layer really imports the engine
    expect(
      serverSources.some(({ text }) => /from\s+["'][^"']*src\/game[^"']*["']|from\s+["']\.\.\/\.\.\/src\/game/.test(text)),
    ).toBe(true);
  });

  it("TST-085 the online client imports no rule module (it renders the server's projection)", () => {
    const violations: string[] = [];
    for (const { file, text } of clientSources) {
      for (const match of text.matchAll(/from\s+["']([^"']+)["']/g)) {
        const specifier = match[1]!;
        // The client may type-import the engine SURFACE — the barrel `../game` or its explicit
        // `../game/index.js` form (RVW-705 makes that explicit import the shared protocol's
        // source) — but must not reach into a deep game MODULE (`../game/trick`, …).
        const isGamePath = /(^|\/)game\//.test(specifier);
        const isGameBarrel = /(^|\/)game\/index(?:\.[cm]?[jt]s)?$/.test(specifier);
        if (isGamePath && !isGameBarrel) violations.push(`${file}: deep game import "${specifier}"`);
      }
    }
    expect(violations, `deep game imports in the online client:\n${violations.join("\n")}`).toEqual([]);
  });
});

describe("TST-085 all SQL uses bound parameters (REQ-016 AC5, DES-019)", () => {
  it("TST-085 db.ts prepares statements with ? placeholders and never interpolates a value", () => {
    const text = readFileSync(path.join(ROOT, "server", "online", "db.ts"), "utf8");
    // placeholders are used (the bound-parameter style)
    expect(text, "the store must use ? placeholders").toMatch(/VALUES \(\?, \?, \?, \?\)/);
    expect(text, "the store must bind parameters on reads").toMatch(/WHERE code = \?/);
    // no template-literal interpolation anywhere in the SQL module (a value can never be spliced in)
    expect(text, "no value may be interpolated into SQL via ${...}").not.toContain("${");
    // prepared statements are used, not ad-hoc string SQL
    expect(text).toMatch(/\.prepare\(/);
  });
});
