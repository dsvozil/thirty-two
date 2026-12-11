---
gse:
  type: methodology-feedback
  sprint: 8
  created: "2026-12-11"
  status: exported
---

# Sprint 8 — Methodology Feedback

<!-- Target: docs/sprints/sprint-08/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1 — local export). -->
<!-- This is the AUTHORITATIVE format — compound.md references this template. -->

## Summary

Sprint 8 (the UX-polish sprint) generated **11 observations**, grouped into **6 themes**. The
headline is a **checker-scope gap** — the "no rule in the view" invariant was enforced by a policy
scan that named three symbols and was blind to the scoring-rule class, which the **devil's advocate
falsified** (RVW-924). Alongside it: a NEW **online-parity drift** class, a recurring **jsdom-blind
layout** gap, the recurring **artefact-lag** and **test-evidence** families, and the **4th
consecutive over-budget** sprint. The strongest positive is a **design-time security pass** that
pre-empted two HIGH collisions. **Route: local export only** (`github.enabled: false` and
`github.upstream_repo` unset — no tickets proposed, nothing submitted).

## Observations grouped by theme

### Theme 1: jsdom-blind layout (RECURRENCE — 4th sprint)

**Observation:** five MEDIUM defects were green in the suite and caught **only** by the UX review: the trick-result overlay panel capped at 360 px vs the approved 600 px mockup (RVW-938); M5's "player name hidden ≤480 px" not implemented (RVW-939); the missing colour swatch in the points panel (RVW-940); the bid-vs-max badge visible only on the human's own turn (RVW-941); the board not `inert` while the overlay is open (RVW-942). The coach flagged this class at sprint promotion; the carried open question **OQ-009** (a real two-client browser check) has been pending since sprint 7; the TASK-047/049 precedent (green tests, caught only by a user report) is the same shape.

**Source:** `docs/sprints/sprint-08/review.md` RVW-938..942; `docs/sprints/sprint-08/preview.md` §Preview-vs-jsdom note; `.gse/plan.yaml` risks; `status.yaml` coach obs 2026-12-11T20:10:42; OQ-009.

**Proposed improvement:** promote the **real-browser check** (Playwright / a served-build smoke) from a carried gap to a first-class deliverable in any sprint with layout/visibility work, and require a **visibility assertion per layout item** (not only a wiring test). The methodology should surface "jsdom computes no layout" as an explicit quality-gate note when a TST claims a visual property.

---

### Theme 2: the check's scope ≠ the invariant's scope (RECURRENCE — the measurement-substrate family)

**Observation:** the "no rule logic in the view" invariant (REQ-007 AC6) is enforced by a policy scan (TST-034) that greps only `compareCards` / `resolveTrick` / `decideCard`. `BotHand` re-derived REQ-011's hit/miss rule (`bid !== null && tricks === bid`), which the scan never named — the **devil's advocate falsified the sprint's own "the view holds no rule" claim** (RVW-924). The same sprint, the online view re-implemented `isBidding` and copy-pasted the local projection→props assembly (RVW-925/926/927). Parity was chosen as "reuse the components" (DES-027) but the *assembly* was still duplicated. This is the measurement-substrate family (LRN-006/LRN-008), now on the **scope** axis: a checker that names three symbols cannot enforce a rule expressed in a fourth.

**Source:** `review.md` RVW-924/925/926/927 + the AI-Integrity section ("Claim 3 FALSIFIED … a checker-scope gap"); `reqs.md` REQ-007 AC6; `.gse/config.yaml review.custom_checks` (TST-034); LRN-005/LRN-006/LRN-008.

**Proposed improvement:** (a) make a policy scan assert the **class** it forbids (e.g. "no arithmetic/boolean derived from bid/tricks/score outside `src/game/`"), not a symbol list; (b) make the parity rule explicit — **"share the derivation (selector), not the render"**; (c) the methodology could ship a "scope-matched enforcement" note beside the `truth-in-measurement` guidance.

---

### Theme 3: artefact lag (RECURRENCE)

**Observation:** the Traceability Matrix lagged the changed REQs' `tested_by` bullets while a note claimed the check was clean (RVW-932); the Quality Coverage Matrix was stale (RVW-933); `design.md` omitted TASK-060/061/062 and the `src/online → src/play` edge (RVW-934); the projector contract still said "never the opponent's cards" (RVW-935). All are the recurring "artefacts lag the code" family, made worse by three mid-sprint additions (TASK-060/061/062).

**Source:** `review.md` RVW-929..935; `reqs.md` §Traceability Matrix / §Quality Coverage Matrix; `design.md`.

**Proposed improvement:** run the **design-overview-freshness** and **declared-vs-implemented** checks **before REVIEW** (not at DELIVER), and extend the DEC-020 reverse-trace check to the **matrix rows**, not only the `tested_by` bullets (the matrix is the unchecked half).

---

### Theme 4: test-evidence integrity (RECURRENCE)

**Observation:** two committed acceptance-test files received **type-only** edits inside feature commits after RED (RVW-952/960 — no assertion weakened, but the ATDD letter broken); there was **no sprint-7 test-report baseline**, so the cross-sprint regression scan could not be computed (RVW-937); the DA was sandbox-blocked from running the suite, so "389/389 green" was recorded as unverified until the fix pass re-ran it (RVW-961).

**Source:** `review.md` RVW-937/952/960/961; `docs/sprints/sprint-07/test-reports/` (absent).

**Proposed improvement:** commit a **test-report baseline per campaign**; keep the RED commit **type-clean** (a type-only edit is still a test edit); make the DA's suite re-run a first-class evidence step where the sandbox allows it.

---

### Theme 5: budget guardrail (RECURRENCE — 4th consecutive)

**Observation:** sprint 8 ran **13 pts against a budget of 4** (DEC-036) — the user's "take everything else" plus three mid-sprint additions. This follows **4/4/4/4 → 13 → 7 → 37**. The coach flagged that `config.yaml → complexity.budget_per_sprint: 4` has not described reality since sprint 4; the `complexity_budget` health dimension is scored against that fiction. The over-scope is recorded honestly, but the Hard guardrail is a one-question default overridden on the first ask.

**Source:** `docs/sprints/sprint-08/plan-summary.md` §Budget; `.gse/decisions.md` DEC-036; `status.yaml` coach obs 2026-12-11T14:31 / 20:10:42.

**Proposed improvement:** re-anchor `budget_per_sprint` (via `/gse:hug --update`) to the observed norm, or declare over-budget the intended style; when scope > 2× budget, require a **mandated partial-delivery plan** or a second confirmation; re-Gate each scope addition (the tactical replans added +1/+1/+2 pts unbraked).

---

### Theme 6: security by design + honest review (POSITIVE)

**Observation:** the design-time security pass caught **2 HIGH** findings that are new instances of the project's **composition** class — the extended blind reveal composed badly with the online hidden-state invariant (RVW-909 → DES-030/DEC-041), and a rule change silently opened an LLM egress path (RVW-910 → DES-031/DEC-042). Both were fixed **in design** (the cheapest slot). At REVIEW the security claim was **VERIFIED to hold**, and the devil's advocate worked in both directions: it **falsified** the "view holds no rule" claim and **discharged** a false positive (RVW-936 — the missing TSTs were present). This is the design-time guardrail doing exactly its job, and a review that is loud but honest.

**Source:** `design.md` §Security Notes (RVW-909..913); `review.md` AI-Integrity + fix resolution; DEC-041/042/044.

**Proposed improvement:** keep the security pass mandatory on every rule/invariant change; keep the DA's falsification capability (it is the mechanism that caught the headline defect and prevented a false fix); the methodology could name "pre-empt the composition class at design" as a reusable practice.

---

## Totals

- **Observations collected:** 11
- **Themes produced:** 6
- **Severity split:** 2 HIGH / 4 MEDIUM / 5 LOW
- **Route chosen:** local export
- **Tickets proposed to upstream:** none (GitHub disabled — `github.enabled: false`, `github.upstream_repo` unset). Nothing submitted.

## Next steps

- Share this file through any channel if desired (email, chat, manual issue). No GitHub submission was made.
- **Speak to a future `/gse:integrate` Axe 1** — extend the TST-034 policy scan to the scoring class (the headline finding) and record the "share the selector, not the render" parity rule.
- **Re-anchor `budget_per_sprint`** — the 4th consecutive over-budget sprint (DEC-036).
- **Promote OQ-009** (a real-browser / served-build check) to a first-class deliverable in the next sprint.
- Re-run `/gse:compound Axe 2` after a few sprints to check whether Themes 1–5 recur (they are the standing friction set).
