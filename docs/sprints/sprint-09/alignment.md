---
gse:
  type: alignment
  sprint: 9
  branch: gse/sprint-09/integration
  traces:
    derives_from: [PLN-009]
    decided_by: []
  status: done
  created: "2026-12-12"
  updated: "2026-12-12"
---

# Alignment — Sprint 9

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-10/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 28 |
| REQs added this sprint           | 2 |
| REQs changed this sprint         | 4 |
| REQs retired this sprint         | 0 |
| TSTs added this sprint           | 17 |

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — every carried REQ already carries its `**Feature:**` slug.

Sprint 9 added **two new REQ ids** — **REQ-021** (feature `likes`, the "Leave a like" guestbook) and **REQ-108** (feature `likes`, the public-write-endpoint security NFR) — and **retired none**. Four REQs gained a `**Changed:** sprint 9` bullet: **REQ-007** (the bid/tricks pane in every round incl. blind — AC10 de-scoped, AC11 added; DEC-050), **REQ-008** (the entry menu gains the "Leave a like" control), **REQ-014** (the points panel reduced to a lean leaderboard — DEC-048), **REQ-105** (a **third** listed `src/` network client, `src/likes/client.ts` — DEC-045). **REQ-013 AC3** was also edited (DEC-048 supersedes it), but its `Changed` bullet still reads `sprint 8` — a LOW artefact nit, not a data error; recorded here so the next `/gse:reqs` reconciles it. **REQ-002 and REQ-103** gained new test links (`tested_by` TST-114 / TST-113..114) without a `**Changed:**` bullet — the same LOW-class nit carried from sprint 8.

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run against the seeded `sprint-10/reqs.md`, `docs/sprints/` and `docs/archive/`._

**No problem found.** (`project-audit.py --check traceability` → `findings: []`, exit 0.)

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices), one line each — folded into the seeded `sprint-10/design.md`._

- **Architecture Overview** — added the sprint-9 worked delta: parity made **structural** (shared `BoardChrome` + `phrases.ts`, boundary overlay, inert + focus, live-region bid/result) and the lean in-match UI (sr-only status, seat-coloured history, lean leaderboard, pane in every round, bid-vs-max during play); added the **guestbook** (the persistent likes JSON store + the bounded public endpoint).
- **Component Diagram** — added the likes nodes (`server/likes/{store,router}.ts`, `src/likes/client.ts`, `src/play/LikesDialog.tsx`), the shared `server/http/origin.ts` guard and `src/play/BoardChrome.tsx` + `phrases.ts`.
- **Interface Contracts** — added the sprint-9 engine selectors (`trickStatus`, `orderedSeats`, `roundComplete`, `displayedRound`), the shared view seams, and the **likes API** + the likes client.
- **Data Model** — added `Like` and `LikesFile`; `seatTextColors` (added at sprint 9) retained.
- **Shared State** — added the `likes_store` row (server-authoritative, persistent).
- **Technology Choices** — added the likes store (JSON file on the persistent volume; atomic, fail-closed) and the likes endpoint (+ `TRUST_PROXY` explicit, `/data` provisioned).

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID  | Question                 | From file   |
|--------|--------------------------|-------------|
| OQ-009 | The online live verification — the lobby seats/bots + a real two-human match in a browser (`resolves_in: TESTS`); the **served-build half is closed** (TST-131), the **browser half is deferred** (Playwright off, DEC-018) | `docs/sprints/sprint-09/reqs.md` (originally `docs/archive/sprint-07/open-questions.md` — the sprint dir was archived at the sprint-9 close) |

_Resolved at sprint 9 and not carried: none new (OQ-007/OQ-008/OQ-010 were resolved at sprint 8 — DEC-037/DEC-038/accepted-deferred)._

## REQ id guard

No REQ id lost: OK

> `project-audit.py --check traceability` reports `findings: []` against the seeded `sprint-10/reqs.md` — no REQ id present in an earlier `reqs.md` is missing from the carried file. No override DEC- was needed.
