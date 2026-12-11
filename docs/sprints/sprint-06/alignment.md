---
gse:
  type: alignment
  sprint: 6
  branch: gse/sprint-06/integration
  traces:
    decided_by: [DEC-031, DEC-032, DEC-033]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 6

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-07/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 22 (REQ-001, 002, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015, **016, 017** + REQ-101…105, **106**) |
| REQs added this sprint           | 3 (**REQ-016** online play, **REQ-017** the "Play online" menu mode, **REQ-106** server-side persistence) — all `**Status:** draft` |
| REQs changed this sprint         | 1 (**REQ-105** — the client-only clause **scoped to the local mode**; the online client is the one listed exception, DEC-032) |
| REQs retired this sprint         | 0 (**REQ-003** remains retired from sprint 5, superseded by REQ-011) |
| TSTs added this sprint           | 9 (**TST-079…087** — TST-079/085 in the strategy, **TST-086** the v0.5.1 hotfix test, **TST-087** the room TTL/GC reclaim test added at FIX) |

_Feature slugs inferred during carry-over (REQs that had none):_ none — the three sprint-6 REQs already carry slugs (`online-play`, `online-menu`, `persistence`).

## Requirements ↔ Tests

_Residual of the `traceability` check (`python3 .opencode/tools/project-audit.py --check traceability --json`), run at consolidation: **1 MEDIUM + 3 LOW, no HIGH** — the same shape as every prior sprint._

| Severity | Finding | IDs |
|----------|---------|-----|
| MEDIUM | **Active Must REQ without a single validating TST** — REQ-102 (a maintainability **meta**-NFR: "every rule is covered by an automated test") has no `**Validates:**`/`**Implements:**` TST; it is satisfied by the coverage report (≥ 60 % lines) | REQ-102 ↔ (none) |
| LOW ×3 | **TSTs pointing at a retired REQ** — TST-009/010/011 in `docs/sprints/sprint-01/test-strategy.md` still carry `**Validates:** REQ-003`, now retired (superseded by REQ-011) | TST-009/010/011 ↔ REQ-003 (retired) |

**Active REQs without a validating test:** **REQ-102** only (the carried meta-NFR — same shape as every prior alignment, **not a regression**; its substantive coverage is the `src/game/**` + `src/play/**` coverage floor plus TST-001..018, TST-065/066/067, TST-070). All four findings are owned by **TASK-033** (pool).

**Reverse-trace gap on the sprint-6 REQs (a link gap, *not* a coverage gap — and invisible to the deterministic check).** REQ-016, REQ-017 and REQ-106 carry `**Traces:** … tested_by (—)` in `docs/sprints/sprint-06/reqs.md` and are **absent from the Traceability Matrix** (which ends at REQ-105), although TST-079..087 **do** declare them via `**Validates:** REQ-016/017/106`. The deterministic check reports **no** finding here (it checks TST→REQ and Must-REQ-*without*-TST; it does not read a REQ's own `tested_by` bullet). This is the **6th** occurrence of the reverse-trace class (RVW-068 → 107 → 108 → 159 → 540/621 → **this**) — the same changed/added-REQ case the sprint-5 recommendation (and **TASK-034**) was meant to cover. **Recommendation:** sync at the next `/gse:reqs`; deliver **TASK-034** (the changed-REQ case + the parser-scope assertion). The copied seed keeps the delivered state faithfully (`tested_by (—)`), so the gap remains visible to the next REQS rather than being silently patched.

_Bidirectional traceability (this sprint's review):_ the sprint-6 **HIGH RVW-700/721/746** (REQ-106's promised "bounded window" unimplemented — `deleteRoom` dead) is now **implemented** (a `updatedAt`-based TTL sweep, default 30 min) and **covered by TST-087**; the other new TSTs validate the new surface — TST-079/080/082/085 → REQ-016, TST-083 → REQ-017, TST-081/084/087 → REQ-106, TST-086 → REQ-008 (the hotfix).

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md, one line each._

> **Artefact-lag note (P15 — High confidence).** The **sprint-6 `design.md` carried its six overview sections unchanged from sprint 5** — the Architecture Overview still read *"the serving layer is unchanged from sprint 4 (static-only express, DES-011) — the revision adds no server surface"* and the Component Diagram's server node was *"express, static-only (unchanged)"* — even though sprint 6 **added** `server/online/` + `src/online/`. The overview described (correctly) the sprint-5 system, so the delivered design overview **lagged the code by one sprint** (the recurring "artefacts lag the code" family: RVW-027 → 072 → 118/119 → 560 → **this**). The consolidation below **reconciles the overview to the delivered online architecture** in the seeded `sprint-07/design.md` (per Step 4.5.1: "updated in place, so the latest design.md is always complete").

- **Architecture Overview** — now describes the **online server layer**: a stateful, **server-authoritative** layer (`server/online/` — `db`, `room`, `router`) holds the full `MatchSession`; the framework-free engine (`src/game/`) runs **server-side unchanged**; each client is thin (POST intents, render the pushed view). The local match stays **client-only** (the INT-001 reversal is scoped to the online mode, DEC-032). State is persisted in a **`node:sqlite`** store.
- **Component Diagram** — the placeholder `server/ — express, static-only` is replaced by the **online layer** (`server/online/{db,room,router}.ts`) fed by the same pure engine, with a new client side (`src/online/{client,protocol}.ts`) and the menu's "Play online" entry (`REQ-017`).
- **Interface Contracts** — added: the create/join room API, the SSE stream `GET /api/online/rooms/{code}/events` (each client receives **only its own projection**), the `POST …/play|bid` intent endpoints (validated through the engine's `RuleError`), and the client protocol type shared with the server.
- **Data Model** — added the **room** row (unguessable code, serialised match state, `updatedAt` for the TTL sweep, sha-256 **token hashes** — never plaintext), the per-player **projection**, and the store seam (`node:sqlite`). The engine-side types are unchanged.
- **Shared State** — the online match state now lives **server-side** (the room); the server is the single source of truth and clients hold only their own projection. The local `overlay` / `match_settings` / `match_view` state is unchanged.
- **Technology Choices** — added **SSE** (express-native) as the server→client channel and **`node:sqlite`** (Node 22 built-in) as the store — **no new dependency** (DEC-033, preserving DEC-018); express is extended (not replaced). `node:sqlite` is **experimental**; the image is a floating `node:22-alpine` (an open hardening item → TASK-040).

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID | Question | From file |
|-------|----------|-----------|
| (none) | — | — |

_All open questions remain resolved: OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — deferred to the TASK-009 sprint), OQ-004 (DESIGN, sprint 4), OQ-005 and OQ-006 (DESIGN, sprint 5). The sprint-6 fast-track raised none, so `sprint-07/`'s seeded reqs.md and design.md carry none._

## REQ id guard

No REQ id lost: **OK** — all 23 REQ ids present at the sprint-6 close (22 active + **REQ-003** retired, id reserved) are carried into `docs/sprints/sprint-07/reqs.md`; no HIGH "REQ id lost" finding. Highest ids and next free: the **sprint-6 ids** were **REQ-016 / REQ-017 / REQ-106** (functional / functional / NFR), **TST-079…087**, **DES-018…020**, **DEC-031…033**; the highest ids now are **REQ-106** → next **REQ-018** (functional) / **REQ-107** (non-functional); **TST-087** → next **TST-088**; **DES-020** → next **DES-021**; **DEC-033** → next **DEC-034**.

## Next-sprint seeding (Step 4.5.1)

_Written to `docs/sprints/sprint-07/` with `status: seeded`, `carried_from: 6`, `sprint: 7`._

| File | Content |
|------|---------|
| `reqs.md` | Complete current state: the **22 active REQs** (REQ-001…017, REQ-101…106) with Feature/Status/Since/Changed filled, plus **REQ-003 retired**; no pending Open Questions carried. The sprint-6 REQs (016/017/106) carry `tested_by (—)`, preserved faithfully (see the reverse-trace note above). |
| `design.md` | System overview **only** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices) — carried from sprint 6 and **reconciled to the delivered online architecture** (see the artefact-lag note above); **no DES-/Inform decisions**. |
| `test-strategy.md` | `## Test Strategy` + `## Test Data` **only**; no TST definitions carried (they stay in their sprint) — any TST references use **H3** headings. |

_`sprint-07/` held no non-seeded files before this consolidation, so nothing was overwritten._

> **Consolidation note.** Sprint 6's compound is the **first since sprint 4** to run on a sprint that itself ran a full compound the sprint before — the sprint-4 gap (recorded in `sprint-05/methodology-feedback.md`) did **not** recur. `docs/sprints/sprint-05/` retains its `compound.md` / `methodology-feedback.md` / `alignment.md`; sprint 6's are written now.
