---
gse:
  type: compound
  sprint: 5
  branch: gse/sprint-05/integration
  traces:
    derives_from: [DEC-026, DEC-027, DEC-028, DEC-029, DEC-030, RVW-540, RVW-542, RVW-620, RVW-621]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 5

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> **Methodology feedback:** [methodology-feedback.md](methodology-feedback.md) — the observations above gathered into structured `[METH-FEEDBACK]` entries.

> _Sprint 5 (Full mode) delivered the **rules revision** to `main` under tag `v0.5.0` (merge `dbdfd33`, `--no-ff`) — 7/7 tasks delivered **13/13 complexity points against a budget of 4** (an explicit Hard-guardrail override, DEC-026), **194 tests**, overall line coverage **96.56 %** (`src/game` 96.26 %, floor ≥ 60 %). Review found **45 findings (2 HIGH · 11 MEDIUM · ~22 LOW)** across **7 isolated perspectives + the devil's advocate**; FIX resolved all HIGH+MEDIUM. DEC-026…030 recorded._
>
> **_The headline is a double recurrence, named honestly._** The two HIGHs are both recurrences the methodology had already seen: the **reverse-trace sync** failed for the **5th time** (RVW-068 → 107 → 108 → 159 → **540/621**) — this time for the sprint-5 **changed/added** REQs, which the DEC-020 preflight's deterministic audit does not catch; and **four declared-but-missing tests** (TST-068/071/076/077, RVW-542/620) — the sprint-1 "declared but not implemented" class. A third, quieter finding: the entire project's `test-strategy.md` files had `#### TST-` (H4) headings where the template and the project's own `project-audit.py` parser expect `### TST-` (H3) — a **format drift undetected for five sprints** that made the deterministic traceability check blind to the TST links. The genuinely new thing this sprint: the **ATDD discipline never slipped** (acceptance tests committed failing first, then code), the **devil's advocate proved every headline claim sound** (181/181, the rank model, the bidding + no-total-hits incl. *r* = 1, the complete points transition, no surviving two-player assumption), and **seven tasks produced in parallel** merged cleanly — a consequence of an over-budget sprint that delivered rather than collapsed.

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **The rules revision is honest** — the deck is a real rank 7..14 (DEC-027), the engine genuinely generalised in place to 2–5 players (DEC-028), the bidding phase + points model replaced the retired REQ-003 (DEC-029); **194/194 tests**, typecheck 0, build 0, coverage 96.56 %, **no new dependency** (DEC-018) | A correct, honest rewrite of the engine core; the DA independently re-ran the suite (181/181 at review) and confirmed the headline claims against the artefacts | Yes |
| **One engine, N players (the in-place generalisation)** — DEC-028 generalised `Player1/Player2` to `Record<PlayerId, Card[]>` + ordered `Trick` + rotating turn order, **keeping N = 2 a case rather than a branch** | The DA confirmed **no surviving two-player assumption**; the single-source-of-truth engine (DEC-001) is preserved — no shim, no duplicate rule path | Yes — generalise in place, don't shim |
| **The points transition was complete** — `scoreRound`/`scoreMatch` by points (hit = 10 + tricks), `MatchResult` by points → tricks → draw, `roundsWon`/round-count path removed, REQ-003 retired with its tests (TST-009/010/011) and TST-017 re-scoped to REQ-001/002/005 | The DA verified the transition is total — no residual old-scoring path; a supersession with a clean retirement is the pattern | Yes — a supersession must retire the old tests too |
| **ATDD held for all seven tasks** — every code task committed its acceptance tests **failing first**, then the implementation (`config.yaml testing.strategy: auto`); the bidding/no-total-hits tests, incl. the *r* = 1 boundary, were written this way | The methodology's core test-first discipline did **not** slip despite the sprint's size — the GSE-One promise held under the heaviest sprint so far | Yes — ATDD at PRODUCE |
| **The devil's advocate as the integrity net (again)** — the DA ran `project-audit.py` and produced the `AUD-001..006` set; it independently re-verified the rank model, the bidding, the **complete** points transition, "no surviving 2-player assumption", and that the RVW-159 four links *are* synced | The mechanism that has caught the methodology's own drift in every sprint; this sprint it also **validated the positives** ("the headline claims are sound") | Yes — mandatory DA |
| **Parallel production of 7 tasks** — seven tasks (TASK-019/025/007/026/027/029/030) produced and merged into integration; TCP-009..015 recorded | An over-budget sprint was carried by parallelism, not by dropping scope; the deliverable set landed whole | Yes — but see the over-budget theme below |
| **The over-scope was flagged, not silent** — the coach + orchestrator flagged the 11-point (later 13-point) scope at PLAN (DEC-026), and the two later extensions (TASK-029 at PREVIEW, TASK-030 at tactical) were each recorded in `plan.yaml → coherence.scope_changes` | The over-budget is a **known, governed** deviation — the review confirmed "not silently accepted" (DA) | Yes — record over-scope with an excluded alternative |
| **Delivery hygiene** — `--no-ff` sprint merge, tag `v0.5.0`, backup tags, branches + worktrees cleaned | Reproducible release, single readable history | Yes — every DELIVER |
| **Seven isolated review perspectives + the DA** — 45 findings with converging-signal ranking; **both HIGHs were corroborated across perspectives** (requirements-analyst + devil + test-strategist + code-reviewer), which is why they led | The multi-perspective net remains the methodology's strongest integrity check; convergence is the ranking signal | Yes — multi-perspective + DA |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **The reverse-trace sync failed a 5th time** — the sprint-5 changed/added REQs (REQ-010…015, and the new TSTs of REQ-001/002/005/006/007/009/102) shipped with empty `tested_by` bullets / matrix cells and REQ-009 still citing the superseded TST-050/051 (RVW-540/621, HIGH) | The DEC-020 check is **executed** — but its deterministic audit does not **catch a changed/draft REQ** (it flags only a current-sprint REQ with *no* link at all), so a REQ that gains a new TST this sprint is invisible to it. The check also parses only **H3** TST headings (see the drift below) | Sync every changed/added REQ's links; extend the deterministic check to flag a **current-sprint REQ whose `tested_by` does not include this sprint's TST ids**, and fix the parser scope. Follow-up → pool |
| **Four declared-but-missing tests** — TST-068/071/076/077 were defined in the strategy with **no implementing test** (and TST-076's behaviour — bidding-step focus — was also absent); the declared coverage exceeded the real one (RVW-542/620, HIGH) | The strategy is a **plan**; nothing at PRODUCE closure reconciles "declared TST id present in `test-strategy.md`" against "TST id referenced by an actual test file". The gap surfaced only at REVIEW | Add a PRODUCE-closure / TESTS reconciliation: every declared TST must resolve to an implementing test, or be retired. Follow-up → pool |
| **A format drift (TST headings H4) survived five sprints undetected** — every sprint's `test-strategy.md` used `#### TST-` where the template (and `project-audit.py`) expects `### TST-`; the deterministic audit's regex (`^#{1,3}` = exactly H3) silently ignored the links | The formatting contract was never machine-enforced, and a **blind parser looks exactly like a passing check** — a truth-in-measurement failure in the tooling itself | Normalized across all strategies at FIX; add a heading-level check to the audit so a drift is a finding, not silence. Follow-up → pool |
| **The over-budget norm vs the 4-point calibration** — the sprint ran **13 pts against a budget of 4** (275 %), the largest over-commit yet, extended twice after the Gate (DEC-026 → TASK-029 → TASK-030) | The Hard budget guardrail is a **one-question Gate** with a recommended-but-overridable default and **no escalating brake** — a user may accept it on the first ask; the velocity reference (4/4 × 4 sprints) is recorded but does not constrain | Re-anchor `budget_per_sprint` if over-budget recurs; consider a stronger brake (a second confirmation, or a mandated partial-delivery plan) said the sprint-5 coach observation. Follow-up → methodology feedback |
| **Artefact/code drift recurred** — the carried `Interface Contracts` block drifted again (RVW-560/561/625: `scoreMatch(rounds)` vs `scoreMatch(roundScores)`, `validateBid` gained `isLast`), and `plan.yaml` `workflow.completed` was out of step with `status.yaml` `activity_history` (RVW-624) | The carried contract is hand-maintained; a signature change at PRODUCE is not reconciled until REVIEW; two state files record the same transition independently | Reconcile the whole interface block on any signature change, as in sprint 3 (the "list every selector" discipline); the state-file atomicity is a methodology seam (see feedback) |
| **The COMPOUND/consolidation seam (sprint 4)** — sprint 4 was delivered (v0.4.0) but **COMPOUND was skipped** in this session: no `sprint-04/compound.md`, `methodology-feedback.md` or `alignment.md` exist, so sprint-4's lessons were never capitalized and sprint-5 opened from a seeded folder with no consolidation report | COMPOUND is a distinct lifecycle step from DELIVER; nothing in DELIVER's closure forces the compound to run, and a session boundary can fall between them | Note the gap explicitly (see feedback); the sprint-4 review's lessons survive in `sprint-04/review.md` but were never routed. Follow-up → methodology feedback |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Generalise a two-party engine in place to N, keeping the smallest case a case not a branch** — DEC-028 turned `Player1/Player2` into a `Record<PlayerId, Card[]>` + an ordered `Trick` + rotation, and the DA confirmed **no surviving two-player assumption**. A shim on top of the two-player engine (the excluded alternative) would have duplicated the trick/rotation logic and invited drift. Apply whenever a hard-coded pair must become a set (DEC-028).
2. **Retire a superseded scoring model completely, tests included** — REQ-003 was retired, its tests (TST-009/010/011) retired with it, TST-017 re-scoped honestly, and the DA verified **no residual round-scoring path remains** (DEC-029). A supersession is only clean when the old model's code *and* tests are gone. Apply to any REQ replacement.
3. **Make a rule discoverable, not merely enforced** — the no-total-hits constraint is engine-rejected **and** the UI never offers the equalising value, **and** a context line names why it is absent (DES-015, RVW-304/400). A rule that a player cannot discover is a UX defect even when the engine is correct. Apply to any constraint the user must reason about.
4. **Defence in depth on a rule boundary** — the equalising bid is UI-unselectable *and* engine-rejected with a `RuleError`, and `legalBids` exposes only the legal set to the view (DES-015). Apply a rule invariant at both the view and the engine, with the engine as the authority.
5. **Format contracts must be machine-checked, or a blind parser reads as a pass** — the H4/H3 drift made the deterministic traceability check silently ignore every TST link for five sprints. A check whose parser matches nothing returns "clean", which is indistinguishable from "correct" (the truth-in-measurement lesson applied to *tooling*). Apply: assert the format the parser assumes.
6. **The devil's advocate is an integrity net for *positives* too** — this sprint the DA's value was not only the two HIGHs but the explicit validation that the headline claims are sound (the rank model, the complete points transition, no two-player residue). A review that only hunts defects leaves the sprint's strengths unverified. Apply at every REVIEW.

### Best Practices Confirmed

1. **ATDD for code tasks tracing a REQ** — all seven tasks committed acceptance tests failing first, then the implementation; the *r* = 1 no-total-hits boundary (TST-066) and the points chain (TST-067) were pinned by tests written first.
2. **Multi-perspective review with converging-signal ranking** — 7 standard perspectives + the DA; both HIGHs were corroborated by 3+ passes, which is why they led over the MEDIUMs.
3. **Gate decisions with consequence horizons + an excluded alternative** — DEC-026 (budget override), DEC-027 (rank model), DEC-028 (in-place N-player), DEC-029 (bidding + points), DEC-030 (two bid policies) each state Now/3-months/1-year and the credible alternative not taken.
4. **A superseding REQ carries the retirement** — REQ-011 `supersedes REQ-003`; REQ-003 gets `Status: retired` + `superseded_by: [REQ-011]` and moves to `## Retired Requirements`; its ids stay reserved.
5. **`main` is sacred** — no direct commits; the sprint merged by `--no-ff`; branches and worktrees pruned after delivery.
6. **A runtime/format change is recorded, not hidden** — the TST-heading normalization is documented in `review.md § Fix resolution` as a purely heading-level change (no content, scope, budget or traceability-data change).
7. **An honest manual check stays honest** — the focus-visibility check (TST-039) remains a human browser action; no automated evidence is invented for what jsdom cannot compute (P15).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Scope changes`, with the corrective action for future sprints. **Bold marks lessons that RECURRED** — a recurrence is itself a lesson._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **The reverse-trace sync failed a 5th time** for the sprint-5 changed/added REQs (RVW-540/621, HIGH, `[AI-INTEGRITY]`) | Every changed/added REQ carries its `tested_by` bullet + matrix cells before delivery | The DEC-020 preflight is **executed** — the RVW-159 four (REQ-008/009/104/105) *were* synced at REQS — but the deterministic audit does **not catch a changed/draft REQ** (only a current-sprint REQ with *no* link), and it parses only H3 TST headings. So REQ-010…015 gained new TSTs at TESTS and no check noticed | **RECURRENCE (5th).** Extend the deterministic check: flag a **current-sprint REQ whose `tested_by` omits this sprint's TST ids**; sync all links (done at FIX). **Rule: the check must cover *changed* REQs, not only new ones — and its parser scope is part of the check.** |
| **Four declared TSTs were unimplemented; TST-076's behaviour absent** (RVW-542/620, HIGH, `[AI-INTEGRITY]`) | A TST defined in the strategy is implemented at PRODUCE, or retired | TST-068/071/076/077 were declared with **no `tests/` implementation**; the strategy's declared coverage exceeded the real one; found only at REVIEW | **RECURRENCE of the sprint-1 "declared-but-missing test" class (TST-017/018 → TST-068/071/076/077).** Add a **declared-vs-implemented TST reconciliation** at PRODUCE closure / TESTS: every declared TST resolves to a test or is retired. |
| **A format drift (TST headings H4) survived five sprints** — the deterministic audit was blind to TST links | A parsing check's format is the template's format | Every `test-strategy.md` used `#### TST-` where the template expects `### TST-`; `project-audit.py`'s regex matched exactly H3, so it reported no traceability findings for the TST side — a **silent** pass | **NEW class (truth-in-measurement in tooling).** Normalize all strategies (done at FIX); add a heading-level check so a drift is a **finding**, not silence. |
| **The over-budget norm vs the 4-point calibration** — 13 pts vs budget 4 (DEC-026) | The sprint budget is a Hard guardrail | The user accepted 275 % over-budget at the first Gate (recommended-but-overridable), then extended it twice (TASK-029, TASK-030) | **NEW norm.** Re-anchor `budget_per_sprint` if over-budget recurs; consider a stronger brake (second confirmation / mandated partial-delivery plan). Follow-up → methodology feedback. |
| **The carried `Interface Contracts` block lagged the code** (RVW-560/561/625) | A carried contract matches the code before the next PRODUCE | `scoreMatch(roundScores)` vs delivered `scoreMatch(rounds)`; `validateBid` gained `isLast`; `BidInput`/`MatchSession` gained fields — caught at REVIEW | **RECURRENCE of the "artefacts lag the code" family (RVW-027 → 072 → 118/119 → 560).** Reconcile the **whole** interface block on any signature change, not one field. |
| **`plan.yaml` `workflow.completed` out of step with `status.yaml` `activity_history`** (RVW-624, via `project-audit.py`) | The two state files are written atomically at each transition | The two records disagreed for the same transition | **NEW class (state-file atomicity).** Reconcile (done at FIX); the seam is a methodology observation (see feedback). |
| **The COMPOUND/consolidation seam (sprint 4)** — no sprint-4 compound/feedback/alignment exist | COMPOUND runs after DELIVER, before the next sprint opens | Sprint 4 was delivered (v0.4.0) but COMPOUND was **skipped** in this session; sprint-5 opened with no consolidation report and sprint-4's lessons were never routed | **NEW class.** Make the DELIVER→COMPOUND handoff a hard step (or record explicitly when it is deferred), so a session boundary cannot silently drop the capitalization. Follow-up → methodology feedback. |
| **The header *New match* still discards silently** (RVW-604) | A destructive action requires confirmation | Pre-existing (the menu's New match is confirmed, the play-page header's is not); carried to TASK-024 | Tracked by **TASK-024** — not a sprint-5 defect. |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **Residual traceability audit — TASK-033** — `project-audit.py` leaves **1 MEDIUM** (REQ-102, a meta-NFR with no single `**Validates:**` TST) + **3 LOW** (TST-009/010/011 in `sprint-01/test-strategy.md` still point at the retired REQ-003) | No HIGH; the substantive must-REQ coverage holds | **TASK-033** (pool): add a coverage-floor policy test validating REQ-102; retire/re-point TST-009/010/011 |
| **The pre-existing security advisories → TASK-031/032** — no CSP on the static host (RVW-520); the container runs as root (RVW-521) | Both on **unchanged** files; low risk on a client-only app | **TASK-031/032** (pool) |
| **The header *New match* without confirmation → TASK-024** — plus the sprint-4 HIGH + 9 MEDIUMs still carried | A pre-existing UX defect and an open review backlog | **TASK-024** (pool, `must`) |
| **The 5th reverse-trace recurrence is fixed in data but not yet enforced in the check** | The next changed REQ can recur a 6th time | A deterministic "changed-REQ link" check + the heading-level check — follow-up → pool (this compound) |
| **The TST-heading parser scope in `project-audit.py`** | The deterministic check under-reports; a blind parse reads as a pass | Add the format assertion — follow-up → pool |
| **The LLM opponent (TASK-009)** must run a dedicated key-handling security review (OQ-003) | Deferred by design | Already tracked as **TASK-009** |
| **The bot difficulty (TASK-015/TASK-016) and the older maintenance (TASK-012/013/016/018)** never reach the front | Accumulating pool debt | Already tracked; re-anchor a maintenance budget if over-scope recurs |

> **Backlog candidates for next sprint (for the orchestrator to add — NOT created here):**
> 1. A **deterministic test enforcing the reverse-trace sync for *changed/added* REQs** (`artefact_type: test`) — the RVW-540 suggestion; a current-sprint REQ whose `tested_by` omits this sprint's TST ids fails. This is the engineering of the 5th recurrence's lesson.
> 2. A **declared-vs-implemented TST reconciliation** (`artefact_type: test` or a TESTS/PRODUCE step) — every declared TST resolves to a test file or is retired (kills the RVW-542 class).
> 3. A **heading-format assertion in `project-audit.py`** (or a policy test) so an H3/H4 drift is a finding (`artefact_type: config`).
>
> **Already in the backlog pool — no new item needed:** **TASK-024** (sprint-4 findings, `must`), **TASK-031/032** (security advisories), **TASK-033** (residual audit), **TASK-009** (LLM opponent), **TASK-012/013/016/018** (older maintenance).

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-006 | `declared-vs-implemented` — a plan (a test strategy, a spec) is not the artefacts it promises; reconcile declared ids against implementations before closure | RVW-542/620 (four declared TSTs with no test) — the sprint-1 class recurring; the DA found it only at REVIEW |
| LRN-007 | `checks-cover-the-hard-case` — a check must cover the *changed* case, not only the *new* one, and its parser scope is part of the check (the 5th reverse-trace recurrence; the H4/H3 parser blindness) | RVW-540/621 + the TST-heading drift: the DEC-020 preflight *ran* but could not see a changed REQ or an H4 heading — a check that runs but looks past the defect |

_LRN ids are proposed here; the notes are written by the coach/orchestrator in `docs/learning/` (this delegation writes only under `docs/sprints/`)._

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint. Full structured entries in [methodology-feedback.md](methodology-feedback.md)._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| The reverse-trace sync failed a **5th** time — for the sprint-5 **changed/added** REQs, which the DEC-020 deterministic audit does not catch | RVW-540/621; `review.md` HIGH; DEC-020 | reverse-trace-check (RECURRENCE) | HIGH |
| Four **declared-but-missing** TSTs (TST-068/071/076/077); TST-076's behaviour absent — the strategy over-declared | RVW-542/580/581/582/583/620; `review.md` HIGH | declared-vs-implemented (RECURRENCE) | HIGH |
| The DEC-020 preflight **ran** (the RVW-159 four were synced at REQS) but its **parser scope** (H3-only TST headings; current-sprint-new-REQ-only) made it blind to changed REQs and to the H4 drift | RVW-540; `review.md`; the TST-heading drift | check-scope | HIGH |
| A **format drift** (TST headings H4 vs the template's H3) survived **five sprints** — the project's own `project-audit.py` parser (exactly H3) silently ignored every TST link, so a blind parse read as a pass | `review.md § Fix resolution`; the TST-heading normalization | truth-in-measurement (tooling) | MEDIUM |
| The **over-budget gate was overridden twice without a strong brake** — 13 pts vs budget 4 (DEC-026), extended by TASK-029 (PREVIEW) and TASK-030 (tactical) | DEC-026; `plan.yaml → coherence.scope_changes`; coach `sprint_velocity` observation | budget-guardrail | MEDIUM |
| **COMPOUND was skipped for sprint 4** in this session — no compound/feedback/alignment; sprint-4's lessons were never routed | `docs/sprints/sprint-04/` (no compound); the sprint-5 seeded folder | compound-seam | MEDIUM |
| The two HIGHs were **caught only at REVIEW** — no PRODUCE/TESTS-closure step reconciles declared TSTs against implementations | RVW-542; `/gse:review` | review-as-last-net | MEDIUM |
| The DA **proved the headline claims sound** (the rank model, the complete points transition, no surviving 2-player assumption) — its value was verification of positives, not only defect-hunting | `review.md` (DA section) | review-efficacy (positive) | LOW |
| **ATDD held for all seven tasks** under the largest sprint yet | `plan-summary.md`; TCP-009..015 | test-first discipline (positive) | LOW |
| `plan.yaml` `workflow.completed` and `status.yaml` `activity_history` **disagreed** for a transition — the atomicity the methodology assumes was not held | RVW-624; `project-audit.py` | state-file-atomicity | MEDIUM |
| **Parallel production** of 7 tasks worked; the over-budget sprint delivered whole rather than being cut | `plan.yaml`; `status.yaml` workflow_observations | production-scaling (positive) | LOW |
| The coach's **sprint-5 promotion pass** flagged the over-commit + the 4th reverse-trace recurrence + the sprint-4 quality regression **before** the sprint opened | `status.yaml` workflow_observations (sprint_promotion) | coach-efficacy (positive) | LOW |
| P16 thresholds (pushback 3/5/8; root-cause 2/3/4) are **still untriggered** across five sprints (`consecutive_acceptances: 0`) — still not falsifiable | `status.yaml` counters | calibration | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — The reverse-trace check: executed but insufficient (RECURRENCE 5×)** | The DEC-020 preflight **runs**; it synced the RVW-159 four at REQS this sprint | The deterministic audit does not catch a **changed/draft** REQ (only a new one with *no* link), and its TST-link parser is **H3-only** — so the check *ran* and still missed the sprint-5 changed REQs, and was blind to the H4 drift for five sprints | No "changed-REQ" case in the check; no format assertion for the parser; check-scope is not itself audited | **The check must cover the changed case, and its parser scope is part of the check** (a blind parse is a false pass). Add a rule: a current-sprint REQ whose `tested_by` omits this sprint's TST ids is a finding; assert the heading format `project-audit.py` assumes |
| **B — Declared vs implemented (RECURRENCE: sprint-1 class)** | The strategy is a clear plan of 17 TSTs; the DA caught the four missing | Nothing at PRODUCE/TESTS closure reconciles a declared TST id against an implementing test; the gap surfaced only at REVIEW | No declared-vs-implemented reconciliation step | Add a **PRODUCE/TESTS-closure TST reconciliation**: every declared TST resolves to a test or is retired before REVIEW |
| **C — Budget guardrail strength** | The over-scope was flagged at PLAN and every extension recorded; the sprint delivered whole | The Hard budget guardrail is a one-question Gate with a recommended-but-overridable default and no escalating brake; 275 % over-budget was accepted on the first ask and extended twice | No "budget_pressure is high *and* trending" escalation; no mandated partial-delivery plan when > 2× budget | Consider a stronger brake: a **second confirmation** beyond a threshold, or a **mandated partial-delivery plan** in the Gate options when scope > 2× budget; re-anchor `budget_per_sprint` if over-budget recurs |
| **D — The COMPOUND/consolidation seam (sprint 4 skipped)** | DELIVER is well-guarded; sprint-5 opened cleanly from seeded files | COMPOUND is a separate step with no force from DELIVER's closure; a session boundary (sprint 4 delivered, compound not run) silently drops the capitalization and the sprint-4 lessons are never routed | No hard DELIVER→COMPOUND handoff; no "compound owed" flag on a delivered sprint | Make the handoff a **hard step** (or record an explicit deferral in `status.yaml`) so an owed compound is visible at the next `/gse:go` |
| **E — State-file atomicity** | The plan + status files are complementary and normally agree | `plan.yaml` `workflow.completed` and `status.yaml` `activity_history` disagreed for a transition (RVW-624) | No atomic cross-file write guarantee, or no post-write reconciliation check | A post-transition reconciliation (or a single writer) so the two records cannot diverge; treat a divergence as a MEDIUM finding |
| **F — Review as the last net + the DA's positive verification** | 7 perspectives + the DA; both HIGHs corroborated 3+; the DA **verified the sprint's strengths** (rank model, complete points transition, no 2-player residue) | The two HIGHs (both recurrences of known classes) were caught only at REVIEW — a step earlier (PRODUCE/TESTS closure) would have caught them sooner | The falsifiability/reconciliation question is asked at REVIEW, not at PRODUCE closure | Keep the multi-perspective + DA pass; **move the declared-vs-implemented reconciliation to PRODUCE/TESTS closure** (Theme B) so REVIEW is not the first net |

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **~13 raw observations from sprint 5** across the workflow axes (`workflow_health` ×5, `quality_trends` ×4, `sprint_velocity` ×1, `sustainability` ×1, plus the sprint_promotion batch) → summary entries. The sprint-0 raw entries and the sprint-1..4 (already summarized) entries remain as-is.

**Coach note — the 5-sprint trend (honest).** With five data points, the trend axes read as trend lines, not directions:
- **`sprint_velocity` — the 4-point calibration held for four sprints, then broke completely:** 4 → 4 → 4 → 4 → **13** points (a 275 % over-commit, DEC-026). This is the first real velocity signal, and it is a **deliberate, governed** break (the user chose scope over calibration), not an accident — but it is the signal to watch.
- **`quality_trends` — code quality is stable-and-high; the recurring weakness stays methodology-adherence.** HIGH findings: **4 → 0 → 1 → 1 → 2**; tests: **44 → 62 → 109 → 138 → 194**; coverage ≈ **98 % → 96.6 %** (the drop is the new engine+UI rewrite, still far above the ≥ 60 % floor). Both sprint-5 HIGHs are **known classes**: the reverse-trace sync (5th occurrence) and declared-but-missing tests (a sprint-1 class) — neither is a new defect class in the *code*. The code itself stayed honest (the DA verified it).
- **`process_deviation` — a new class appeared (tooling truth-in-measurement):** the H4/H3 format drift made the deterministic check blind for five sprints. Three recurring classes remain live: reverse-trace (5×, now with an executed-but-insufficient check), artefact-lag (reconciled each sprint), and the over-budget norm (new this sprint).
- **`sustainability` — still degenerate:** every sprint ran as one long session on one or two days; cadence drift remains unobservable (a course context, not a signal).
- **Calibration:** the P16 counters are still `0` after five sprints — **recorded, not recalibrated** (still not falsifiable).

**The 5-sprint signal, in one line:** the recurring failure was never the *code quality* (which stayed high and honest, the DA verifying it each sprint) — it was **the substrate that measures and links the code** (a check that runs but looks past the defect; a strategy that declares tests it never wrote; a format the parser cannot see). Sprint 5 adds the decisive lesson: *a check that runs is not enough — it must cover the changed case and its own parser scope.*

### Closure Gate Outcome

- **Observations collected:** 13
- **Themes identified:** 6
- **Route chosen:** local export
- **References:**
  - `methodology-feedback.md`: produced
  - `compound-tickets-draft.yaml`: not produced
- **Reason ticket options were not offered:** `config.yaml → github.enabled: false` — per SKILL Step 2.3, only the local-export route is available. An upstream repository *does* resolve (`gse.json → repository`), so GitHub tickets can be proposed later via `/gse:integrate` Axe 2 if the user enables GitHub. **Nothing was submitted.**

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file (proposed) |
|------|-------|--------------------------|-----------|
| LRN-006 | `declared-vs-implemented` — a plan is not the artefacts it promises; reconcile declared ids against implementations | RVW-542/620 (four declared TSTs with no test); the DA found it only at REVIEW | `docs/learning/LRN-006-declared-vs-implemented.md` |
| LRN-007 | `checks-cover-the-hard-case` — a check must cover the *changed* case and its own parser scope; a blind parse reads as a pass | RVW-540/621 (5th reverse-trace recurrence) + the H4/H3 TST-heading drift | `docs/learning/LRN-007-checks-cover-the-hard-case.md` |

_LRN-003 (`engineering-checks`), LRN-004 (`truth-in-measurement`) and LRN-005 (`ui-domain-seam`) from sprint 3 remain the project's live conventions; sprint 5 **reinforced** LRN-003 (the DEC-020 check ran) and LRN-004 (the tooling blindness is the same name-vs-measurement failure), and **extended** them (LRN-007: a check's scope is part of the check)._

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `engineering-checks` (a corrective action must be executable) | introduced (sprint 3) | **reinforced + extended** — the executed DEC-020 check ran but was insufficient; a check must cover the changed case and its parser scope | RVW-540/621; the H4/H3 drift |
| `truth-in-measurement` (name ↔ measurement) | introduced (sprint 3) | **reinforced** — extended from a test/token to *tooling*: a parser that matches nothing reports a false pass | the TST-heading drift |
| `declared-vs-implemented` (a plan vs its artefacts) | not covered | **introduced** — a strategy declared four TSTs it never wrote | RVW-542/620 |
| `mutation-testing` / falsifiability | reinforced (sprint 3) | reinforced — the ATDD tests pinned the *r* = 1 boundary and the points chain; the missing TSTs are the falsifiability gap inverted | TST-066/067; RVW-542 |
| `architecture-fitness-functions` (policy tests as enforced rules) | practiced | reinforced — the import-graph scan (TST-077) was widened to the new view modules; the DA confirmed no rule reimplementation survived | TST-077; `review.md` DA |
| `in-place generalisation` (a pair → a set) | not covered | **introduced** — the engine generalised to N players without a shim, keeping N = 2 a case | DEC-028; the DA's "no surviving 2-player assumption" |
| `root-cause-discipline` (probe-before-patch) | practiced | reinforced — every sprint-5 FIX anchored in an observable | `review.md § Fix resolution` |

### Proactive LEARN Proposals

1. **Declared vs implemented — a plan is not a promise kept** — the sprint's clearest lesson. Four tests were declared in the strategy and never written, and every declared coverage figure read as if the tests existed. *When* to reconcile a plan against its artefacts, and how to make "declared but not implemented" impossible to ship. *(Preamble offered at the next activity start; note `LRN-006` proposed.)*
2. **A check that runs is not a check that sees** — the DEC-020 preflight executed and still missed the changed REQs, and the traceability parser was blind to H4 headings for five sprints, reporting a clean pass. *Why* a check's scope (which cases, which format) is part of the check itself. *(Low pressure; note `LRN-007` proposed.)*
3. **Generalising a two-party engine in place** — how the engine became an N-player table without a shim, and why "the smallest case is a case, not a branch" keeps a single source of truth. *(Low pressure; DEC-028.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — the reverse-trace check (RECURRING 5×; executed but insufficient) | Local export only (`github.enabled: false`) | GitHub enabled; the "changed-REQ + parser-scope" fix can be cited as the resolution when a ticket is filed |
| Theme B — declared-vs-implemented TST reconciliation (RECURRING) | Local export only | GitHub enabled, or the class recurs a 3rd time |
| Theme C — budget guardrail strength (over-budget norm) | Local export only; a user-comfort choice | GitHub enabled, or a 2nd over-budget sprint recurs |
| Theme D — the COMPOUND/consolidation seam (sprint 4 skipped) | Local export only | GitHub enabled, or COMPOUND is skipped again |
| Theme F — the DA's positive verification (a practice to keep) | Local export only; not a defect | n/a (a practice, not an issue) |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 7 tasks (TASK-019, 025, 007, 026, 027, 029, 030) |
| Complexity consumed | 13 / 13 points (**budget 4 — an over-budget override, DEC-026**) |
| Review findings resolved | 13 / 13 HIGH+MEDIUM (2 HIGH + 11 MEDIUM); ~22 LOW batched/tracked |
| Tests at close | 194 / 194 passing (27 files) · overall 96.56 % lines · `src/game` 96.26 % |
| Decisions | DEC-026…030 (all Gate-tier) |
| Learning notes generated | 2 proposed (LRN-006, LRN-007) |
| Methodology observations / themes | 13 / 6 |
| Health score at close | see `status.yaml → health` (last computed 7.8/10 after the sprint-4 review; the sprint-5 recompute is the orchestrator's Finalize step) |

### Top 3 Takeaways

1. **The headline is a double recurrence — named honestly.** Both HIGHs are known classes: the **reverse-trace sync failed a 5th time** (this time for the *changed/added* REQs, which the executed DEC-020 check does not catch), and **four declared TSTs were never implemented**. The new, quieter finding is a **format drift (TST headings H4) that survived five sprints** and made the project's own traceability parser blind — a truth-in-measurement failure in the *tooling* itself. **Verdict: the code stayed honest and the ATDD discipline held; the recurrence is now in the substrate that measures and links it.**
2. **The rules revision itself is correct and honestly engineered.** The deck is a real rank 7..14, the engine generalised *in place* to 2–5 players with no surviving two-player assumption, the bidding + points model replaced the retired REQ-003 with no residual path — all independently verified by the devil's advocate. Seven tasks produced in parallel, 194 tests, 96.56 % coverage, no new dependency. **A 13-point sprint delivered whole is the sprint's biggest positive and its biggest risk signal.**
3. **The over-budget norm vs the 4-point calibration is the trend to watch, and the remaining lessons are about engineering the checks, not re-recording them.** Velocity was a stable 4/4 for four sprints, then broke to 13/4 — a deliberate, governed break. The recurring failure across sprints 1–5 was never code quality (stable and high); it was the checks and links around it. Sprint 5 adds the decisive lesson (LRN-007): **a check that runs is not enough — it must cover the changed case, and its parser scope is part of the check.**
