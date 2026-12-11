// Deterministic docs / traceability checker (TASK-034).
//
// A tiny, dependency-free Node module that runs two checks over a GSE project's sprint
// artefacts and returns findings. It exists because the project's `project-audit.py` (the
// GSE-One tool) is blind to two classes the sprints kept hitting:
//
//   1. TST heading FORMAT — every `test-strategy.md` TST entry must use an H3 heading
//      (`### TST-NNN`), the format the audit's own parser assumes. An H4 (`#### TST-NNN`)
//      silently drops the link, so the checker asserts the format the parser needs.
//   2. the changed/added-REQ REVERSE-TRACE — a REQ that changed (or was added) in the current
//      sprint must list, in its own `**Traces:** … tested_by (…)` bullet, every TST of the
//      current sprint that declares `**Validates:** REQ-NNN`. The audit checks TST→REQ and
//      Must-REQ-without-TST; it never reads a REQ's own bullet, so this class (recurring 6×)
//      slipped through unseen.
//
// Usage:
//   node tools/check-docs.mjs [projectRoot]        # prints findings, exits 1 if any
// The self-test (tests/tools/check-docs.test.ts) seeds violations to prove it reads data.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** A finding: severity, category, the file it concerns, and a human message. */
// { severity: "HIGH"|"MEDIUM"|"LOW", category: "heading-format"|"reverse-trace", file, message }

const TST_HEADING = /^(#{1,6})\s+(TST-\d+)\b/;
const REQ_HEADING = /^###\s+(REQ-\d+)\b/;

/** The TST entries of a test-strategy.md: id → { level, line } across all headings. */
function tstHeadings(text) {
  const found = [];
  text.split(/\r?\n/).forEach((line, index) => {
    const m = TST_HEADING.exec(line);
    if (m) found.push({ id: m[2], level: m[1].length, line: index + 1 });
  });
  return found;
}

/**
 * Check 1 — every `### TST-NNN` heading uses exactly H3. Anything shallower/deeper is a
 * format finding (a LOW), because the audit's parser only reads exactly-three-hash headings.
 */
export function checkHeadingFormat(text, file) {
  const findings = [];
  for (const { id, level, line } of tstHeadings(text)) {
    if (level !== 3) {
      findings.push({
        severity: "LOW",
        category: "heading-format",
        file,
        message: `${id} uses an H${level} heading (line ${line}); test-strategy.md TST entries must be H3 (\`### ${id}\`)`,
      });
    }
  }
  return findings;
}

/** The `{ id, since, changed[], testedBy[] }` of every REQ block of a reqs.md. */
export function parseReqs(text) {
  const reqs = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const heading = REQ_HEADING.exec(line);
    if (heading) {
      current = { id: heading[1], since: "", changed: [], testedBy: [] };
      reqs.push(current);
      continue;
    }
    if (current === null) continue;
    const since = /^\s*-\s*\*\*Since:\*\*\s*(.*)$/i.exec(line);
    if (since) {
      current.since = since[1];
      continue;
    }
    const changed = /^\s*-\s*\*\*Changed:\*\*\s*(.*)$/i.exec(line);
    if (changed) {
      current.changed.push(changed[1]);
      continue;
    }
    const traces = /^\s*-\s*\*\*Traces:\*\*\s*(.*)$/i.exec(line);
    if (traces) {
      const tested = /tested_by\s*\(([^)]*)\)/i.exec(traces[1]);
      if (tested) {
        current.testedBy.push(
          ...tested[1]
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        );
      }
    }
  }
  return reqs;
}

/** The TST → set-of-REQ-it-validates links of a test-strategy.md (only H3 TST sections). */
export function parseTstValidates(text) {
  const map = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const heading = TST_HEADING.exec(line);
    if (heading) {
      current = heading[1].length === 3 ? heading[2] : null;
      if (current !== null && !map.has(current)) map.set(current, new Set());
      continue;
    }
    if (current === null) continue;
    const validates = /\*\*Validates:\*\*\s*(.*)$/i.exec(line);
    if (validates) {
      for (const req of validates[1].match(/REQ-\d+/g) ?? []) map.get(current).add(req);
    }
  }
  return map;
}

/** True when a `Since:`/`Changed:` value names sprint `n` (e.g. "sprint 7 — …"). */
function mentionsSprint(value, n) {
  return new RegExp(`\\bsprint\\s+${n}\\b`, "i").test(value ?? "");
}

/**
 * Check 2 — the changed/added-REQ reverse-trace. For each REQ that changed (or was added) in
 * sprint `sprint`, every TST of that sprint declaring `**Validates:** REQ-NNN` must appear in
 * the REQ's own `tested_by (...)` bullet; a missing id is a MEDIUM finding.
 */
export function checkReverseTrace(reqsText, tstText, sprint, file) {
  const findings = [];
  const reqToTsts = new Map();
  for (const [tst, reqs] of parseTstValidates(tstText)) {
    for (const req of reqs) {
      if (!reqToTsts.has(req)) reqToTsts.set(req, new Set());
      reqToTsts.get(req).add(tst);
    }
  }
  for (const req of parseReqs(reqsText)) {
    const changedThisSprint =
      mentionsSprint(req.since, sprint) || req.changed.some((value) => mentionsSprint(value, sprint));
    if (!changedThisSprint) continue;
    const expected = reqToTsts.get(req.id) ?? new Set();
    const missing = [...expected].filter((tst) => !req.testedBy.includes(tst));
    if (missing.length > 0) {
      findings.push({
        severity: "MEDIUM",
        category: "reverse-trace",
        file,
        message: `${req.id} changed in sprint ${sprint} but its tested_by bullet omits ${missing.join(", ")}`,
      });
    }
  }
  return findings;
}

/** The `docs/sprints/sprint-NN` directories under `root`, ascending by sprint number. */
function sprintDirs(root) {
  const base = path.join(root, "docs", "sprints");
  if (!existsSync(base)) return [];
  return readdirSync(base)
    .filter((name) => /^sprint-\d+$/.test(name))
    .map((name) => ({ number: Number(name.slice("sprint-".length)), dir: path.join(base, name) }))
    .sort((a, b) => a.number - b.number);
}

/** Run every check over `root`'s sprint artefacts and return the findings (possibly empty). */
export function runChecks(root) {
  const findings = [];
  let latest = null;
  for (const { number, dir } of sprintDirs(root)) {
    const strategy = path.join(dir, "test-strategy.md");
    if (existsSync(strategy)) {
      findings.push(
        ...checkHeadingFormat(
          readFileSync(strategy, "utf8"),
          path.relative(root, strategy).split(path.sep).join("/"),
        ),
      );
    }
    const reqs = path.join(dir, "reqs.md");
    if (existsSync(reqs)) latest = { number, dir, reqs };
  }
  if (latest !== null) {
    const strategy = path.join(latest.dir, "test-strategy.md");
    findings.push(
      ...checkReverseTrace(
        readFileSync(latest.reqs, "utf8"),
        existsSync(strategy) ? readFileSync(strategy, "utf8") : "",
        latest.number,
        path.relative(root, strategy).split(path.sep).join("/"),
      ),
    );
  }
  return findings;
}

function main() {
  const root = process.argv[2] ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const findings = runChecks(root);
  if (findings.length === 0) {
    process.stdout.write("check-docs: no findings\n");
    return;
  }
  for (const finding of findings) {
    process.stdout.write(`[${finding.severity}] ${finding.category}: ${finding.file} — ${finding.message}\n`);
  }
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
