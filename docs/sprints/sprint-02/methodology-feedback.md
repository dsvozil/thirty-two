---
gse:
  type: methodology-feedback
  sprint: 2
  created: "2026-12-10"
  status: exported
---

# Sprint 2 — Methodology Feedback

<!-- Target: docs/sprints/sprint-02/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1). -->
<!-- This is the AUTHORITATIVE format — compound.md references this template. -->

## Summary

Sprint 2 (Full mode) delivered the bot opponent cleanly — budget held at 4/4, **zero HIGH** review findings, 62 tests green — but the sprint exposed a hard truth about **recurrence**: several themes consolidated in sprint 1 came back **unimplemented**, so recording a theme did not prevent its second occurrence. The headline is **git topology / record-keeping divergence**, now in its **third** occurrence (`main`↔integration). **12 observations** were consolidated into **6 themes**; the route chosen is **local export** (`github.enabled: false` hides the ticket options; an upstream repo does resolve, so tickets remain possible later via `/gse:integrate` Axe 2).

## Observations grouped by theme

### Theme A: Git topology / record-keeping divergence (RECURRING — 3rd occurrence)

**Observation:** `.gse/decisions.md` DEC-015 was committed on `main` while the corresponding code lived on `gse/sprint-02/integration` (RVW-085). This is the same failure sprint 1 recorded ("the integration branch was found 10 commits behind `main` — records on `main`, code on integration"), and the freshness preflight proposed then was never built. It was caught and fixed at closure, but again only by inspection.

**Source:** RVW-085; `status.yaml → workflow_observations` (`/gse:produce` TASK-001, sprint 1); `docs/sprints/sprint-01/methodology-feedback.md` Theme E; `compound.md` Axe 1 Technical Debt.

**Proposed improvement:** implement the integration-freshness **preflight** (Step 0) on **both** PRODUCE and DELIVER: report the HEAD distance between `main` and `gse/sprint-NN/integration`, and offer to reconcile before any code commit or merge. This was proposed in sprint 1 (Theme E) and is now a third-time recurrence.

---

### Theme B: FIX scope — behavioural findings and unjournaled Gates

**Observation:** two sprint-2 findings were **behavioural**, not technical: RVW-073 ("is the comparison strictly greater?") and RVW-074 ("is the near-no-op leading rule the intended strategy?"). FIX correctly paused and routed both to the user (who kept both), but the FIX activity had to stop mid-flow to run a Gate, and **neither Gate produced a DEC- entry** — both decisions are invisible in `.gse/decisions.md`.

**Source:** `docs/sprints/sprint-02/review.md` closing note ("_2 MEDIUMs … warrant a user decision, not a silent FIX choice_"); `.gse/decisions.md` DEC-012…015 (no entry for RVW-073/074); `status.yaml → activity_history` (`/gse:fix`).

**Proposed improvement:** FIX Step 0 classifies each finding by **kind** (technical vs behavioural/semantic); behavioural ones are presented as a Gate **early**, and **every** in-FIX Gate writes a `DEC-` automatically, so the decision is journaled like any other Gate.

---

### Theme C: Artefact drift / claim-vs-evidence (recurring, weaker)

**Observation:** the sprint-1 mechanical checks **held** — no declared-but-missing test, the coverage floor was actually measured — but the *same class* ("an artefact asserts more than the code shows") re-emerged in a new place: REQ-006's own **reverse** traces were empty (`tested_by (—)`, empty matrix row) while everything linked *to* it (RVW-068, and DELIVER's REQ→TST gate reads that row); and the carried **design overview** still drew a bot boundary the code no longer had because DEC-012 patched only the diagram *labels*, not the prose (RVW-072). A related artefact/artefact drift: `plan-summary.md` recorded health **8.3** while `status.yaml` holds **8.8**.

**Source:** RVW-068, RVW-072; `plan-summary.md → ## Outcome Metrics` vs `status.yaml → health`; `docs/sprints/sprint-02/alignment.md`; sprint-1 Theme D (claim-vs-evidence).

**Proposed improvement:** extend the pre-DELIVER check set with **(1)** *every active REQ's `tested_by` and matrix row populated* (the **reverse** of sprint 1's declared-TST check) and **(2)** *a carried overview section matches the code after any amendment* — reconcile the **whole** section, not just the labels. Recompute health before the plan-summary is written.

---

### Theme D: Test falsifiability

**Observation:** two tests could not fail. `TST-025` compared a call to itself, so it passed for **any** implementation — a cheating bot passed it (RVW-069). The strict-inequality boundary (`>` vs `>=`) is unobservable on any dealable hand, so a `>=` mutation survived the whole suite (RVW-073). Both are real defects that a stronger test would have caught; both were fixed in FIX, but the class was found only by the devil's advocate.

**Source:** RVW-069, RVW-073; `docs/sprints/sprint-02/review.md` (devil's advocate + test-strategist); `LRN-002`.

**Proposed improvement:** REVIEW's test-strategist pass asks a standard **falsifiability question** per invariant/boundary/security test ("what mutation would this test miss?"), or runs a lightweight mutation spot-check on the changed module.

---

### Theme E: External review intake (advisor ticket) — effective practice

**Observation:** advisor ticket #1 observed that TASK-005's acceptance criterion ("a full match against the bot") cannot be met while the bot is a later sprint. The user **declined** the ticket and **reordered** the sprints (bot first, page in sprint 3); the decision was recorded as **DEC-012** with a `coherence.scope_changes` row, and the sprint delivered cleanly. Only residue: the course card's Sprint slicing then diverged from the plan (noted in `plan-summary → ## Risks`).

**Source:** DEC-012; `plan-summary.md → ## Scope changes` and `## Risks`; `status.yaml → activity_history` (`/gse:plan`).

**Proposed improvement:** document the advisor-ticket intake as a **PLAN-time practice**: capture the ticket, decide (accept / decline), and record the decision as a DEC- plus a scope-change row — exactly the pattern used here.

---

### Theme F: Coach trend maturity (2/3 sprints) and the ledger

**Observation:** unlike sprint 1 (where every coach axis recorded a pure `skip`), sprint 2 has **raw `workflow_observations` recorded at every activity closure** — the coach contract is being honoured. But the **trend** axes (`sprint_velocity`, `quality_trends`, `sustainability`) each need **≥ 3 sprints** of history and only **2** exist, so no formal trend can be asserted. Two sprints *do* reveal a provisional **direction**: HIGH findings 4 → 0, and the defect class moved from build/coverage/declared-tests (sprint 1) to artefacts/traces/overview + two non-falsifiable tests (sprint 2); velocity is stable at 4/4.

**Source:** `status.yaml → workflow_observations` (sprint 1 + 2); `config.yaml → coach`; sprint-1 Theme G.

**Proposed improvement:** emit a standard **`trend deferred (2/3 sprints)`** status **plus** a one-line provisional direction; do not synthesise a formal trend and do not recalibrate thresholds before 3 sprints.

---

## Totals

- **Observations collected:** 12
- **Themes produced:** 6
- **Severity split:** 0 HIGH / 5 MEDIUM / 7 LOW
- **Route chosen:** local export
- **Tickets proposed to upstream:** none (route = local export; `github.enabled: false`)

## Next steps

- Enable GitHub in `.gse/config.yaml` (`github.enabled: true`) to allow `/gse:integrate` Axe 2 to propose the recurring themes (A, B, C) as upstream tickets (repo resolves to `https://github.com/nicolasguelfi/gensem`).
- **Act on the sprint-1 recurrences now**: Theme A (integration-freshness preflight) and Theme C (reverse REQ-link check + whole-section reconciliation) were proposed one sprint ago and returned unchanged — recording them again is not enough.
- Re-run `/gse:compound Axe 2` after **sprint 3** (the first sprint with 3 of history) so the coach's trend axes can formally run for the first time.
