---
gse:
  type: compound
  sprint: 6
  branch: gse/sprint-06/integration
  traces:
    derives_from: [TASK-037, TASK-028, TASK-038, TASK-039, DEC-031, DEC-032, DEC-033, RVW-700, RVW-701, RVW-746, RVW-748]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 6

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> **Methodology feedback:** [methodology-feedback.md](methodology-feedback.md) — the observations below gathered into structured `[METH-FEEDBACK]` entries.

> _Sprint 6 (Full mode) delivered the **online-multiplayer epic** to `main` under tag `v0.6.0` (delivery commit `cd86f89`) — **4 TASKs delivered** (TASK-037 the store, TASK-028 online multiplayer, TASK-038 the "Play online" mode, plus the TASK-039 v0.5.1 hotfix), **7/7 complexity points against a budget of 4** (an explicit Hard-guardrail override, DEC-031), and **deployed live** (the online API answers `201` in production). **230 tests**, typecheck 0, build 0; the review found **13 findings (1 HIGH · 6 MEDIUM · 6 LOW)** across **3 isolated perspectives + the devil's advocate**; FIX resolved all HIGH+MEDIUM. DEC-031…033 recorded._
>
> **_The headline is a first, a false alarm, and a recurrence — all three true at once._** The first: the project's **first genuinely new capability in three sprints** — a server-backed, **server-authoritative** online mode — shipped honestly in **one pass** (the hidden-state invariant held, 0 security HIGH). The false alarm: the review's loudest finding — the devil's advocate's **4 HIGH "the REQ/DEC/DES/TST are fabricated; no sprint was ever opened"** (RVW-740/741/742/743) — was **REJECTED by evidence**: the artefacts exist and are committed, but the **reviewers had read the integration worktree, whose `docs/` + `.gse/` were the stale *seeded* copies** (the branch predated the REQS/DESIGN commits — `f32914a` was not an ancestor). The charge was false, **but it exposed a real defect the orchestrator owned**: a code branch that does not carry its own requirements **reads as if the requirements were invented.** And the recurrence: the **reverse-trace class** returned in a new form — the sprint-6 REQs' own `tested_by` links were never synced and the deterministic check is blind to it — and the **over-budget norm** recurred for a second consecutive sprint (7 vs 4, after sprint 5's 13 vs 4).

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **A real server-backed, server-authoritative feature — in one pass** — the deployed online mode keeps each player's hidden hand private (the per-player projection, DES-019); **0 security HIGH**; parameterised SQL, CSPRNG room codes, SHA-256 token hashes. The online API answers **201** in production. | A hard thing (networked, hidden-state multiplayer) done honestly the first time — the single most important invariant (**no opponent hand crosses the wire**) held, verified by TST-082 with a non-vacuity guard | Yes — server-authoritative + per-player projection |
| **Zero new dependency held for a server + DB epic** — **SSE** (express-native) for the server→client push and **`node:sqlite`** (Node 22 built-in) for the store (DEC-033), preserving the project's strictest standing rule (DEC-018) | DEC-018 survived its hardest test — a real push channel and a real database with no new package | Yes — prefer platform built-ins before a dependency |
| **The pure engine ran server-side unchanged** — intents are validated through the **same** `src/game/` module; a policy test (TST-085, with a vacuous-scan guard) proves **no rule was re-implemented** server- or client-side | DEC-001's single-source-of-truth boundary held across a brand-new deployment seam; the epic added no second rule path | Yes — route validation through the pure core |
| **INT-001 reversed in place and *scoped*** — the client-only clause was superseded **for the online mode only** (DEC-032); the local match stays client-only; **REQ-105** was scoped (not retired) to name the one online client | A project-level constraint changed with a **recorded decision**, not silently, and the change was bounded to the new mode | Yes — reverse scope, don't erase |
| **The fast-track still produced committed artefacts** — REQ-016/017/106, DES-018..020, DEC-032/033 and TST-079..087 **exist and are committed** (the basis of the rejected HIGH); the guardrails held under the compression | The condensation (REQS/DESIGN/TESTS in one turn) did **not** skip an artefact — but see Theme D in Axe 2 | Partly — the artefacts exist; their step-fidelity is an open question |
| **End-to-end evidence, not just local green** — 230/230 tests, typecheck 0, build 0; the devil's advocate re-ran the suite and verified the **live host** (`/` → 200; the online API; a 404 for unknown `/api`) | The delivery evidence is a running system, not a test count | Yes — a production smoke at DELIVER |
| **The review → fix converged in one round** — the HIGH + 6 MEDIUM were resolved at FIX (a room **TTL/GC** window, **max-rooms** + per-room **SSE** caps, a per-IP **rate limit**, **security headers**, a shared **protocol type** + contract test, STACK.md/Dockerfile reconciled, REQ-105 amended) | All HIGH+MEDIUM closed in a single fix pass; nothing was left ambiguous | Yes — one fix round |
| **The real defect the false alarm exposed was fixed** — the sprint's docs + `.gse` state were **landed on the integration** (`c3a1cfd`) so the docs travel with the code | Co-review restored: the sprint's REQS/DESIGN/DEC/TST now sit beside the code they describe | Yes — land the docs on the code branch before REVIEW |
| **Delivery hygiene** — `--no-ff` sprint merge, tag `v0.6.0`, backup tags; **deployed live** | A reproducible, running release | Yes — every DELIVER |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **The review read a stale substrate** — the sprint's `docs/` + `.gse/` did **not** travel with the code branch; the integration predated the REQS/DESIGN commits (`f32914a` **not** an ancestor), so its `docs/` + `.gse/` were the **seeded sprint-5 copies**. The reviewers (correctly, from what they could see) reported the sprint-6 provenance as **fabricated** (RVW-740..743, **REJECTED**). | The sprint docs were committed to `main`, not to the integration branch; **nothing guarantees the review tree carries the artefacts it is asked to co-review** | Land the sprint's reqs/design/test-strategy + `.gse` state on the integration **before** REVIEW (done at FIX, `c3a1cfd`); make "the review tree == the artefacts' tree" an explicit **pre-REVIEW precondition**. Follow-up → pool + methodology feedback (Theme A) |
| **Over-budget norm (2nd consecutive)** — **7 vs 4** (DEC-031), after sprint 5's **13 vs 4** (DEC-026) | The 4-point calibration is a **recommended-but-overridable one-question Gate** with no escalating brake; the user again chose scope over calibration | Re-anchor `budget_per_sprint`; add the stronger brake (>2× → a **mandated partial-delivery plan** or a second confirmation). Follow-up → methodology feedback (Theme C) |
| **The online view shipped minimal** — no trick-history / bidding helper; parity deferred | A scope/velocity trade: the epic's value is the **transport + trust model**, not the online UI | **TASK-040** (online hardening residual) in the pool |
| **Residual hardening** — rate-limit/CSRF depth, a **cross-instance fan-out** assumption (single-process in-memory listener map), `node:sqlite` **experimental** on a **floating `node:22-alpine`**, the DB **ephemeral** in the container | The FIX **bounded** the DoS surface but did not finish the hardening; several are accepted trade-offs | **TASK-040**; pin the image by digest; declare the DB volume (or accept ephemeral) |
| **A known test flake** — `online-view.test.tsx` under parallel load (passes in isolation) | New async UI under jsdom is timing-sensitive | **TASK-040** |
| **The sprint-6 REQs' reverse-trace was not synced** — REQ-016/017/106 carry `tested_by (—)` and are **absent from the Traceability Matrix**, although TST-079..087 declare them via `**Validates:**`. The deterministic check is blind to it (it checks TST→REQ and Must-REQ-*without*-TST, **not** the REQ-side bullet). | The sprint-5 lesson — *a check must cover the changed/added REQ's own links* — was **proposed but not yet engineered** (TASK-034) | Sync at the next `/gse:reqs`; deliver **TASK-034** (the changed-REQ case + parser scope). Follow-up → pool |
| **The carried design overview lagged the code by a sprint** — sprint-6 `design.md` still read *"the serving layer is unchanged from sprint 4 (static-only express, DES-011) — the revision adds no server surface"* and its Component Diagram's server node was *"express, static-only (unchanged)"*, even though the epic **added** `server/online/` + `src/online/`. (RVW-706 touched the edge of this — "state the single-process invariant in DESIGN".) | The six overview sections are **hand-carried**; a new deployment surface at PRODUCE is not reconciled until someone reads it; the sprint was fast-tracked, so no step owned the reconciliation | **Reconcile the overview to the delivered online system** — done in the seeded `sprint-07/design.md` at this consolidation. Follow-up → pool (a "design overview matches the code" check, an existing `custom_check` candidate) |

> **Cross-sprint trend (the reason this sprint's lesson is a *new variant*, not a new class).** Across sprints 1–5 the two live recurring classes were the **reverse-trace sync** (5×) and **truth-in-measurement** (a blind check reads as a pass — sprint 5's H4/H3 drift). Sprint 6 adds a **third variant of the same family**: the *measurement instrument itself read stale input* — the review read a checkout whose docs were the seeded copies, so it **manufactured false provenance**. The recurring weakness is **still never the code** (stable and honest, DA-verified each sprint); it is **the substrate that measures and links the code** — a check that looks past the changed case, a parser that matches nothing, and now a **review that reads the wrong tree**.

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Reverse an intent constraint in place and *scope* it** — INT-001's client-only clause was superseded **for the online mode only** (DEC-032); the local match stays client-only, and REQ-105 was **scoped** (not retired) to name the single online client. The same "generalise in place, don't shim" instinct as DEC-028, applied to a **project-level constraint**. Apply whenever a constraint must change without invalidating the rest of the system.
2. **Server-authoritative with per-player projections** — the server owns the full match state; each push carries **only that player's view** (DES-019), so the hidden-state invariant is enforced **structurally**, not by review. Apply to any feature where one participant must not see another's secret state (the excluded alternatives — P2P and a trusting relay — leak it).
3. **Platform built-ins before a dependency** — **SSE** + **`node:sqlite`** delivered a real push channel and a real database with **zero new dependencies** (DEC-033), preserving DEC-018. Apply before reaching for `ws` / `better-sqlite3`.
4. **Reuse the pure core across a new seam** — the framework-free engine ran **server-side unchanged**; TST-085 (policy) proves no rule was re-implemented on either side. Apply whenever a feature adds a new deployment surface: route validation through the existing pure module rather than duplicating a rule.
5. **Land the artefacts with the code (NEW)** — a review reads a *checkout*; if the sprint's REQS/DESIGN/DEC/TST do not travel with the code branch, a branch-local review sees **fabricated provenance**. Land the sprint docs on the integration **before** REVIEW (`c3a1cfd`). Apply at every sprint where docs are committed on `main` separately from code.

### Best Practices Confirmed

1. **Multi-perspective review with converging-signal ranking** — 3 perspectives + the DA; the one HIGH was corroborated across all three, which is why it led.
2. **The devil's advocate as an integrity net — including *rejecting* a false HIGH from evidence** — the fabrication charge was disproved by `git merge-base --is-ancestor f32914a gse/sprint-06/integration → NO` plus the artefacts' presence on `main`; the discipline converted a false alarm into a real, subtler defect. **A review must be able to be wrong, and the methodology must prove it from evidence.**
3. **Gate decisions with consequence horizons + an excluded alternative** — DEC-032 (P2P and a trusting relay excluded — both leak the hands), DEC-033 (`ws` + `better-sqlite3`, and a file store, excluded).
4. **A project-level constraint is reversed by a DEC, not by silence** — DEC-032 records the INT-001 reversal, and **scopes** it.
5. **An intent supersession is a pointer, not an edit** — INT-001 is not rewritten; a reconciliation note points at the new REQs (REQ-016/106), exactly as sprint 5 did for the deck/players/scoring.
6. **Security by construction** — CSPRNG room codes, room-scoped tokens (SHA-256 hashed, never stored in plaintext — TST-084 asserts this), parameterised SQL, per-player projections, security headers.
7. **Production evidence, not just local green** — 230/230 + a live-host smoke (the online API answers `201`).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Scope changes` / `## Coherence summary`, with the corrective action for future sprints. **Bold marks lessons that RECURRED** — a recurrence is itself a lesson._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **The review read a stale tree — the sprint's docs did not travel with the code branch** (RVW-740/741/742/743/744 — rejected as a *producer* finding; the co-review gap is real) | REVIEW co-reviews the sprint's **artefacts against the sprint's code** | The integration branch predated the REQS/DESIGN commits (`f32914a` not an ancestor); its `docs/` + `.gse/` were the **seeded sprint-5 copies**, so the DA reported REQ-016/106, DES-018/019, TST-079 as **non-existent** ("no sprint opened"). Disproved from evidence; the real defect is that **a code branch without its requirements reads as fabricated** | **RECURRENCE (the reverse-trace + truth-in-measurement family, one level up — the *reviewer's* substrate).** Land the sprint docs on the integration before REVIEW (done, `c3a1cfd`); make "review tree == artefacts' tree" a **pre-REVIEW precondition** (follow-up → pool). |
| **The sprint-6 REQs' own reverse-trace was not synced** — REQ-016/017/106 `tested_by (—)` + no matrix rows, though TST-079..087 declare them | Every **added/changed** REQ carries its `tested_by` bullet + matrix cells before delivery | The deterministic check is **blind** (it sees the TSTs exist and the Must-REQs are covered; it does not read a REQ's own bullet); the sprint-5 proposal to cover the changed-REQ case (**TASK-034**) was not yet engineered | **RECURRENCE (6th reverse-trace occurrence).** Sync at the next `/gse:reqs`; deliver **TASK-034** (changed-REQ case + parser scope). |
| **The over-budget norm recurred** — 7 vs 4 (DEC-031), after sprint 5's 13 vs 4 | The sprint budget is a **Hard guardrail** | The 4-point Gate was overridden again at the first ask; no escalating brake | **RECURRENCE (2nd consecutive over-budget sprint).** Re-anchor `budget_per_sprint`; add the stronger brake (Theme C). Follow-up → methodology feedback. |
| **The fast-track compressed REQS/DESIGN/TESTS into one turn** | REQS, DESIGN and TESTS are **separate, identifiable activities** (non-fusion) | The flow shows `reqs`/`design`/`tests` at `15:05` (one turn); the artefacts **exist and are committed**, but the review could not read them — because of the stale-tree defect above | **NEW observation.** Audit whether the compressed run met each activity's steps; pilot a "land the docs" step. Follow-up → methodology feedback (Theme D). |
| **A known test flake shipped** — `online-view.test.tsx` under parallel load | The suite is **deterministic** | The new async UI test is timing-sensitive under parallel load; passes in isolation | Tracked by **TASK-040**; not a delivery blocker (documented in the release notes). |
| **The carried design overview lagged the code** — `design.md` still described a **static-only** server after the epic added `server/online/` | The six overview sections are updated **in place** so the latest design.md is always complete | The overview was carried unchanged from sprint 5 (RVW-706 only touched the edge — the single-process invariant); the delivered design described the **wrong architecture** | **RECURRENCE of the "artefacts lag the code" family (RVW-027 → 072 → 118/119 → 560 → this).** Reconcile the overview at PRODUCE/TESTS closure, not only at DESIGN; done for the carry-over at this consolidation. |
| **`node:sqlite` experimental on a floating `node:22-alpine`** | The runtime is **pinned** for reproducibility | The ≥ 22.13 lower bound is **unverified**; the build's test stage is the only smoke check | **NEW.** Pin the image by digest + a build-time smoke check → **TASK-040** (RVW-747). |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **Online hardening residual → TASK-040** — rate-limit/CSRF depth, a **cross-instance fan-out** (single-process in-memory listener map), the **minimal online view** (no trick-history/bidding helper), and the **known flake** (`online-view.test.tsx`) | The online mode **works but is neither at parity nor fully hardened** | **TASK-040** (pool, `should`, 3 pts) |
| **`node:sqlite` is experimental on a floating `node:22-alpine`** — the ≥ 22.13 bound unverified | A base-image bump could break the store with no build-time guard beyond the test stage | **TASK-040**: pin by digest + a build smoke check (RVW-747) |
| **The DB is ephemeral in the container** (no volume) | Rooms **vanish on redeploy** | **TASK-040**: declare the volume or accept ephemeral (RVW-704/749) |
| **The sprint-6 REQs' reverse-trace unsynced** (REQ-016/017/106) | The next changed/added REQ can recur a **7th** time | Sync at `/gse:reqs`; **TASK-034** (checker changed-REQ case + parser scope) |
| **Residual traceability audit → TASK-033** — 1 MEDIUM (REQ-102) + 3 LOW (TST-009/010/011 → retired REQ-003) | No HIGH; the substantive must-REQ coverage holds | **TASK-033** (pool) |
| **Pre-existing security advisories → TASK-031/032** — no CSP on the static host (RVW-520); the container runs as root (RVW-521) | Both sit on **files the epic now touches** (`server/`, `Dockerfile`) — more relevant now, not less | **TASK-031/032** (pool) |
| **The sprint-4 findings remain open → TASK-024** (`must`) — 1 HIGH + 9 MEDIUM | A pre-existing review backlog | **TASK-024** (pool, `must`) |
| **The LLM opponent (TASK-009)** still owes a dedicated key-handling security review (OQ-003) | Deferred by design | **TASK-009** |

> **Backlog candidates for next sprint (for the orchestrator to add — NOT created here):**
> 1. **A pre-REVIEW tree-freshness check** (`artefact_type: test` or `config`) — assert the sprint's `reqs/design/test-strategy` + the relevant `.gse/` state are **ancestors of the branch under review** (or land them first). This is the engineering of this sprint's new lesson (Theme A).
> 2. **Extend the deterministic reverse-trace check to a changed/added REQ's own `tested_by` bullet + matrix cell, with the parser-scope assertion** — this is **TASK-034**, already in the pool; **re-prioritise it** (the 6th recurrence proves the case is live).
> 3. *(Optional)* A **production-smoke step at DELIVER** — the epic proved its value (the live host returned 200 / the online API `201`); make it a recorded preflight.
>
> **Already in the backlog pool — no new item needed:** **TASK-040** (online hardening residual), **TASK-024** (sprint-4 findings, `must`), **TASK-031/032** (security advisories), **TASK-033** (residual audit), **TASK-034** (checker self-test — re-prioritise), **TASK-009** (LLM opponent).

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-008 | `review-substrate-freshness` — a measurement (a review, a checker) must read the **same tree** as the artefacts it judges; a stale checkout **manufactures false provenance** | RVW-740..744 (the false "fabricated artefacts" HIGH) + its fix (`c3a1cfd`): the reviewers read the seeded `docs/`/`.gse/` copies |
| LRN-009 | `scoped-reversal` — reverse a **project-level constraint in place and scope it** (INT-001 superseded for the online mode only) rather than erasing or shimming it | DEC-032; REQ-105 scoped to name the one online client |

_LRN ids proposed here; the notes are written by the coach/orchestrator in `docs/learning/` (this delegation writes only under `docs/sprints/`). **LRN-007** (`checks-cover-the-hard-case`, proposed at the sprint-5 close) remains **owed** — it was never written; sprint 6 *reinforces* it (the changed-REQ check gap recurred a 6th time), so it is not a new note._

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint. Full structured entries in [methodology-feedback.md](methodology-feedback.md)._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| The review read a **stale tree** — the sprint's docs + `.gse` did not travel with the code branch; the DA reported the sprint-6 artefacts as **fabricated** (4 HIGH, rejected) | RVW-740/741/742/743/744 (rejected as a producer finding; the **co-review gap is real**); `c3a1cfd`; `review.md` | review-co-location (**NEW variant** of reverse-trace) | HIGH |
| The **sprint-6 REQs' own reverse-trace was unsynced** (REQ-016/017/106 `tested_by (—)`, no matrix rows) — invisible to the deterministic check | `docs/sprints/sprint-06/reqs.md`; TASK-034; sprint-5 Theme A | reverse-trace-check (**RECURRENCE 6th**) | MEDIUM |
| The **over-budget norm recurred** — 7 vs 4 (DEC-031), after 13 vs 4 | DEC-031; `plan-summary.md → ## Budget`; sprint-5 Theme D | budget-guardrail (**RECURRENCE**) | MEDIUM |
| The **fast-track** condensed REQS/DESIGN/TESTS into one turn — the artefacts exist, but did the guardrails *run* and did each step hold? | `plan-summary.md → ## Activity flow`; `status.yaml` activity_history | non-fusion / fast-track | MEDIUM |
| The **truth-in-measurement** class extended to the **review substrate** — the measurement instrument read stale input | the false fabrication HIGH + its fix | truth-in-measurement (tooling → review) | MEDIUM |
| **Deployment evidence is now first-class** — the epic shipped live; a production smoke (`/` 200, online API `201`, unknown `/api` 404) is part of the DA's verification | `release.md`; `review.md` (DA positives) | deployment-evidence (positive) | LOW |
| The DA's value included **rejecting a false HIGH from evidence** (`git merge-base --is-ancestor … → NO`) — the integrity net protects the **producer** too | `review.md` (rejected finding) | review-efficacy (positive) | LOW |
| The **zero-new-dependency rule held for a server + DB epic** (SSE + `node:sqlite`) | DEC-033 | technology-discipline (positive) | LOW |
| P16 counters are **still `0` after six sprints** (`consecutive_acceptances: 0`) — still not falsifiable | `status.yaml` counters | calibration | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — Review co-location: the reviewer's substrate can be stale (NEW variant of the reverse-trace family)** | The DA did its job — it read the tree it was given and reported what it saw; the finding was rejected from evidence; the real defect was fixed (`c3a1cfd`) | A **code branch that does not carry its own requirements** reads as fabricated: the integration predated the REQS/DESIGN commits, so its `docs/`/`.gse/` were the seeded copies. A branch-local review sees **no** sprint-6 provenance | No precondition that the **review tree == the artefacts' tree**; nothing lands the sprint docs on the code branch before REVIEW | Make tree-freshness a **pre-REVIEW precondition** (assert the sprint's artefacts + `.gse` state are ancestors of the review branch, or land them first). The review brief should name **the one tree** it reads |
| **B — The reverse-trace check is still blind to the changed/added REQ's own links (RECURRENCE 6th)** | The deterministic check **ran** and correctly left only REQ-102 + TST-009/010/011 | It checks TST→REQ and Must-REQ-*without*-TST; it does **not** read a REQ's `tested_by` bullet / matrix cell, so REQ-016/017/106's empty links passed unseen (sprint-5's proposed fix — TASK-034 — was never engineered) | The changed-REQ case + the parser-scope assertion are **proposed but not built** | Deliver **TASK-034**: a current-sprint REQ whose `tested_by` omits this sprint's TST ids is a finding; assert the heading format the parser assumes |
| **C — Budget guardrail strength (RECURRENCE, 2nd consecutive)** | The over-scope was flagged at PLAN (orchestrator + coach); DEC-031 records it honestly | The Hard budget Gate is a **one-question, recommended-but-overridable default with no escalating brake**; 7/4 was accepted on the first ask (after 13/4 the sprint before). `budget_per_sprint: 4` no longer describes reality | No "budget_pressure high *and* trending" escalation; no mandated partial-delivery plan | (1) Re-anchor `budget_per_sprint` to the observed norm; (2) when scope > 2× budget, require a **mandated partial-delivery plan** or a second confirmation; (3) re-Gate each scope addition |
| **D — The fast-track compressed the LC02 planning activities (NEW)** | The artefacts (REQ-016/017/106, DES-018..020, TST-079..087) **exist and are committed**; the REQS/DESIGN/TESTS guardrails were not skipped in *output* | REQS, DESIGN and TESTS ran in **one turn** (`15:05`); the review could not read the results — partly the stale-tree defect, partly the compression leaving no *earlier* checkpoint for a reviewer. Whether each activity's steps (elicitation, quality checklist, strategy review passes) genuinely ran is **unverified** | No per-activity checkpoint that a compressed run **completed each step**; non-fusion is hard to audit after the fact | Pilot a **"land the docs on the integration" step** at each of REQS/DESIGN/TESTS so a compressed run still leaves a reviewable trail; audit whether the fast-track's steps ran |
| **E — Truth-in-measurement extended to the review substrate (NEW variant)** | Sprint 3 established name↔measurement (tests/tokens); sprint 5, the same in tooling (the H4/H3 parser) | This sprint the failure was **input**: the review read the **wrong (stale) tree**, so it measured provenance it could not see and reported a false HIGH | A measurement does not assert **which input it read**; a stale checkout is indistinguishable from a truthless producer | **A measurement must record/assert its input** — the review brief names the tree; the tree is verified fresh before the pass |
| **F — Deployment evidence + the DA's positive/negative verification (POSITIVE)** | The epic shipped live; the DA re-ran the suite and the production smoke, and **disproved** a false HIGH from evidence | — (the mechanism worked) | — | Keep the multi-perspective + DA pass; make the **production smoke** a recorded DELIVER step |

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **the sprint-6 raw observations** across the workflow axes (the sprint-5 compound already summarized sprints 0–5; the sprint-6 entries — if any were written before this compound — are the ones to condense) → one summary entry per fired axis. The sprint-0 raw entries and the sprint-1..5 (already summarized) entries remain as-is.

**Coach note — the 6-sprint trend (honest).**
- **`sprint_velocity` — the 4-point calibration is now mostly aspirational:** 4 → 4 → 4 → 4 → **13** → **7** points (two consecutive overrides, DEC-026/DEC-031). Both were **deliberate, governed** breaks (the user chose scope), not accidents — but the reference is no longer 4.
- **`quality_trends` — code quality stayed high and honest; the recurring weakness is the measuring substrate.** HIGH findings: **4 → 0 → 1 → 1 → 2 → 1**; tests: **44 → 62 → 109 → 138 → 194 → 230**; coverage ≈ **96–98 %** (far above the ≥ 60 % floor). Sprint 6's single HIGH (the TTL/GC window) was a genuine code gap, resolved at FIX; the loudest finding was a **false** one.
- **`process_deviation` — the reverse-trace family gained a third variant:** sprint 5 added truth-in-measurement in *tooling*; sprint 6 adds it in the **review substrate** (a stale tree). The class is now: *the check/link/measurement does not read what it claims to read.* Three variants, one lesson.
- **`sustainability` — still degenerate:** every sprint ran as one long session on one or two days; cadence drift remains unobservable (a course context, not a signal).
- **Calibration:** the P16 counters are still `0` after six sprints — **recorded, not recalibrated** (still not falsifiable).

**The 6-sprint signal, in one line:** the recurring failure was **never the code** (stable and honest, DA-verified every sprint) — it was **the substrate that measures and links the code**: a check that looks past the changed case, a parser that matches nothing, and now **a review that reads the wrong tree**. Sprint 6's decisive addition: *a measurement must read — and prove it read — the same tree as the artefacts it judges.*

### Closure Gate Outcome

- **Observations collected:** 9
- **Themes identified:** 6
- **Route chosen:** local export
- **References:**
  - `methodology-feedback.md`: produced
  - `compound-tickets-draft.yaml`: not produced
- **Reason ticket options were not offered:** `config.yaml → github.enabled: false` — per SKILL Step 2.3, only the local-export route is available. An upstream repository resolves (`gse.json → repository`), so GitHub tickets can be proposed later via `/gse:integrate` Axe 2 if the user enables GitHub. **Nothing was submitted.**

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file (proposed) |
|------|-------|--------------------------|-----------|
| LRN-008 | `review-substrate-freshness` — a measurement must read (and prove it read) the same tree as the artefacts it judges; a stale checkout manufactures false provenance | RVW-740..744 (the false fabrication HIGH) + its fix (`c3a1cfd`) | `docs/learning/LRN-008-review-substrate-freshness.md` |
| LRN-009 | `scoped-reversal` — reverse a project-level constraint **in place and scoped** (INT-001 superseded for the online mode only), not erased or shimmed | DEC-032; REQ-105 scoped; the P2P/relay alternatives excluded | `docs/learning/LRN-009-scoped-reversal.md` |

_LRN-003 (`engineering-checks`), LRN-004 (`truth-in-measurement`) and LRN-005 (`ui-domain-seam`) from sprint 3 remain live conventions; sprint 6 **reinforced** LRN-004 (the review-substrate failure is the same name-vs-measurement pathology, now at the input) and **reinforces LRN-007** (owed from sprint 5 — the changed-REQ check gap recurred a 6th time)._

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `engineering-checks` (a corrective action must be executable) | reinforced (sprint 5) | **reinforced** — the check *ran* but had no changed-REQ case; the proposed fix (TASK-034) is still owed | the 6th reverse-trace recurrence |
| `truth-in-measurement` (name ↔ measurement) | reinforced (sprint 5) | **reinforced + extended** — the failure now includes **stale input**: a review that read the wrong tree | the false fabrication HIGH + `c3a1cfd` |
| `in-place generalisation` (a pair → a set) | introduced (sprint 5) | **extended** — applied to a **project-level constraint**: INT-001 reversed in place, scoped to the online mode | DEC-032; REQ-105 scoped |
| `architecture-fitness-functions` (policy tests as enforced rules) | practiced | **reinforced** — TST-085 enforces "the online layer runs the real engine, no rule re-implemented, SQL parameterised", with a vacuous-scan guard | TST-085 |
| `security-by-construction` (invariants enforced structurally) | practiced | **reinforced** — the per-player projection keeps the hidden state from ever crossing the wire; CSPRNG codes, hashed tokens, parameterised SQL | DES-019; TST-082/084/085 |
| `deployment-evidence` (a running system, not a test count) | mentioned | **practiced** — the epic shipped live; the DA verified the production host (200 / 201 / 404) | `release.md`; `review.md` DA |
| `root-cause-discipline` (probe-before-patch) | practiced | **reinforced** — the rejected HIGH was disproved with `git merge-base --is-ancestor`, not asserted | `review.md` rejected finding |

### Proactive LEARN Proposals

1. **A measurement must read its input — and say so** — the sprint's sharpest lesson. The devil's advocate reported four HIGH findings that were **false**, because it read a checkout whose `docs/` and `.gse/` were the seeded copies; the producer was innocent, the *substrate* was stale. *How* a review (or any check) should prove it read the right tree. *(Preamble offered at the next activity start; note `LRN-008` proposed.)*
2. **Reversing a constraint without erasing it** — how INT-001's "client-only" clause was superseded **for the online mode only** (DEC-032), keeping the local match client-only and narrowing REQ-105 instead of retiring it. *Why* a scoped reversal beats a wholesale rewrite. *(Low pressure; note `LRN-009` proposed; DEC-032.)*
3. **Server-authoritative design and the hidden-state invariant** — why a trusted client or a peer-to-peer design leaks the opponent's hand, and how per-player projections make the leak structurally impossible. *(Low pressure; DES-019; TST-082.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — review co-location / tree-freshness (NEW; the false fabrication HIGH) | Local export only (`github.enabled: false`) | GitHub enabled; the pre-REVIEW freshness check can be cited as the resolution |
| Theme B — the changed-REQ reverse-trace case (RECURRING 6th) | Local export only; already owned by **TASK-034** in the pool | GitHub enabled, or the class recurs a 7th time (i.e. TASK-034 not delivered) |
| Theme C — budget guardrail strength (RECURRENCE; 2nd consecutive over-budget) | Local export only; a user-comfort choice | GitHub enabled, or a 3rd consecutive over-budget sprint |
| Theme D — the fast-track compression of REQS/DESIGN/TESTS | Local export only | GitHub enabled, or the fast-track recurs without a "land the docs" step |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 4 TASKs — TASK-037, TASK-028, TASK-038 + the TASK-039 hotfix |
| Complexity consumed | 7 / 7 points (**budget 4 — an over-budget override, DEC-031**) |
| Review findings resolved | 1 HIGH + 6 MEDIUM (+ the fixable LOWs) at FIX; the residual → **TASK-040**; 1 finding class **rejected** (the "fabricated artefacts" misread) |
| Tests at close | 230 / 230 passing (34 files); typecheck 0; build 0; **deployed live** (online API `201`) |
| Decisions | DEC-031…033 |
| Learning notes generated | 2 proposed (LRN-008, LRN-009); LRN-007 owed from sprint 5 |
| Methodology observations / themes | 9 / 6 |
| Health score at close | see `status.yaml → health` (last computed 7.8/10 after the sprint-4 review; the sprint-6 recompute is the orchestrator's Finalize step) |

### Top 3 Takeaways

1. **The first genuinely new capability in three sprints shipped honestly in one pass.** The online epic is a real server-backed, **server-authoritative** feature: the hidden-state invariant held, **0 security HIGH**, **zero new dependency** (SSE + `node:sqlite`), 230 tests and a **live** deployment. DEC-001's purity paid off — the same pure engine ran server-side unchanged, enforced by TST-085. **A hard thing done honestly the first time.**
2. **The loudest finding was FALSE — and that is the lesson.** The devil's advocate's "the REQ/DEC/DES/TST are fabricated; no sprint was ever opened" was **disproved by evidence** (the artefacts are committed on `main`; the branch predated them). But it exposed a **real defect the orchestrator owned**: *a code branch that does not carry its own requirements reads as if the requirements were invented.* Fixed by landing the docs on the integration (`c3a1cfd`). **New variant of the reverse-trace + truth-in-measurement classes: the reviewer's substrate was stale.**
3. **Two trends hardened — and both are about the measuring substrate, not the code.** The **over-budget norm** recurred (7 vs 4, after 13 vs 4; the 4-pt calibration is now mostly aspirational) and the **reverse-trace class** returned a **6th** time (the sprint-6 REQs' own links unsynced, invisible to the check the sprint-5 lesson said to widen). Across six sprints the failure was **never code quality** (stable and honest, DA-verified each sprint) — it was **the check, the link, and now the review tree** that fail to read what they claim to read.
