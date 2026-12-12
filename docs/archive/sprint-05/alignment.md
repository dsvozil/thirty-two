---
gse:
  type: alignment
  sprint: 5
  branch: gse/sprint-05/integration
  traces:
    decided_by: [DEC-026, DEC-027, DEC-028, DEC-029, DEC-030]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 5

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-06/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 19 (REQ-001, 002, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015 + REQ-101…105) |
| REQs added this sprint           | 6 (REQ-010, 011, 012, 013, 014, 015) |
| REQs changed this sprint         | 8 (REQ-001, 002, 005, 006, 007, 008, 009, 102 — each `**Changed:** sprint 5`) |
| REQs retired this sprint         | 1 (REQ-003 — superseded by REQ-011) |
| TSTs added this sprint           | 18 (TST-061…077, plus TST-078 defined at FIX) |
| TSTs retired / superseded         | RETIRED: TST-009/010/011 (REQ-003). SUPERSEDED: TST-050/051 → TST-075. RE-SCOPED: TST-017 → REQ-001/002/005 |

## Requirements ↔ Tests

_Residual of the `traceability` check (`project-audit.py --check traceability`), as recorded at FIX in `docs/sprints/sprint-05/review.md § Fix resolution`: **1 MEDIUM + 3 LOW, no HIGH**._

| Severity | Finding | IDs |
|----------|---------|-----|
| MEDIUM | **Active Must REQ without a single validating TST** — REQ-102 (a maintainability **meta**-NFR: "every rule is covered by an automated test") has no `**Validates:**`/`**Implements:**` TST; it is satisfied by the coverage report (≥ 60 % lines) plus TST-001..018, TST-065/066/067, TST-070 | REQ-102 ↔ (none) |
| LOW ×3 | **TSTs pointing at a retired REQ** — TST-009/010/011 in `docs/sprints/sprint-01/test-strategy.md` still carry `**Validates:** REQ-003`, now retired (superseded by REQ-011) | TST-009/010/011 ↔ REQ-003 (retired) |

_Interpretation (P15 — High confidence):_ **REQ-102** is the **carried meta-REQ** (present since sprint 1) with no dedicated `**Validates:**` link — the **same shape** as every prior sprint's alignment, **not a regression**; the substantive `must`-REQ coverage holds (REQ-001/002/005/006/010/011/012 each have passing tests, REQ-101/103/104/105 too). The 3 LOW are a **freeze-override doc edit** on sprint-01's strategy (retire/re-point the ids). All four are owned by **TASK-033** (pool). No `must` REQ is uncovered by tests as a class.

_Bidirectional traceability (fixed at FIX):_ the **REVIEW HIGH RVW-540/621** was that the sprint-5 **changed/added** REQs shipped with unsynced `tested_by` bullets / matrix cells — the **5th** occurrence of the reverse-trace lag (RVW-068 → 107 → 108 → 159 → 540/621). FIX synced every sprint-5 REQ's `tested_by` bullet **and** matrix cell (REQ-001→061/062; REQ-002→063; REQ-005→064; REQ-006→068/069; REQ-007→072/073/077; REQ-008→071/078; REQ-009→075, dropping TST-050/051; REQ-010→065/066; REQ-011→067; REQ-012→070; REQ-013→073; REQ-014→074; REQ-015→069/071; REQ-102→+065/066/067/070). The matrix is now bidirectional for every active REQ.

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md, one line each._

- **Architecture Overview** — the deck is a numeric **rank 7..14** + `rankLabel` (DEC-027); the engine generalises **in place to 2–5 players** (DEC-028); a **bidding phase** precedes each round and the match is scored by **points** (DEC-029).
- **Component Diagram** — the session node's phase machine gains `bidding` (and `botTurn` → `othersTurn`); the `PlayPage` node gains the bidding controls, the cleared table, the history panel and the points panel; the serving layer is unchanged (DES-011).
- **Interface Contracts** — the deck types (`Rank`, `rankLabel`), the N-player `Trick`/`dealRound`/rotation, the prediction/points API (`biddingOrder`, `legalBids`, `validateBid`, `scoreRound`, `scoreMatch`), and the bot's `decideBid`; the session gains `bids`, `roundScores`, `placeBid`, `legalBids`, `tricksWon`, `scoredPoints`; reconciled at FIX (RVW-560/561/625 — `scoreMatch(rounds)`, `validateBid(...,isLast)`).
- **Data Model** — added `Rank` (7..14), `Bid`, `Difficulty`, the N-player `Deal`/`Trick`, `MatchResult.points`, and the extended `MatchSession`; `hands` remains PRIVATE.
- **Shared State** — extended with `match_settings` (`{ playerCount, difficulty }`) beside the `overlay` state (REQ-008/012/015); the `match_view` reducer now holds hands, bids, the trick, history and points.
- **Technology Choices** — unchanged stack (React 19 + Vite + Vitest + Testing Library; **no new dependency** — DEC-018/027); ranks render as text via `rankLabel`; the coverage floors (≥ 60 % on `src/game/**` and the `src/play/**` layer) are unchanged.

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID | Question | From file |
|-------|----------|-----------|
| (none) | — | — |

_All open questions are resolved: OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — deferred to the TASK-009 sprint), OQ-004 (DESIGN, sprint 4), **OQ-005 and OQ-006 (DESIGN, sprint 5 — DEC-030 / DEC-027)**. No `status: pending` entries remain in `docs/intent.md`, `sprint-05/reqs.md` or `sprint-05/design.md`, so `sprint-06/`'s seeded reqs.md and design.md carry none._

## REQ id guard

No REQ id lost: OK — all 20 REQ ids present at the sprint-5 close (19 active + REQ-003 retired, id reserved) are carried into `docs/sprints/sprint-06/reqs.md`; no HIGH "REQ id lost" finding. Highest ids and next free: **REQ-105** → next **REQ-016** (functional) / **REQ-106** (non-functional); **TST-078** → next **TST-079**; **DES-017** → next **DES-018**; **DEC-030** → next **DEC-031**.

## Next-sprint seeding (Step 4.5.1)

_Written to `docs/sprints/sprint-06/` with `status: seeded`, `carried_from: 5`, `sprint: 6`._

| File | Content |
|------|---------|
| `reqs.md` | Complete current state: the 19 active REQs (REQ-001…015, REQ-101…105) with Feature/Status/Since/Changed filled, plus REQ-003 retired; no pending Open Questions carried. |
| `design.md` | System overview **only** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices) — carried over, updated to the delivered rank deck + N-player engine + bidding/points; **no DES-/Inform decisions**. |
| `test-strategy.md` | `## Test Strategy` + `## Test Data` **only**; no TST definitions carried (they stay in their sprint) — the seeded strategy's TST references use H3 headings. |

_`sprint-06/` held no non-seeded files before this consolidation, so nothing was overwritten._

> **Consolidation note (sprint-4 gap).** `docs/sprints/sprint-04/` has **no `compound.md`, `methodology-feedback.md` or `alignment.md`** — COMPOUND was **skipped** for sprint 4 in this session (sprint 4 was delivered as v0.4.0 with its findings deferred to TASK-024). Sprint-4's lessons therefore survive only in `sprint-04/review.md`. This is recorded as a methodology observation in `sprint-05/methodology-feedback.md` (Theme E).
