---
gse:
  id: "PLN-006"
  type: plan-summary
  sprint: 6
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  mode: full
  version: "0.6.0"
  tag: v0.6.0
  commit: "cd86f89"
  traces:
    derives_from: [PLN-006]
    implements: [TASK-037, TASK-028, TASK-038]
---

# Sprint Plan Summary — Sprint 6

> Read-only archive of `.gse/plan.yaml` at delivery.

## Goal

Online multiplayer — a second human plays over the network, selectable from the menu as a separate "Play online" mode, backed by a persistent store.

## Budget

| | Points |
|---|---|
| Total | 7 |
| Consumed | 7 |
| Remaining | 0 |

**Over-budget override (DEC-031):** config budget is **4**; the sprint ran **7** — the user's explicit "plan everything, go very quick" directive. The epic reverses INT-001 (DEC-032).

## Tasks delivered

| Task | Title | Complexity | Status |
|------|-------|-----------|--------|
| TASK-037 | Introduce a database (persistence) | 3 | delivered |
| TASK-028 | Online multiplayer | 3 | delivered |
| TASK-038 | Menu: a "Play online" mode | 1 | delivered |
| *(TASK-039)* | v0.5.1 hotfix — the pause menu returns to the main menu | 1 | delivered |

## Activity flow

`collect` (15:02) → `assess` (15:02) → `plan` (15:03) → `reqs` / `design` / `tests` (fast, 15:05) → `produce` (the epic, one isolated agent) → `review` (3 perspectives + DA) → `fix` (online hardening + REQ/STACK reconciliation) → `deliver` (v0.6.0)

- **Skipped:** none.
- **Inserted:** `fix` (1 HIGH + 6 MEDIUM). A **v0.5.1 hotfix** (TASK-039) rode the sprint after a user bug report.

## Scope changes

| When | Trigger | Change | Budget |
|---|---|---|---|
| 15:03 | sprint-open | the whole epic (3 tasks) — over-budget (DEC-031) | +3 over 4 |
| — | user bug report | + TASK-039 (the main-menu hotfix, delivered as v0.5.1) | +1 (round-trip) |

## Coherence summary

`budget_pressure` (7 vs 4). No velocity risk (all delivered). One note (RVW-750): the v0.5.1 hotfix rode the sprint-6 branch, tracked as its own TASK-039.

## Risks (realised / closed)

- **The INT-001 reversal** — recorded (DEC-032) with a design + security pass; the hidden-state invariant held (0 security HIGH).
- **The "phantom-artefact" review misread** — the reviewers read a tree that didn't carry the sprint's docs; fixed by landing the docs on the integration (`c3a1cfd`).
- **The DoS surface the design named** — closed at FIX (TTL/GC, room + SSE caps, rate limit).

## Outcome metrics

| Metric | Value |
|--------|-------|
| Velocity | 3/3 epic tasks + the hotfix delivered (7 pts) |
| Review findings density | 13 / 4 tasks |
| Review → fix rounds | **1** (all HIGH+MEDIUM resolved; 1 class rejected) |
| Tests at close | 230 (34 files) |
| Decisions | DEC-031..033 |
