---
gse:
  type: release
  sprint: 1
  version: "0.1.0"
  tag: v0.1.0
  commit: "923d620"
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    implements: [TASK-001, TASK-002, TASK-003, TASK-010]
    derives_from: [PLN-001]
---

# Release — Sprint 1 (v0.1.0)

## Overview

Sprint 1 delivers the **rules engine** of *Thirty-Two* — a pure, framework-free TypeScript module
(`src/game/`) with no UI. It deals a 3-round match from a 32-card deck, resolves tricks by value then
suit (no ties), tracks turn order, and scores the round and match (draws included). A recurring
per-sprint feature document (Markdown → HTML, one diagram per feature) ships alongside it.
Delivered to `main` via a `--no-ff` sprint merge; tagged **v0.1.0**.

## What's New

**Features**
- **Deck, shuffle and dealing** (TASK-001, REQ-001) — `createDeck`, `shuffle` (Fisher–Yates, seeded RNG), `dealRound`
- **Trick resolution** (TASK-002, REQ-002) — `compareCards`/`resolveTrick`: value first, then suit rank (♥<♦<♠<♣); no ties
- **Round & match scoring** (TASK-003, REQ-003) — `scoreRound`/`scoreMatch`: most tricks → most rounds → draw
- **Turn order** (TASK-003, REQ-005) — random first leader, alternating rounds, winner leads next
- **Match composition** (added in FIX, RVW-025) — `playRound`/`playMatch` (`src/game/play.ts`)
- **Sprint feature document** (TASK-010, REQ-004) — `features.md` + rendered `features.html`, one SVG diagram per feature

**Improvements**
- Player identity is **role-agnostic** (DEC-008/DEC-009): aliases `Player1`/`Player2` (extensible to `PlayerN`), display names deferred to TASK-011
- Test suite grew to **44 tests** across unit / integration / policy levels; **98.48% line coverage** on `src/game/`
- Framework-free boundary now **enforced** by a policy test (TST-018), and the docs ship in the Docker build context

**Bug Fixes**
- RVW-023 — `docs/` removed from `.dockerignore` (the build's test stage had failed)
- RVW-030 — `scoreRound`/`scoreMatch` now reject an alias outside the duel
- RVW-033 — scoring fixtures made internally consistent

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | 44 / 44 passing (exit 0) · `TCP-001` |
| Coverage (`src/game`, lines) | 98.48 % (floor 60 %) |
| Review findings | 33 total — 4 HIGH fixed · 13 MEDIUM resolved · 16 LOW open (non-blocking) |
| Health score | see `status.yaml → health` |
| Security findings | none HIGH/MEDIUM (design pass + code review) |

## Known Issues

- **RVW-039 (accepted, DEC-011)** — the sprint-2 preview scaffold (`src/GamePreview.tsx`, `GamePreviewMain.tsx`, `preview.html`) is committed in `src/`, unreferenced by the app; it becomes the TASK-005 base.
- **16 LOW findings** remain open (cosmetic/upkeep): redundant non-null assertions, a duplicated test fixture, `export *` breadth, comment nits, rule-numbering divergence, etc.
- **`scoreMatch` trusts `Round.winner`** without cross-checking its tricks (noted at RVW-033; not changed).
- **LLM opponent** (`OQ-003`, TASK-009) — deferred to the last sprint; that sprint must run the key-handling security review.

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine only — pure functions with tests | 4/4 tasks · 4/4 points · v0.1.0 |
