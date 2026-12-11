---
gse:
  type: learning
  id: LRN-006
  sprint: 5
  status: done
  topic: "The measurement substrate — a check that matches nothing reports a false pass"
  created: "2026-12-11"
  updated: "2026-12-11"
  language: en
  traces:
    derives_from: [RVW-620, RVW-540, RVW-542, DEC-020]
---

# LRN-006 — The measurement substrate (tooling truth-in-measurement)

**Origin:** Sprint 5's review. The `truth-in-measurement` lesson (LRN-004) had been about *tests and tokens* naming something other than what they verify. Sprint 5 extended the same failure mode to the **tooling that measures the project**: `project-audit.py`'s traceability check parses TST headings with `^#{1,3}` (exactly **H3**), but every `test-strategy.md` in the project used **H4** (`#### TST-NNN`). The parser matched **nothing** — so it computed an **empty** TST→REQ map and reported a **pass** for the TST links it was supposed to check. The check ran; it just never read anything.

## Why it matters

A deterministic check is trusted *because* it is deterministic. But a parser that matches zero inputs is deterministic and useless — it reports the **absence of evidence as evidence of absence**. This is the most dangerous class of false pass: it is silent, it is green, and it repeats every sprint. Two consequences:

1. **The reverse-trace recurrence (RVW-068→107→108→159→540, now 5×)** was never caught by the check that DEC-020 introduced *to catch it* — the check had been structurally blind the whole time. The 4th and 5th recurrences were only caught by a human-directed `requirements-analyst`/devil's-advocate pass.
2. **Declared-but-missing tests** (four TSTs written in the strategy but never implemented) went uncaught because the declared-vs-implemented check was not part of the review pipeline, and the parser-scope bug hid the rest.

## The rule

> **When a deterministic check is the last line of defense, verify it reads what it claims.** A check whose parser/globs can silently match nothing is worse than no check: it launders the gap into a green report.

## How to apply

- **Prove the check sees data before trusting its silence.** Seed one known violation and confirm the check reports it (a falsification test for the *checker*, not just the code). For the audit: the H4/H3 drift would have been caught by a fixture with one `### TST-` link.
- **Match the artifact to the canonical template.** The template says `### TST-` (H3); the strategies had drifted to H4. Normalizing the headings fixed the *symptom*; the *cause* is that nothing asserted the format. Add a format assertion.
- **The same truth-in-measurement discipline applies to the meta-level.** LRN-004 said *a test must name what it verifies*; LRN-006 says *a check must read what it claims to check*.
- **Prefer checks over humans for the recurring classes.** The reverse-trace and declared-vs-implemented classes recurred precisely because the deterministic backstop was (silently) inert. A working check would have caught both at REVIEW.

## Carried forward

- `config.yaml → review.custom_checks` gains: *reverse traces cover **changed** REQs*; *TST heading format is H3*; *run the declared-vs-implemented TST check before REVIEW*.
- **TASK-033** (REQ-102 validation + retire TST-009/010/011) and **TASK-034** (a deterministic checker: the changed-REQ trace + the H3 assertion) in the pool.
