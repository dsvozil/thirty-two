---
gse:
  type: methodology-feedback
  sprint: 6
  created: "2026-12-11"
  status: exported
---

# Sprint 6 — Methodology Feedback

<!-- Target: docs/sprints/sprint-06/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1 or 3). Route: local export (github.enabled: false) — NOTHING submitted. -->
<!-- Each observation follows the structured entry: What happened · Expectation · Gap · Suggestion ([METH-FEEDBACK]). -->

## Summary

Sprint 6 (Full mode) delivered the **online-multiplayer epic** — the project's first genuinely new capability in three sprints, a **server-authoritative** online mode with the hidden-state invariant held and **0 security HIGH** — under a **7-vs-4 over-budget** sprint (a 2nd consecutive override, DEC-031). Its loudest review finding was **false**: the devil's advocate filed 4 HIGH "the REQ/DEC/DES/TST are fabricated", **rejected by evidence**, because the reviewers read the **integration worktree** whose `docs/` + `.gse/` were the **stale seeded copies** (the branch predated the REQS/DESIGN commits). The false alarm exposed a **real defect**: the sprint's docs did not travel with the code branch, so a branch-local review saw no provenance. **9 observations → 6 themes**; the headline is a **new variant of the reverse-trace + truth-in-measurement family — the reviewer's own substrate**; route **local export**.

## Observations grouped by theme

### Theme A: Review co-location — a branch-local review can read a stale tree — NEW variant of a RECURRING family

**Observation.** The devil's advocate filed four HIGH findings — RVW-740/741/742/743, and the core of RVW-744 — reporting that `REQ-016`/`REQ-106`, `DEC-032`/`DEC-033`, `DES-018`/`DES-019` and `TST-079..085` **"do not exist"** and that **no Sprint-6 was ever opened**. The finding was **disproved directly**:

```
ON main (committed at f32914a / 9437332):        ON the integration worktree (reviewed):
  reqs REQ-016/017/106 .............. 3            reqs REQ-016 .............. 0
  design DES-018..020 ............... 3            design DES-018 ........... 0
  decisions DEC-032/033 ............. 2            decisions DEC-032 ........ 0
  plan PLN-006 sprint 6 active                     plan  PLN-005 (sprint 5, completed)
  git merge-base --is-ancestor f32914a gse/sprint-06/integration → NO
```

The artefacts are **real and committed — on `main`**. The reviewed branch **predated them**, so its `docs/` and `.gse/` were the **stale *seeded* copies**. The reviewers read the worktree, saw nothing, and — correctly, from what they could see — inferred fabrication. **The finding is a topology artefact, not a hallucination by the producer.** But the DA's underlying point is a **real MEDIUM**: *the sprint's REQS/DESIGN/DEC/TST did not travel with the code branch, so design↔code co-review was impossible.* Fixed at FIX by landing the sprint-6 docs on the integration (`c3a1cfd`).

**Source.** RVW-740/741/742/743/744 (`review.md`, the rejected class); `review.md § Rejected finding`; `plan-summary.md → ## Risks`; the fix commit `c3a1cfd`; LRN-004/LRN-007 (truth-in-measurement).

**Expectation.** A review co-reviews the sprint's **artefacts against the sprint's code** — the REQS/DESIGN/DEC/TST are the substrate the reviewers judge the diff against.

**Gap.** REVIEW reads **a checkout**, but nothing guarantees *that checkout carries the artefacts it is asked to co-review*. When the sprint's docs are committed to `main` on a path the code branch never merged, a **branch-local review sees fabricated provenance** and (correctly) reports it. The failure is not the reviewer's — it is that the review has **no precondition binding the review tree to the artefacts' tree**. This is the same pathology as the sprint-5 H4/H3 drift (a check that cannot see its input), one level **up**: here the *review* reads the wrong input. [METH-FEEDBACK]

**Suggestion.** (1) Make **tree-freshness a pre-REVIEW precondition**: before a review pass, assert that the sprint's `docs/sprints/sprint-{NN}/{reqs,design,test-strategy}.md` and the relevant `.gse/` state are **ancestors of the branch under review** — or **land them first** (the FIX did the latter). (2) The **review brief should name the one tree it reads**, and the review should record that tree (so a future stale-tree defect is visible). (3) Generalise: **a "review the sprint-6 docs" finding must first confirm the reviewers *can* read them**, exactly as an executed check must assert its own input (Theme E).

---

### Theme B: The reverse-trace check is still blind to the changed/added REQ's *own* links — RECURRING (6th)

**Observation.** The sprint-6 requirements (REQ-016, REQ-017, REQ-106 — both Must REQs 016/106 and Should 017) carry `**Traces:** … tested_by (—)` in `docs/sprints/sprint-06/reqs.md` and are **absent from the Traceability Matrix** (which ends at REQ-105) — yet **TST-079..087 declare them** via `**Validates:** REQ-016/017/106`. The deterministic audit (`project-audit.py --check traceability`) reports only `AUD-001` (MEDIUM, REQ-102) and `AUD-002/003/004` (LOW, TST-009/010/011 → the retired REQ-003) — it does **not** see the sprint-6 REQs' empty links, because it checks **TST→REQ** and **Must-REQ-*without*-TST**, not a REQ's own `tested_by` bullet. This is the reverse-trace class recurring a **6th** time (RVW-068 → 107 → 108 → 159 → 540/621 → **this**).

**Source.** `docs/sprints/sprint-06/reqs.md` (REQ-016/017/106 traces + the matrix ending at REQ-105); `project-audit.py --check traceability --json` (AUD-001..004); sprint-5 Theme A; **TASK-034** (the proposed fix, still in the pool).

**Expectation.** Every **added or changed** REQ carries its `tested_by` bullets and Traceability-Matrix cells before delivery (the DEC-020 preflight, widened in sprint 5's recommendation).

**Gap.** The sprint-5 lesson — *the check must cover the **changed/added** REQ case, and its parser scope is part of the check* — was **proposed but not engineered**. `TASK-034` (the changed-REQ case + the format assertion) sits unaddressed in the pool, so the same class shipped again the very next sprint, and this time it was **invisible to the check** (no finding at all). [METH-FEEDBACK]

**Suggestion.** Deliver **TASK-034**: (1) a current-sprint REQ whose `tested_by` bullet **omits this sprint's TST ids** is a finding; (2) the same for its matrix row; (3) the parser-scope/format assertion from Theme E of sprint 5; (4) a seeded-violation self-test so the checker is **proven to read data**. Until then the class is unguarded.

---

### Theme C: The budget guardrail is overridden for a 2nd consecutive sprint — RECURRING

**Observation.** Sprint 6 ran **7 complexity points against a budget of 4** (DEC-031) — the user's explicit "plan everything, go very quick" directive — one sprint after sprint 5 ran **13 vs 4** (DEC-026). Both were flagged at PLAN by the orchestrator and the coach and recorded as an explicit Hard-guardrail override; neither was silent. The configured reference (`budget_per_sprint: 4`) is now **2-for-2 wrong**.

**Source.** DEC-031; `plan-summary.md → ## Budget` + `## Scope changes`; sprint-5 Theme D; `status.yaml` the sprint-5 coach `sprint_velocity` observation.

**Expectation.** The sprint complexity budget is a **Hard guardrail** — it blocks until the user decides (spec §9.1), and releases are cheap because the planner re-anchors when reality diverges.

**Gap.** The Gate remains a **one-question, recommended-but-overridable default with no escalating brake**; a > 1.75× (and previously > 3×) over-commit is accepted on the first ask. The calibration constant is **not re-anchored** even after a second data point proving it wrong, so every sprint starts by overriding it — the guardrail is now mostly **ceremonial**. [METH-FEEDBACK]

**Suggestion.** (1) **Re-anchor `budget_per_sprint`** to the observed norm (the sprint-5 coach already recommended this); a reference that is always overridden measures nothing. (2) When scope exceeds a threshold (e.g. > 2× budget) require a **mandated partial-delivery plan** (which tasks land, which defer) or a **second confirmation**. (3) **Re-Gate each scope addition** against the budget rather than recording it as a passive coherence change.

---

### Theme D: The fast-track compressed REQS / DESIGN / TESTS into one turn — NEW

**Observation.** The activity flow (`plan-summary.md → ## Activity flow`) shows `collect → assess → plan → reqs / design / tests (fast, 15:05) → produce → review → fix → deliver` — three LC02 planning activities ran in a **single turn**. The **artefacts exist and are committed** (REQ-016/017/106, DES-018..020, DEC-032/033, TST-079..087), so the *output* guardrails were not skipped. But whether the **steps inside each activity** ran — REQS Step 0 elicitation + the quality checklist, DESIGN's options/excluded-alternative per decision, TESTS' strategy **review passes** — is **unverified**, and no earlier checkpoint existed for the review to read (Theme A compounded it).

**Source.** `plan-summary.md → ## Activity flow`; `status.yaml → activity_history` (sprint 6: collect/assess/plan only); `review.md`; the non-fusion rule (orchestrator § Process Discipline).

**Expectation.** Activities execute as **separate, identifiable steps**; adaptation changes communication style and artefact formality, **not** lifecycle structure (non-fusion rule).

**Gap.** The methodology has **no per-activity checkpoint that a compressed run completed each step**. A fast-track can look identical to a thorough run in its *outputs* while having skipped an internal step (e.g. an elicitation, a quality-checklist pass), and there is nothing to audit after the fact. The compression also left the review with a single, late commit to read — which the stale-tree defect then hid entirely. [METH-FEEDBACK]

**Suggestion.** (1) Require a **lightweight per-activity checkpoint** when LC02 planning activities are run in a fast-track (e.g. a one-line "steps executed" note in `activity_history`), so step-fidelity is auditable. (2) Pilot a **"land the docs on the integration" step** at each of REQS/DESIGN/TESTS, so a compressed run still leaves a **reviewable trail at the review tree** (this is the mechanical half of Theme A).

---

### Theme E: Truth-in-measurement extended to the review substrate — NEW variant

**Observation.** The sprint-3 `truth-in-measurement` lesson (a test/token that names what it does not measure) was extended in sprint 5 to **tooling** (a traceability parser matched nothing and reported a pass). Sprint 6 extends it again — to the **review itself**: the devil's advocate **measured provenance** by reading a checkout, and the **input** was stale, so it **manufactured** a false provenance verdict. The instrument read the wrong data and reported it as fact.

**Source.** RVW-740..744 (rejected) + `c3a1cfd`; LRN-004 (`truth-in-measurement`); the sprint-5 H4/H3 tooling drift.

**Expectation.** A measurement (a test, a check, a review) is only as sound as the **input** it reads, and it should be able to say **which** input it read.

**Gap.** The methodology's truth-in-measurement principle has covered the **output** (does the assertion match the claim?) and the **tooling** (does the parser see the data?). It has not covered the **input**: *did the measurement read the right tree/version at all?* A stale checkout produces a confident, evidence-citing, entirely false finding — indistinguishable from a real one. [METH-FEEDBACK]

**Suggestion.** State the principle generally and add it to the reusable rules: **a measurement must record (and, where cheap, assert) the input it read** — the tree/commit/version. For REVIEW: the brief names the tree and the review records it; a pre-REVIEW freshness check (Theme A) makes a stale read a **blocking precondition**, not a silent false positive.

---

### Theme F: Deployment evidence and the DA's two-sided verification — POSITIVE

**Observation.** The epic shipped a **running** feature: the devil's advocate re-ran the suite (220/220 at review) and verified the **live host** (production `dist/server` serves `/` → 200, the online API, and a 404 for unknown `/api`). And — unusually — the DA's value this sprint was half **positive** (the hidden-state projection is leak-free; the `src/game` change is import-specifier only — no logic; TST-082 has a non-vacuity guard) and half **negative-but-overturned** (it filed a false HIGH and the discipline **rejected** it from evidence, protecting the producer).

**Source.** `review.md` (DA positives + the rejected class); `release.md` (the live deploy; the online API `201`).

**Expectation.** The strongest review is multi-perspective and can be **wrong on the record** — and the methodology proves the correction from evidence, not authority.

**Gap.** None — the practice worked. Recorded so it is reinforced, not eroded. [METH-FEEDBACK]

**Suggestion.** Keep the multi-perspective + DA pass mandatory; promote the **production smoke** (the live host) to a **recorded DELIVER preflight step** so "it runs in production" is evidence in the artefact, not only in the DA's notes.

---

## Totals

- **Observations collected:** 9
- **Themes produced:** 6
- **Severity split:** 1 HIGH / 4 MEDIUM / 3 LOW (plus the positive theme, LOW)
- **Route chosen:** local export
- **Tickets proposed to upstream:** **none** — route = local export (`github.enabled: false`). **Nothing was submitted.**

## Next steps

- **The engineering follow-ups (for the pool, not filed here):**
  1. A **pre-REVIEW tree-freshness check** — the sprint's reqs/design/test-strategy + the relevant `.gse/` state must be ancestors of the branch under review (or be landed first) (Theme A).
  2. **TASK-034** — extend the deterministic reverse-trace check to a changed/added REQ's own `tested_by` bullet + matrix cell, with the parser-scope assertion and a seeded-violation self-test (Theme B). **Re-prioritise it** — the class is now at its 6th occurrence.
  3. A **recorded "steps-executed" note** for a fast-tracked LC02 planning run + a "land the docs" step at REQS/DESIGN/TESTS (Theme D).
- **A methodology-review candidate:** the generalised principle **"a measurement must read — and prove it read — the same input as the artefacts it judges"** (Themes A/E). The family is now: *does the assertion match the claim?* (sprint 3) → *does the tooling see the data?* (sprint 5) → **does the review read the right tree?** (sprint 6). One rule, three surfaces.
- **Guardrail review:** the budget brake and the re-anchoring of `budget_per_sprint` (Theme C) — now **2-for-2**; the reference no longer describes reality.
- Re-run `/gse:compound Axe 2` after sprint 7 to test: whether the reverse-trace class recurs a **7th** time (i.e. TASK-034 was not delivered), whether the review-tree precondition was adopted, and whether a **3rd** consecutive over-budget sprint re-anchored the calibration.
