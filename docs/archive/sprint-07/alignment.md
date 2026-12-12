---
gse:
  type: alignment
  sprint: 7
  branch: gse/sprint-07/integration
  traces:
    decided_by: [DEC-034, DEC-035]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 7 (the final sprint)

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-08/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | **26** (REQ-001, 002, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, **018, 019, 020** + REQ-101…105, 106, **107**) |
| REQs added this sprint           | **4** — **REQ-018** (mobile UI), **REQ-019** (LLM opponent), **REQ-020** (blind round 1) — functional / functional / functional — and **REQ-107** (a player-supplied API key never leaves the browser) — the NFR; all `**Status:** draft` |
| REQs changed this sprint         | **5** — **REQ-001** (the deck **reshuffled each round**; the round card counts form the **pyramid** `1..M, M..1`, `M = min(8, ⌊32/players⌋)` — per-round distinctness), **REQ-009** (the help/pause copy derived from the session, not a hard-coded "3 rounds" — RVW-801/806), **REQ-010** (AC1 amended by REQ-020 for round 1), **REQ-007** (AC1 amended by REQ-020; the mobile layout target), **REQ-105** (the scope clause must name the second `src/` network module `src/game/llm.ts` — RVW-809, an amendment owed) |
| REQs retired this sprint         | 0 (**REQ-003** remains retired from sprint 5, superseded by REQ-011) |
| TSTs added this sprint           | **9** (**TST-088** mobile, **TST-089** the LLM key policy, **TST-090** the LLM fallback, **TST-091** the blind round 1, **TST-092** the pyramid + per-round distinctness, **TST-093** the coverage floor, **TST-094** the docs-checker self-test, plus the sprint-7 specs) |

_Feature slugs inferred during carry-over (REQs that had none):_ none — the sprint-7 REQs already carry slugs (`mobile-ui`, `llm-opponent`, `blind-round`).

## Requirements ↔ Tests

_Residual of the `traceability` check, run at consolidation. The deterministic check reports no HIGH; the findings below are the carried shape plus the sprint-7 reverse-trace recurrence._

| Severity | Finding | IDs |
|----------|---------|-----|
| MEDIUM | **Active Must REQ without a single validating TST at the REQ level** — **REQ-102** (a maintainability **meta**-NFR: "every rule is covered by an automated test") has no `**Validates:** REQ-102` link in its own `tested_by` bullet; the deterministic check reports it as uncovered. Its **substantive** coverage is the coverage floor (≥ 60 % lines) plus the sprint-7 policy tests **TST-093** (the coverage floor) and **TST-094** (the docs-checker self-test). Same shape as every prior alignment — **not a regression**. | REQ-102 ↔ (none at the REQ level) |
| LOW ×3 | **TSTs pointing at a retired REQ** — TST-009/010/011 in `docs/sprints/sprint-01/test-strategy.md` still carry `**Validates:** REQ-003`, now retired (superseded by REQ-011). | TST-009/010/011 ↔ REQ-003 (retired) |

**Active REQs without a validating test:** **REQ-102** only (the carried meta-NFR — same shape as every prior alignment). Every **sprint-7 REQ is covered**: **REQ-018 → TST-088**, **REQ-107 → TST-089**, **REQ-019 → TST-090**, **REQ-020 → TST-091**; and **REQ-001 → TST-092** (the pyramid). The four residual findings (REQ-102 + TST-009/010/011) are owned by **TASK-033**.

**Reverse-trace on the sprint-7 and carried sprint-6 REQs — the 7th recurrence (a link gap, *not* a coverage gap).** At review time the sprint-7 REQs' own `tested_by` and the **carried** sprint-6 REQs (REQ-016/017/106) were unsynced (RVW-842/846) — the "sync" commit did not reach the carried file — and the deterministic check was **blind** to a changed/added REQ's own `tested_by` bullet (it checks TST→REQ and Must-REQ-*without*-TST). This is the reverse-trace class recurring a **7th** time (RVW-068 → 107 → 108 → 159 → 540/621 → 742/746 → **this**). The links are now **synced** (the REQ blocks and the Traceability Matrix carry them); the carried `sprint-08/reqs.md` keeps them faithfully. **Recommendation:** complete **TASK-034** (the changed/added-REQ case + the parser-scope assertion + the seeded-violation self-test) so an 8th recurrence is caught mechanically.

_Bidirectional traceability (this sprint's review):_ the headline **HIGH RVW-800/820** (the shipped **CSP blocked the browser-direct LLM call** → REQ-019 AC2 unmet in the deployed artefact) was fixed (the served CSP now carries `connect-src … https://api.openai.com`); the other HIGHs were process/measurement (the flaky suite RVW-840, the inert checker RVW-841, the unsynced traces RVW-842/846, the unadvanced backlog RVW-843).

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md, one line each._

> **Artefact-lag note (P15 — High confidence).** The sprint-7 `design.md` carried its six overview sections from sprint 6 and **still described the sprint-6 system** (it named no LLM adapter, no pyramid rounds, no mobile breakpoint), even though sprint 7 added all three. This is the recurring "artefacts lag the code" family (RVW-027 → 072 → 118/119 → 560 → 706 → **this**). The consolidation below **reconciles the overview to the delivered v0.7.0 system** in the seeded `sprint-08/design.md` (per Step 4.5.1: "updated in place, so the latest design.md is always complete").

- **Architecture Overview** — now names the **client LLM adapter** (`src/game/llm.ts`, a second `src/` network module, browser→provider direct with an in-memory key and a rule-based fallback) **and** the **online server layer** (`server/online/`, server-authoritative, SSE, `node:sqlite`); it also describes the **pyramid rounds** (per-round reshuffle; `1..M, M..1`) and the **mobile breakpoint**.
- **Component Diagram** — the LLM adapter node (`src/game/llm.ts → api.openai.com`) is added beside the pure engine and the session; the local play page gains the mobile breakpoint; the online lobby (seats + bots) is noted.
- **Interface Contracts** — added the LLM adapter entry (`decideCardWithLlm`, falling back to `decideCard`) and `visibleHandFor` (the blind round 1); the engine gains `roundCardCounts` (the pyramid); the room-create call now carries `playerCount` + `bots`.
- **Data Model** — added the in-memory **`LlmKey`** (never persisted/logged/rendered/proxied); the `Rng` note gains the per-round reshuffle; the `Room`/`Projection` rows are unchanged from sprint 6.
- **Shared State** — a new row for **`llm_key`** (memory-only, never reaches storage or the project's server); the `match_settings` row now carries `displayNames` + `llmKey`. The online `room_state` and the local overlay state are unchanged.
- **Technology Choices** — added the **browser-direct provider `fetch`** (key in an `Authorization` header; no proxy; no new dependency; the CSP allows the provider origin) and the **CSS-only mobile breakpoint**; the CSP + non-root container are noted.
- **Security Notes** (sprint 7 addition, not one of the six) — the LLM key handling (memory-only; no storage/log/DOM/URL/server exposure; the prompt carries public info only; the provider call is browser-direct, so the **provider's CORS** is the remaining gate → OQ-007).

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md / open-questions.md._

| OQ ID | Question | From file |
|-------|----------|-----------|
| OQ-007 | The **LLM provider CORS** wall — the browser-direct call may be blocked by the provider's CORS regardless of the CSP (verify or proxy) | `docs/sprints/sprint-07/open-questions.md` |
| OQ-008 | The **online DB volume/TTL** decision — rooms are ephemeral in the container | `docs/sprints/sprint-07/open-questions.md` |
| OQ-009 | The **online live verification** — the lobby seats/bots + a real two-human match | `docs/sprints/sprint-07/open-questions.md` |
| OQ-010 | **TASK-018** (compact the backlog) — deferred | `docs/sprints/sprint-07/open-questions.md` |

_Earlier open questions stay resolved: OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — resolved at sprint 7, the TASK-009 sprint, with the key-handling security review), OQ-004 (DESIGN, sprint 4), OQ-005 and OQ-006 (DESIGN, sprint 5 — DEC-030 / DEC-027)._

## REQ id guard

No REQ id lost: **OK** — all **27** REQ ids (26 active + **REQ-003** retired, id reserved) are carried into `docs/sprints/sprint-08/reqs.md`; no HIGH "REQ id lost" finding. **Sprint-7 ids:** **REQ-018 / REQ-019 / REQ-020** (functional) + **REQ-107** (non-functional); **TST-088…096**; **DES-021 / DES-022 / DES-023**; **DEC-034 / DEC-035**. Highest ids now and next free: **REQ-107** → next **REQ-021** (functional) / **REQ-108** (non-functional); **TST-096** → next **TST-097**; **DES-023** → next **DES-024**; **DEC-035** → next **DEC-036**.

## Next-sprint seeding (Step 4.5.1)

_Written to `docs/sprints/sprint-08/` with `status: seeded`, `carried_from: 7`, `sprint: 8`. The carried open questions were also written to `docs/sprints/sprint-07/open-questions.md`._

| File | Content |
|------|---------|
| `reqs.md` | Complete current state: the **26 active REQs** (REQ-001…020, REQ-101…107) with Feature/Status/Since/Changed filled, plus **REQ-003 retired**; the Traceability Matrix and Quality Coverage Matrix carried; the sprint-7 REQs' `tested_by` **kept** (REQ-018/019/020/107); the four carried open questions listed (OQ-007…010). |
| `design.md` | System overview **only** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices) — carried from sprint 7 and **reconciled to the delivered v0.7.0 system**; the **Architecture Overview describes both the online server layer and the client LLM adapter**. **No DES-/Inform decisions carried.** |
| `test-strategy.md` | `## Test Strategy` + `## Test Data` **only**; no TST definitions carried (they stay in their sprint) — TST references use **H3** headings; the **LLM-CORS** and the **online live verification** carried as gaps. |

> **Consolidation note.** `docs/sprints/sprint-07/` held **no** `compound.md` / `alignment.md` / `methodology-feedback.md` before this consolidation (the sprint ran straight through REVIEW → FIX → DELIVER → deploy); all three are written now, plus `open-questions.md`. `docs/sprints/sprint-08/` did not exist and is newly seeded. `sprint-07/reqs.md` etc. are left untouched (only added to).
