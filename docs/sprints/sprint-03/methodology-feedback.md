---
gse:
  type: methodology-feedback
  sprint: 3
  created: "2026-12-10"
  status: exported
---

# Sprint 3 — Methodology Feedback

<!-- Target: docs/sprints/sprint-03/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1). -->
<!-- This is the AUTHORITATIVE format — compound.md references this template. -->

## Summary

Sprint 3 (Full mode) delivered the playable page + accessibility cleanly — budget held at 4/4, **109 tests green**, the review's only HIGH fixed **at the root** — but its headline is a **recurrence**: the corrective actions recorded at the end of sprint 1 and in sprint 2's compound came back a **third** time (REQ-007/REQ-103 shipped with empty reverse links; the design contract shipped stale). What is new is that the recurrence was finally **engineered away** — DEC-020 turns the reverse-trace check into an **executed** DELIVER preflight (the check existed in `config.yaml` but had never been run) — and the integration-freshness preflight was applied for the first time. **14 observations** were consolidated into **6 themes**; the route chosen is **local export** (`github.enabled: false` hides the ticket options; an upstream repo does resolve, so tickets remain possible later via `/gse:integrate` Axe 2).

## Observations grouped by theme

### Theme A: Recording a check vs executing it (the recurrence → root-fix arc) — RECURRING (3rd)

**Observation:** the review's single HIGH (RVW-107) was that the corrective actions recorded at the end of sprint 1 and in sprint 2's compound **recurred a third time**: the reverse-trace sync and the carried-artefact amendment were promised twice and repeated in `reqs.md:235`, yet REQ-007/REQ-103 shipped with empty `tested_by` bullets and matrix cells, and the carried design `MatchSession` contract shipped stale. The decisive detail: the reverse-trace rule **already existed as a `custom_check` in `config.yaml`** — the defect was not that the rule was missing but that it was **never executed**. The methodology has no notion of the difference between a *recorded* corrective action and an *executed* one.

**Source:** RVW-107 (`review.md`, HIGH, `[AI-INTEGRITY]`); `docs/sprints/sprint-02/compound.md:78-79`; `docs/sprints/sprint-03/reqs.md:235`; `config.yaml → review.custom_checks`; DEC-020; `status.yaml → workflow_observations` (`/gse:fix`).

**User quote** (the review's own framing, verbatim): *"the recorded lesson is being treated as if it were the implemented one."*

**Proposed improvement:** **every corrective action must resolve to an executable step** (a preflight, hook, or test that *runs*) — the DEC-020 pattern (a pre-DELIVER preflight runs `python3 tools/project-audit.py --check traceability` plus a reverse-link scan and blocks on an empty link). Add a "recorded vs executed" audit: a compound lesson or a `custom_check` with no executable home is an **open** finding, not a closed one. Concretely, this was the improvement proposed in sprint 1 (Theme D) and sprint 2 (Themes B/C); it is now **implemented for the reverse-trace class**.

---

### Theme B: Git topology & integration freshness — the preflight was applied (positive)

**Observation:** the integration-freshness preflight proposed in sprint 1 (Theme E) and re-proposed in sprint 2 (Theme A) was **applied in sprint 3 for the first time**: the sprint integration branch was fast-forwarded to `main` **before** creating the feature branches (`status.yaml → workflow_observations`, `/gse:produce TASK-005`). The `main`↔integration divergence that bit sprint 1 (10 commits behind) and sprint 2 (DEC-015 on `main`, code on integration) **did not recur**. Advisor ticket #2 was also accepted (DEC-016): `git push --all` at each sprint's end, before cleanup, so the sprint's branches and tags are backed up on `origin`.

**Source:** `status.yaml → workflow_observations` (`/gse:produce TASK-005`); DEC-016; `plan-summary.md → ## Scope changes`; sprint-1 Theme E; sprint-2 Theme A; RVW-085.

**Proposed improvement:** the preflight worked, but it was applied **inside PRODUCE, manually**, not as a **named, reported Step 0** — so its effect is inferable from the observations, not auditable from a report. Formalise it: a **named Step 0** on PRODUCE and DELIVER that **prints the HEAD distance** `main` ↔ `gse/sprint-NN/integration` and offers to reconcile before any commit/merge. Keep the DEC-016 sprint-end `push --all`.

---

### Theme C: Review efficacy — 6 parallel perspectives + the devil's advocate (positive)

**Observation:** the review ran as **6 isolated perspectives** (code-reviewer, security-auditor, requirements-analyst, architect, test-strategist `[IMPL]`, ux-advocate) plus the **devil's advocate**, all in fresh contexts. It produced **29 findings**, and the DA alone added **10 — including the only HIGH** (RVW-107). The HIGH was corroborated by three passes (DA + requirements-analyst + test-strategist). The DA also independently **re-verified** the sprint's headline claims ("94 tests", "`src/game` 98.03 % lines", "no new dependency", "AC6 holds", the drawn-match fixture) and found no CRITICAL. The mechanism caught the methodology's own recurrence.

**Source:** `docs/sprints/sprint-03/review.md` (Perspectives + "AI Integrity Findings (devil's advocate, P16)").

**Proposed improvement:** keep the multi-perspective + DA pass mandatory at REVIEW. Additionally, **reuse the falsifiability question at PRODUCE closure** (see Theme E) — it was the DA that found the two tests that could not fail (RVW-111/112); asking the same question one step earlier would catch them before REVIEW.

---

### Theme D: Evidence substrate — an unmeasured UI layer + an honest manual check

**Observation:** the UI layer was **unmeasured by default**: `vitest.config.ts` scoped coverage to `src/game/**`, so `src/play/**` had **no coverage** even though the test strategy claimed "the UI is covered by component tests" (RVW-114) — the sprint-1 "unmeasured Must metric" class (RVW-026), weaker. FIX turned coverage on (`src/play` 97.5 %). Separately, one Must accessibility check — focus **visibility** (WCAG 2.4.7) — cannot be observed in jsdom and was kept as a **documented manual browser check** (TST-039) with **no invented evidence** (RVW-110; P15 honest).

**Source:** RVW-114 (coverage scope), RVW-110 (manual check, no claimed evidence); `vitest.config.ts`; `test-strategy.md`; sprint-1 Theme D (RVW-026).

**Proposed improvement:** default coverage `include` to **every shipped source directory**, with a floor per layer — a new layer should be born measured, not discovered unmeasured at REVIEW. Treat "a new source layer with no coverage entry" as an open finding. Keep the honest manual-check discipline: a claim is never promoted to "verified" without an observation.

---

### Theme E: Truthfulness of artefacts and tests — RECURRING (≥3×)

**Observation:** the same family that drove sprints 1 and 2 recurred:
- a **false test count** in the feature doc ("90 tests" while the suite ran **94**, RVW-117 — the sprint-1 RVW-036 class, third occurrence);
- a carried **design contract that lagged the code** (`MatchSession` under-specified, reconciled twice — the DES-005 shape amendment adding `deck`/`roundTricks`, then `actingSide` absent, RVW-119 — the RVW-027 → RVW-072 family);
- **two tests that could not fail** (TST-031's round-1 fixture dealt the bot one card, so any implementation passed; TST-037 "keyboard activation" only dispatched a click — RVW-111/112 — the sprint-2 Theme D class, now in the **UI layer**);
- a **misnamed token + a declared-only contrast test** (`colors.focusRing` styled the *selection* cue, not the focus ring; the contrast test read declared hex, not the rendered pairs, so a pair below 4.5:1 passed — RVW-109/110).

**Source:** RVW-109, RVW-110, RVW-111, RVW-112, RVW-117, RVW-118, RVW-119; `LRN-002`; sprint-1 Theme D (RVW-036); sprint-2 Theme C (RVW-068/072) and Theme D (RVW-069/073).

**Proposed improvement:** three concrete, executable steps — (1) **extend the doc-contract test (TST-019) to assert the numbers** in the doc (kills the count-drift class deterministically, not with another "remember to check"); (2) **ask the falsifiability question per component/integration test at PRODUCE closure** ("what mutation would this assertion miss?"), not only for engine tests; (3) **reconcile a name with its use on any rename** (the `selectionRing` discipline) and test the **composed/rendered** pairs a component applies, not only the declared source. All three are "engineer the check" moves, consistent with Theme A.

---

### Theme F: Coach trend maturity (3/3 sprints) & calibration

**Observation:** sprint 3 is the **third** data point, so the coach's trend axes (`sprint_velocity`, `quality_trends`, `sustainability`) can run **formally for the first time**. The 3-sprint signal: velocity perfectly stable (4/4, 4/4, 4/4); code quality stable-and-good (HIGH findings 4 → 0 → 1, tests 44 → 62 → 109, `src/game` coverage ≈ 98 % throughout); and the recurring failure was **methodology-adherence**, not code — a corrective action survived three sprints unimplemented. The P16 counters (pushback, root-cause) remain at **0** across all three sprints: **still not falsifiable** (`consecutive_acceptances: 0`).

**Source:** `status.yaml → workflow_observations` (sprints 1–3); `config.yaml → coach`; sprint-1 Theme G; sprint-2 Theme F; `plan-summary.md → ## Outcome Metrics` (sprints 1–3).

**Proposed improvement:** acknowledge the first formal 3-sprint trend in the compound (done) and **surface the actionable signal** — Theme A (recording vs executing) — as the theme the trend exposes. Do **not** recalibrate the P16 thresholds yet (3 sprints is not enough to declare them non-falsifiable). Note that `sprint_velocity`/`sustainability` are degenerate here (every sprint ran in one session on one day) — a course context, not a methodology signal.

---

## Totals

- **Observations collected:** 14
- **Themes produced:** 6
- **Severity split:** 1 HIGH / 6 MEDIUM / 7 LOW
- **Route chosen:** local export
- **Tickets proposed to upstream:** none (route = local export; `github.enabled: false`)

## Next steps

- Enable GitHub in `.gse/config.yaml` (`github.enabled: true`) to allow `/gse:integrate` Axe 2 to propose the recurring themes (A, E) as upstream tickets (repo resolves to `https://github.com/nicolasguelfi/gensem`). Theme A can be filed **with its resolution** (DEC-020) as the worked example of the "engineer the check" improvement.
- **Generalise the DEC-020 pattern**: the reverse-trace class is now executed; apply the same treatment to the remaining families — extend TST-019 to assert doc counts, extend coverage `include` to all shipped source dirs, and add the PRODUCE-closure falsifiability step — so sprint 4 does not see a fourth recurrence.
- **Formalise the integration-freshness preflight** as a named, reported Step 0 on PRODUCE and DELIVER (Theme B) — it worked manually this sprint; make it auditable.
- Re-run `/gse:compound Axe 2` after **sprint 4** to test whether Theme A/E recur again now that the root-fix is in place, and to confirm the 3-sprint trend continues.
