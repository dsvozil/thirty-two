---
gse:
  type: methodology-feedback
  sprint: 1
  created: "2026-12-10"
  status: exported
---

# Sprint 1 — Methodology Feedback

<!-- Target: docs/sprints/sprint-01/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1). -->

## Summary

Sprint 1 (Full mode) ran the full LC01→LC03 chain cleanly and held its budget (4/4 points), but exposed **claim-vs-evidence** as the dominant methodology risk: artefacts asserted that tests were "enforced" and that a Must NFR's metric passed, with no measured basis — surfaced only late, by REVIEW. **12 observations** were consolidated into **7 themes**; the headline themes are *evidence substrate* (HIGH) and *sprint-boundary integrity* (MEDIUM). Route chosen: **local export** (`github.enabled: false` hides the ticket options; an upstream repo does resolve, so tickets remain possible later via `/gse:integrate` Axe 2).

## Observations grouped by theme

### Theme A: Sprint-boundary integrity (preview-ahead + out-of-plan scope)

**Observation:** `/gse:preview` states "Do NOT preview-ahead"; sprint 1 had no UI, so PREVIEW should have been skipped. At the user's request a sprint-2 page was previewed (DEC-005) and its scaffold landed in `src/` (`src/GamePreview.tsx`, `GamePreviewMain.tsx`, `preview.html`) with no owning sprint-1 task and no removal plan; the review found it as RVW-039 and accepted it (DEC-011). Separately, `plan.yaml.coherence.scope_changes` was **empty** despite three documented out-of-plan changes (preview-ahead 10:23, DEC-009 rename 11:02, review→fix 11:18).

**Source:** DEC-005, DEC-011, RVW-039; `plan-summary.md → ## Scope changes`; `status.yaml → workflow_observations` (`process_deviation:/gse:preview`).

**Proposed improvement:** PREVIEW/PRODUCE should append `plan.yaml.coherence.scope_changes` automatically at each deviation. A preview-ahead Gate should require an **owning TASK + a review trigger** in the same decision, so the scaffold is never unowned.

---

### Theme B: Decision timing during PRODUCE (mid-produce design amendment)

**Observation:** the alias identity arrived as a design change at PRODUCE closure (DEC-008 → DEC-009), required a refactor branch across TASK-001/002/003, and left `design.md`'s Interface Contracts / Data Model still saying `human`/`bot` until FIX (RVW-027).

**Source:** DEC-008, DEC-009, RVW-027; `status.yaml → activity_history` (`/gse:produce` TASK-003).

**Proposed improvement:** when a `design`-type Gate decision is taken during PRODUCE, auto-list the artefacts that depend on it (contracts, data model, tests) and reconcile them before closure — or route the change through `/gse:design --decision`.

---

### Theme C: Gate ergonomics on small choices

**Observation:** DEC-004 and DEC-006 are both recorded as "originally an inform-tier choice; the user promoted it to a Gate". Promotion re-derived a full Gate (options + consequence horizons) for a diagram format and a sample-data choice.

**Source:** DEC-004, DEC-006; `status.yaml → workflow_observations` (`/gse:design`, `/gse:preview`).

**Proposed improvement:** support a lightweight "promote to Gate" that reuses the inform-tier rationale instead of re-deriving it, or present promoted choices as a single batch.

---

### Theme D: Evidence substrate (claim-vs-evidence)

**Observation:** the sprint's four HIGH findings were all *asserted-but-unverified*: TST-018 and TST-017 declared in `test-strategy.md` but never written (RVW-024/025 — TST-018 even cited as "enforced by a policy test"); REQ-102's ≥60 % coverage floor reported `pass` with no provider installed (RVW-026); the Docker build broke because `.dockerignore` excluded `docs/` while the build's test stage read a doc, invisible to the locally-green suite (RVW-023). The evidence package was captured only at DELIVER (RVW-050), and docs stated aspirational facts in the present tense (RVW-037).

**Source:** RVW-023, RVW-024, RVW-025, RVW-026, RVW-037, RVW-050; `review.md` (devil's advocate + test-strategist).

**Proposed improvement:** three mechanical pre-DELIVER checks — (1) every declared `TST-NNN` resolves to a real test; (2) a Must NFR with a numeric metric is measured or marked `not measured` (never `pass` with a null); (3) the evidence campaign and the image build run *before* DELIVER, not during it. Add an "Actual (sprint N)" status per TST.

---

### Theme E: Git topology & record-keeping divergence

**Observation:** the sprint's integration branch was found **10 commits behind `main`** — records were committed on `main` while code lived on `gse/sprint-01/integration`. It was detected and fixed during TASK-001 before it could corrupt the DELIVER merge, but only by chance of careful inspection.

**Source:** `status.yaml → workflow_observations` (`workflow_health:/gse:produce` TASK-001); `activity_history` note "branch topology reconciled".

**Proposed improvement:** add an integration-freshness **preflight** (Step 0) to PRODUCE and DELIVER that reports and offers to reconcile `main` ↔ `gse/sprint-NN/integration` before any code is committed or merged.

---

### Theme F: Guardrail portability (cwd/worktree-relative)

**Observation:** `protect_main` held (no direct commits to `main`) and worktree isolation worked, but the guardrail's evaluation depends on the working directory / current branch, which is not stated where the guardrail fires. *Reconstructed observation — P15 Moderate confidence; verify against the hook implementation.*

**Source:** conversation (reconstructed); `config.yaml → hooks.protect_main` / `git.strategy: worktree`.

**Proposed improvement:** guardrails print the evaluated repo root + current branch on every pass/warn; document worktree/cwd semantics beside `protect_main`.

---

### Theme G: Coach trend maturity (insufficient history)

**Observation:** the coach recorded a `skip` for every axis in this first sprint (the empty case leaves a trace, as required). Trend axes (`sprint_velocity`, `quality_trends`, `sustainability`) need ≥ 3 sprints of history and only 1 exists. The P16 pushback and root-cause thresholds were never exercised (`consecutive_acceptances: 0`), so they are **not falsifiable** yet.

**Source:** `status.yaml → workflow_observations` (sprint 0/1 `skip` entries); `config.yaml → coach`.

**Proposed improvement:** emit a standard `trend deferred (1/3 sprints)` status so `/gse:audit` can distinguish "not yet" from "never ran". Do **not** synthesise a single-sprint trend; do **not** recalibrate thresholds on one sprint.

---

## Totals

- **Observations collected:** 12
- **Themes produced:** 7
- **Severity split:** 3 HIGH / 3 MEDIUM / 6 LOW
- **Route chosen:** local export
- **Tickets proposed to upstream:** none (route = local export; `github.enabled: false`)

## Next steps

- Enable GitHub in `.gse/config.yaml` (`github.enabled: true`) to allow `/gse:integrate` Axe 2 to propose the three HIGH/MEDIUM themes as upstream tickets (repo resolves to `https://github.com/nicolasguelfi/gensem`).
- Re-run `/gse:compound Axe 2` after **3** sprints to test whether Themes D and E recur, and to let the coach's trend axes run on real history.
