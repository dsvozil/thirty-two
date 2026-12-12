---
gse:
  type: methodology-feedback
  sprint: 5
  created: "2026-12-11"
  status: exported
---

# Sprint 5 — Methodology Feedback

<!-- Target: docs/sprints/sprint-05/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2. Route: local export (github.enabled: false) — NOTHING submitted. -->
<!-- Each observation follows the structured entry: What happened · Expectation · Gap · Suggestion ([METH-FEEDBACK]). -->

## Summary

Sprint 5 (Full mode) delivered a **correct and honestly-engineered rules revision** (194 tests, 96.56 % coverage, the deck/engine/bidding/points all DA-verified) under a **13-point over-budget sprint**. Its two HIGHs are both **recurrences of known classes**, and — unusually — both live in the *checks* rather than the code: the **reverse-trace check was executed but is structurally insufficient** (5th occurrence), and **four declared TSTs were never implemented** (a sprint-1 class). A third finding is new: a **TST-heading format drift (H4 vs the template's H3) survived five sprints** and made the project's own `project-audit.py` parser silently blind to every TST link. A fourth is procedural: **COMPOUND was skipped for sprint 4**, so sprint-4's lessons were never capitalized. **13 observations → 6 themes**; route **local export**.

## Observations grouped by theme

### Theme A: The reverse-trace check — executed, but insufficient — RECURRING (5th)

**Observation.** The reverse-trace sync failed for the **5th time** (RVW-068 → 107 → 108 → 159 → **540/621**). Crucially, this is **not** the earlier "recorded but never executed" failure: the DEC-020 DELIVER preflight **ran** this sprint (it synced the sprint-4 four — REQ-008/009/104/105 — at REQS, so the RVW-159 links *were* correct). The failure is now in the **check's scope**: (a) the deterministic audit flags only a **new** current-sprint REQ with *no* `tested_by` link — it does **not** flag a **changed/draft** REQ that gained new TSTs this sprint, so REQ-001/002/005/006/007/009/102 (changed) and REQ-010…015 (new, but linked in the matrix yet not the bullet) slipped through; and (b) its TST-link parser reads **only H3 headings** (`^#{1,3}` = exactly three), which — combined with the H4 drift (Theme B) — made the check blind to the TST side entirely.

**Source.** RVW-540/621 (`review.md`, HIGH, `[AI-INTEGRITY]`); DEC-020; `docs/sprints/sprint-05/review.md`; the TST-heading normalization note (`review.md § Fix resolution`); sprint-3 Theme A.

**Expectation.** A check that is executed guarantees the artifact it guards is correct before delivery (the DEC-020 pattern: an executed preflight, not a prose reminder).

**Gap.** The methodology distinguishes **recorded vs executed** (the sprint-3 root-fix) but not **executed vs sufficient**. A check can run, exit non-zero only on the narrow case it was written for, and report a pass. Its **parser scope and its case coverage are not themselves audited** — so an under-scoped check is indistinguishable from a correct one. [METH-FEEDBACK]

**Suggestion.** Treat a check's **scope** as part of the check: (1) extend the deterministic reverse-trace check from "a new current-sprint REQ has a link" to "**a REQ added *or changed* this sprint has this sprint's TST ids in its `tested_by` bullet and matrix cell**"; (2) **assert the heading format the parser assumes** (an H4 TST heading should be a finding, not invisible); (3) add a meta-check that each `custom_check` names the **cases it covers and the format it parses**, so an under-scoped check is an open finding. The concrete engineering already exists in the backlog candidate (compound § Axe 1, follow-up 1).

---

### Theme B: A format drift made the deterministic check blind — truth-in-measurement in *tooling* — NEW

**Observation.** Every sprint's `test-strategy.md` used `#### TST-NNN` (**H4**) where the project template and the project's own `project-audit.py` expect `### TST-NNN` (**H3**). The audit's regex matched exactly three levels, so it silently ignored **every** TST link — for **five sprints** — and returned "no traceability findings on the TST side", which read as a clean pass. The drift was found by the devil's advocate (which ran `project-audit.py`) at REVIEW and normalized across all strategies at FIX (a purely heading-level change; no content, scope, budget or traceability-data change).

**Source.** `docs/sprints/sprint-05/review.md § Fix resolution`; the `AUD-004/005/006` "must REQ without TST" findings (parser-scope false positives the DA triaged); sprint-3 Theme E (`truth-in-measurement`).

**Expectation.** A check that consumes an artefact asserts the format it depends on, or fails loudly.

**Gap.** A parser whose pattern matches nothing returns an **empty result**, and an empty result is reported as a **pass**. The methodology's truth-in-measurement lesson (applied to tests and tokens in sprint 3) was never applied to **the checks themselves**. A blind check is worse than no check, because it manufactures confidence. [METH-FEEDBACK]

**Suggestion.** As a general methodology rule: **a deterministic check must assert its input format** (a schema/heading-level assertion) and distinguish "parsed and clean" from "matched nothing". Concretely: add a heading-level check to `project-audit.py` (or a policy test) so an H3/H4 drift surfaces as a finding; and make the traceability check **report the number of artefacts it parsed**, so a zero-parse is obviously suspicious. This is the same engineering as Theme A(2), stated as a reusable principle.

---

### Theme C: Declared-but-implemented — a plan is not the artefacts it promises — RECURRING (sprint-1 class)

**Observation.** Four TSTs — TST-068, TST-071, TST-076, TST-077 — were **declared in the strategy with no implementing test** in `tests/`, and TST-076's behaviour (bidding-step focus/trap/Esc) was also absent from the code. The strategy's declared coverage **exceeded** the real one; the gap surfaced only at REVIEW (RVW-542, corroborated by requirements-analyst + test-strategist `[IMPL]` + devil + code-reviewer). The same class occurred in sprint 1 (TST-017/018 declared-but-missing, RVW-024/025).

**Source.** RVW-542/580/581/582/583/620 (`review.md`, HIGH, `[AI-INTEGRITY]`); sprint-1 review (RVW-024/025); `test-strategy.md` vs `tests/`.

**Expectation.** A TST declared in the strategy is implemented at PRODUCE, or explicitly retired — the same rule as a REQ.

**Gap.** There is a **Hard guardrail** that **requirements** exist before PRODUCE, and a REQ has an id and a lifecycle; but a **TST id** has no lifecycle and **no closure step reconciles declared TSTs against implementations**. The strategy is treated as a description of what will be tested, not as a set of commitments to be discharged. The methodology's own declared-artefact discipline is not applied to the test tier. [METH-FEEDBACK]

**Suggestion.** Add a **declared-vs-implemented TST reconciliation** at PRODUCE closure (or as a TESTS step): each `### TST-NNN` in the current strategy must be **referenced by an implementing test file** (or mark itself `superseded`/`retired`). Make it deterministic (grep the TST id in `tests/`) so it is a check, not a review responsibility. This parallels the REQ `tested_by` sync — declared ids must resolve, at both ends of the trace.

---

### Theme D: The budget guardrail is overridden twice without a strong brake — NEW norm

**Observation.** Sprint 5 ran **13 complexity points against a budget of 4** (275 %, DEC-026). The over-budget was flagged at PLAN by both the orchestrator and the coach (with the velocity reference: 4/4 × 4 sprints), then **extended twice more** after the Gate — TASK-029 (RVW-400, at PREVIEW) and TASK-030 (tactical, user). Each extension was recorded, so nothing was silent; but the *sprint-5 coach observation itself* noted the missing brake.

**Source.** DEC-026; `plan.yaml → coherence.scope_changes`; `status.yaml → workflow_observations` (sprint_promotion, `sprint_velocity`); `plan-summary.md → ## Budget`.

**Expectation.** The sprint complexity budget is a **Hard guardrail** — it blocks progression until the user decides (per spec §9.1), and its exit is an explicit DEC-.

**Gap.** The budget Gate is a **single question with a recommended-but-overridable default and no escalating brake**. A user may accept a > 2× over-commit on the first ask, and once accepted, subsequent **scope additions** (TASK-029/030) are not re-Gated against the budget — they are recorded as coherence changes, not as a fresh budget decision. The guardrail's **strength is constant regardless of how far over** the override goes. [METH-FEEDBACK]

**Suggestion.** (1) When scope exceeds a threshold (e.g. **> 2× budget**), make the Gate options require a **stronger commitment** — e.g. a mandated **partial-delivery plan** (which tasks land, which defer) as a standard option, or a **second confirmation**. (2) **Re-Gate each scope addition** against the budget rather than recording it as a passive coherence change (an added task re-opens the budget decision). (3) If over-budget sprints recur, **re-anchor `budget_per_sprint`** — the calibration history is a signal (the sprint-5 promotion already recommended this).

---

### Theme E: The COMPOUND / consolidation seam — sprint 4 skipped COMPOUND — NEW

**Observation.** Sprint 4 was delivered (v0.4.0) but **COMPOUND was skipped** in this session: no `docs/sprints/sprint-04/compound.md`, `methodology-feedback.md` or `alignment.md` exist. Sprint 5 therefore opened from a **seeded** sprint-04/ reqs/design/test-strategy without a consolidation report, and **sprint-4's lessons were never routed** (they survive only in `sprint-04/review.md`). The skip appears to be a **session boundary** between DELIVER and COMPOUND rather than a deliberate deferral.

**Source.** `docs/sprints/sprint-04/` (7 files, no compound/feedback/alignment); sprint-5 seeded folder; `status.yaml` activity_history.

**Expectation.** COMPOUND runs after DELIVER and before the next sprint opens (the lifecycle `plan.yaml.status: completed → LC03: COMPOUND > INTEGRATE`).

**Gap.** DELIVER's closure does not **force or flag** the compound. COMPOUND is its own step, and nothing marks a delivered sprint as **"compound owed"**, so a session boundary can silently drop the capitalization — the exact artefact the methodology exists to produce. [METH-FEEDBACK]

**Suggestion.** Make the DELIVER→COMPOUND handoff **explicit**: (1) when DELIVER completes, set a **`compound_owed: true`** flag on the sprint in `status.yaml` (or an equivalent), cleared only when COMPOUND runs; (2) have `/gse:go` **surface an owed compound** as the proposed next action for any delivered-but-uncompounded sprint; (3) if the compound is genuinely deferred, record it as an explicit decision so the gap is visible. This closes a seam where the methodology's own output can be lost to a session boundary.

---

### Theme F: Review as the last net — and the DA's positive verification — PARTLY POSITIVE

**Observation.** Both HIGHs (recurrences of known classes) were caught **only at REVIEW**. No PRODUCE/TESTS-closure step reconciles declared TSTs against implementations (Theme C) or checks the changed-REQ links (Theme A). The 7-perspective + DA pass remains the methodology's strongest net — and this sprint the DA's value was also **positive**: it independently re-verified the headline claims (the rank model, the complete points transition, "no surviving two-player assumption", the RVW-159 four synced) and found **no CRITICAL**.

**Source.** `docs/sprints/sprint-05/review.md` (perspectives + DA + AI-Integrity section); sprint-3 Theme C.

**Expectation.** Quality nets are progressive; REVIEW is the last, not the first.

**Gap.** The reconciliation questions (declared-vs-implemented TSTs; changed-REQ links) are asked at REVIEW because no earlier step owns them. The sprint pays for a recurrence one step later than necessary. [METH-FEEDBACK]

**Suggestion.** Keep the multi-perspective + DA pass mandatory at REVIEW (its value is reconfirmed, including the positive verification). But **move the two reconciliation checks to PRODUCE/TESTS closure** (Themes A/C): the declarative facts ("every declared TST is implemented", "every changed REQ's links are current") are cheap to check mechanically and should not wait for a human review pass.

---

## Totals

- **Observations collected:** 13
- **Themes produced:** 6
- **Severity split:** 2 HIGH / 4 MEDIUM / 2 LOW (plus the DA positive-verification theme, LOW)
- **Route chosen:** local export
- **Tickets proposed to upstream:** **none** — route = local export (`github.enabled: false`). **Nothing was submitted.**

## Next steps

- **The engineering follow-ups (for the pool, not filed here):**
  1. A deterministic test that **fails on a changed/added current-sprint REQ whose `tested_by` omits this sprint's TST ids** (Theme A).
  2. A **declared-vs-implemented TST reconciliation** at PRODUCE/TESTS closure (Theme C).
  3. A **format assertion** in `project-audit.py` (heading level) + a parsed-count report, so a blind parse is visible (Themes A/B).
- **A methodology-review candidate:** the "**executed vs sufficient**" distinction (Theme A) — the sprint-3 root-fix established recorded≠executed; sprint 5 shows executed≠sufficient (a check's case coverage and parser scope are part of the check).
- **Guardrail review:** the budget brake (Theme D) and the DELIVER→COMPOUND handoff flag (Theme E).
- Re-run `/gse:compound Axe 2` after sprint 6 to test whether the reverse-trace class recurs a 6th time **now that the check-scope fix is proposed**, and whether the sprint-4 compound gap was a one-off.
