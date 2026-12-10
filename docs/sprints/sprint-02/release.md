---
gse:
  type: release
  sprint: 2
  version: "0.2.0"
  tag: v0.2.0
  commit: "6ed7e6a"
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    implements: [TASK-004, TASK-014]
    derives_from: [PLN-002]
---

# Release — Sprint 2 (v0.2.0)

## Overview

Sprint 2 delivers the **bot opponent** — a pure, stateless, framework-free strategy function
(`src/game/bot.ts`, `decideCard` / `meanValue`, DEC-013) — completing the duel's second player.
Playing **second** it beats the played card with its lowest winning card; **leading** it plays the lowest
card whose value strictly exceeds the average of the unseen set. It is legal, decides from public
information only, and answers in under a second. A sprint-2 **feature document** ships alongside it.
Delivered to `main` via a `--no-ff` sprint merge; tagged **v0.2.0**.

## What's New

**Features**
- **Bot opponent** (TASK-004, REQ-006) — `decideCard({hand, unseen, playedCard?}) → Card`: second → lowest beating card (else lowest); leading → lowest above the unseen mean (else lowest); empty hand → `RuleError`; local, rule-based, no network/model.
- **Sprint 2 feature document** (TASK-014, REQ-004) — `features.md` + rendered `features.html` + an SVG diagram of the bot's two roles.

**Improvements** (from the review/fix pass)
- One shared **lowest-card helper** (`trick.ts`), reused by `play.ts` and `bot.ts` (no duplicated ordering rule).
- `meanValue([])` now throws `RuleError` (engine-wide boundary convention).
- A **boundary test** pins the strict inequality; a **policy seam test** guarantees core files never import the bot.
- The `src/game/**` policy scan is now **recursive** and matches `https`.

**Bug Fixes**
- TST-025 rewritten (the old "invariance" assertion was tautological — a cheating bot passed it).

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **62 / 62 passing** · `TCP-002` |
| Coverage (`src/game`, lines) | 98.69 % (floor 60 %) |
| Review findings | 18 — 0 HIGH · 9 MEDIUM fixed · 6 LOW fixed · 3 LOW open (non-blocking) |
| Regression | none (sprint 1's 44 tests still green) |
| Health score | see `status.yaml → health` |

## Known Issues

- **RVW-080/081/084 (LOW)** — cosmetic/upkeep: the TST-027 smoke label, TST-028's redundant re-evaluation, and the `unseen` set having no production caller (sprint-3 concern).
- **The leading rule is shallow** (disclosed in `features.md`, RVW-074): the unseen mean is always ≈ 4.1–4.9, so it reduces to *"lead a 5+ if you hold one, else lowest"*, and round 1 (one card) ignores it. Kept as the card's rule.
- **Bot difficulty** (played-card memory) is deferred — **TASK-015**.
- **Advisor ticket #1** was declined and closed; the sprint order was swapped (bot first, page in sprint 3) — **DEC-012**.

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine only — pure functions with tests | 4/4 tasks · v0.1.0 |
| 2 | Bot heuristic — a rule-based opponent (R4) | 2/2 tasks · v0.2.0 |
