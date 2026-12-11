---
gse:
  type: alignment
  sprint: 8
  branch: gse/sprint-08/integration
  traces:
    derives_from: [PLN-008]
    decided_by: []
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 8

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-09/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 26 |
| REQs added this sprint           | 0 |
| REQs changed this sprint         | 8 |
| REQs retired this sprint         | 0 |
| TSTs added this sprint           | 18 |

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — every carried REQ already carries its `**Feature:**` slug.

Sprint 8 added **no new REQ ids** and retired **none**: the 10 sprint-8 tasks amended existing REQs (REQ-007/008/009/010/013/014/016/020, each `**Changed:** sprint 8`). REQ-002 and REQ-103 gained a new test link (`tested_by` TST-114 / TST-113) without a `**Changed:**` bullet update — a LOW artefact nit, not a lost id.

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run against the seeded `sprint-09/reqs.md`, `docs/sprints/` and `docs/archive/`._

**No problem found.** (`project-audit.py --check traceability` → `findings: []`.)

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices), one line each._

- **Architecture Overview** — added the sprint-8 view-changes paragraph (trick-result overlay, compact blind-hand pane, newest-first history, in-match help, seat-coloured points, blind extended to the final round, online view parity).
- **Component Diagram** — added the `src/online → src/play` edge (the online view reuses the local components — DES-027).
- **Interface Contracts** — added the sprint-8 selectors/display helpers (`isBlindRound`, `visibleHandFor`, `bidVsMax`, `beatsCurrentTrick`, `sortByValueDescending`, `currentTrickBest`, `cardColor`); the projector contract was updated at FIX (RVW-935).
- **Data Model** — added the `seatColors` row (the single seat-index → tint mapping — DES-026).
- **Shared State** — no change.
- **Technology Choices** — added the sprint-8 rendering-safety line (every player-supplied string renders as a React text node — RVW-913).

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID  | Question                 | From file   |
|--------|--------------------------|-------------|
| OQ-009 | The online live verification — the lobby seats/bots + a real two-human match in a browser (`resolves_in: TESTS`) | `docs/sprints/sprint-07/open-questions.md` |

_Resolved at sprint 8 and not carried: OQ-007 (DEC-037), OQ-008 (DEC-038), OQ-010 (accepted-deferred)._

## REQ id guard

No REQ id lost: OK

> `project-audit.py --check traceability` reports `findings: []` against the seeded `sprint-09/reqs.md` — no REQ id present in an earlier `reqs.md` is missing from the carried file. No override DEC- was needed.
