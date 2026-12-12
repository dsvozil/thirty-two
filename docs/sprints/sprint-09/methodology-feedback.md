---
gse:
  type: methodology-feedback
  sprint: 9
  created: "2026-12-12"
  status: exported
---

# Sprint 9 — Methodology Feedback

<!-- Target: docs/sprints/sprint-09/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1 — local export only; unattended run). -->
<!-- This is the AUTHORITATIVE format — compound.md references this template. -->

## Summary

Sprint 9 (the "Leave a like" guestbook + ad-hoc UI fixes + an online-parity verification) generated
**12 observations**, grouped into **10 themes**. The headline is **structural-vs-behavioural
evidence**: the sprint's *online-parity* test (TST-130) asserted role/name **presence** and passed
while parity was **behaviourally broken** — the online view suppressed the trick-result overlay at a
round boundary — and only the **devil's advocate** (P16) read the behaviour and falsified the claim
(it also found a fail-open likes store write and a wrong-round sumup). Alongside it: the **5th
consecutive over-budget** sprint (20 pts vs a 4-pt budget, an **ad-hoc work queue**), the **8th
reverse-trace recurrence**, **test-evidence integrity** (two tasks committed without running the
suite, four UI tasks with tests deferred), a **rule-in-view** recurrence in new symbols, a **parity
drift** made structural only at FIX, and a **security-design scope gap** (the likes pass missed the
failure path and the container filesystem). A **calibration falsifiability review** confronts the
budget/pushback/root-cause constants with the sprint 8–9 Outcome Metrics. **Route: local export
only** (`github.enabled: false` and `github.upstream_repo` unset — no tickets proposed, nothing
submitted; unattended run).

## Observations grouped by theme

### Theme 1: budget calibration (RECURRENCE — 5th consecutive over-budget)

**Observation:** sprint 9 ran **20 complexity points against a budget of 4** (DEC-047/049). It was an
**ad-hoc work queue**: the sprint opened at 3 pts (TASK-065) and the user kept adding tasks
mid-sprint (TASK-066..077, +17 pts), closing at 20/20. This follows **4/4/4/4 → 13 → 7 → 37 → 13 →
20** since sprint 1. `config.yaml → complexity.budget_per_sprint: 4` has not described reality since
sprint 4; the `complexity_budget` health dimension is scored against a fiction. The over-scope is
recorded honestly (`plan.yaml.budget`, `Scope Changes`), but the Hard guardrail is a one-question
default overridden on the first ask, and an ad-hoc queue has no braked path.

**Source:** `docs/sprints/sprint-09/plan-summary.md` §Scope Changes / §Outcome Metrics (20 consumed /
20 planned); `.gse/decisions.md` DEC-047/DEC-049; `compound.md` Axe 2 Theme A; prior sprints
`docs/sprints/sprint-08/plan-summary.md` (13/4, DEC-036).

**Proposed improvement:** re-anchor `budget_per_sprint` (via `/gse:hug --update`) to the observed
norm, or declare over-budget the **intended** style so the health dimension stops scoring against a
fiction. When a sprint's scope exceeds 2× budget, require a **mandated partial-delivery plan** or a
second confirmation; Gate each mid-sprint scope addition (the ad-hoc additions were unbraked).

---

### Theme 2: structural vs behavioural evidence (NEW — the sprint's headline)

**Observation:** the online-parity test TST-130 asserted that the online view mounts the **same
roles/accessible names** as the local game. It passed while parity was broken: the online view
re-asserted the `roundOver`/`matchOver` suppression the local page had removed (the online player
**never saw the last trick of a round** — RVW-1034), the online board had **no chrome**, no
**live-region bid/result**, no **focus move** and **no `inert`** board (RVW-1007..1010/1037/1038).
The **devil's advocate was the only perspective that read the behaviour** and falsified the sprint's
own "parity" claim; the standard six perspectives passed it. "Suite green" was read as "parity
verified" — a **presence** assertion is not a **behaviour** assertion.

**Source:** `docs/sprints/sprint-09/review.md` RVW-1034 (AI-Integrity) + RVW-1000/1007..1013/1037/1038;
`docs/sprints/sprint-09/test-strategy.md` TST-130; LRN-011; the DEC-049 honesty note ("the one
consolidation test (TST-130) checks structure, not behaviour").

**Proposed improvement:** (a) add a review `custom_check` — *"every parity/regression claim asserts a
behaviour (a value/state change), not a presence (a role/name)"*; (b) in TESTS, require a parity
test per *behavioural* claim (the overlay appears at a boundary; the live region announces the bid);
(c) the methodology could ship a "structural ≠ behavioural" note beside the `truth-in-measurement`
guidance. Follow-up pool TASK-079 audits the parity tests.

---

### Theme 3: the measurement substrate recurs (RECURRENCE — 8th reverse-trace)

**Observation:** TASK-074's new tests (TST-126..131) were linked to **no REQ** (RVW-1004) — the
**8th** reverse-trace recurrence. The FIX synced both the `tested_by` bullets **and** the Traceability
Matrix rows (RVW-1003), but the recurrence also shows the **matrix rows are the unchecked half**: the
deterministic `project-audit.py --check traceability` (DEC-020) reads the `tested_by` bullets, not the
matrix. Related: the Quality Coverage Matrix was stale (RVW-1016) and OQ-009 carried a non-enum
`status: "resolved (partial)"` (RVW-1017).

**Source:** `review.md` RVW-1003/1004/1016/1017; `reqs.md` Traceability Matrix; `.gse/config.yaml
review.custom_checks` (the DEC-020 reverse-trace check); LRN-006/LRN-008/LRN-010.

**Proposed improvement:** extend the deterministic traceability check to the **matrix rows** (not only
the `tested_by` bullets); sync the reverse traces **at PRODUCE**, not at FIX; keep Open Question
`status` on its documented enum.

---

### Theme 4: test-evidence integrity (RECURRENCE)

**Observation:** DEC-047 let four UI tasks (TASK-071/072/073/075) ship with **tests deferred** to
TASK-074; DEC-049 let **TASK-076/077 commit without running the npm suite** (no `test:run`, no new
tests). The tasks carried an honest `test_evidence.status: partially-verified` label ("NO test suite
run"), and DEC-049's own trigger — **run the full suite before DELIVER** — was honoured at
REVIEW/FIX (510/510 → 541/541). But the sprint's *one* consolidation test (TST-130) was
**structural**, so the deferral produced a plausible contributor to RVW-1034.

**Source:** `review.md` RVW-1005/1006 ("the DEC-049 untested delta"); `.gse/decisions.md`
DEC-047/DEC-049; `backlog.yaml` test_evidence for TASK-076/077.

**Proposed improvement:** keep the `partially-verified` label and the named trigger (both done
honestly); but **surface the evidence gap to the user at the Gate** when tests are omitted ("this task
will be unverified until REVIEW"), so the omission is a visible, informed choice rather than an
after-the-fact label. A deferred-tests decision should also mandate that the deferral's **single
test home** asserts behaviour, not presence.

---

### Theme 5: enforcement scope ≠ invariant scope (RECURRENCE)

**Observation:** the "no rule logic in the view" invariant (REQ-007 AC6) recurred **in new symbols**:
the trick-result overlay re-derived `tricks === bid` (RVW-1011) and the leaderboard re-implemented the
engine's tie-break (`sortByScore`, RVW-1012) — two sprints after the scope-matched check (TST-034
extension, sprint 8) was added. The policy scan names *symbols*; the new rules hid in symbols it never
named (`trickStatus`, `sortByScore`). The DA also **discharged a false positive** (RVW-1043: the two
leaderboards are equal — `scoredPoints` is a `roundScores` accessor).

**Source:** `review.md` RVW-1011/1012/1043; `reqs.md` REQ-007 AC6; `.gse/config.yaml
review.custom_checks` (sprint-8 scope-matched additions); LRN-010.

**Proposed improvement:** re-express the check as a **class** rule — *"no scoring / ordering /
comparison / turn / phase derivation exists outside `src/game/`"* — rather than a symbol list; the
methodology should treat scope-matched enforcement (LRN-010) as needing a **class**, not a list.

---

### Theme 6: parity drift (RECURRENCE — 2nd sprint)

**Observation:** the local view changed during the sprint and the **online view did not follow** — the
same class as sprint 8's RVW-926 (REQ-016 AC6). The online board had no chrome/progress/help/new-match,
copy-pasted the wording (`turnPhrase`/`summaryText`), and lost the live-region/focus/inert discipline
(RVW-1007..1010/1013). Parity had been chosen as "reuse the components" (DES-027) but the **chrome and
the phrases were still duplicated**, so they drifted. FIX made parity **structural**: a shared
`BoardChrome.tsx` and a shared `phrases.ts` consumed by both views.

**Source:** `review.md` RVW-1000/1007..1013/1037/1038 + the AI-Integrity "FALSIFIED" verdict;
`design.md` (sprint-9 UI reconciliation); `compound.md` Axe 1 Patterns 5.

**Proposed improvement:** adopt the sprint-8 Theme B recommendation explicitly — **"share the
component AND the derivation/phrase, not the render"** — as the parity rule; a parity sprint should
share the *bytes* (chrome + wording + selectors), not just the *component boundary*.

---

### Theme 7: security-by-design scope gap

**Observation:** the **likes DESIGN security pass** (sprint 9) caught the trust-proxy HIGH but
**missed two other real defects** that surfaced at REVIEW: the **fail-open store write** (RVW-1035 —
`push` before an unwrapped `persist()`, so a disk failure left memory ahead of disk and returned an
HTML 500) and the **unprovisioned `/data`** volume (RVW-1020 — a 500 on every Send in the non-root
container). Both were fixed at FIX (`TRUST_PROXY` explicit, `/data` provisioned/chowned, a
pre-validation bucket, a fail-closed store → JSON 503, regression-tested).

**Source:** `docs/sprints/sprint-09/design.md` §Security Notes (RVW-962..971); `review.md`
RVW-1019/1020/1035/1039/1040/1041; `compound.md` Axe 1 Lessons Learned.

**Proposed improvement:** extend the design-time security pass to enumerate **failure paths** (what
happens when a write/read fails; what error shape is returned; is memory ahead of disk?) and
**deployment filesystem assumptions** (which paths must exist / be writable in the container) — not
only input validation and rate-limiting.

---

### Theme 8: git push cadence

**Observation:** `origin` was **stale for the whole sprint**; DELIVER had to push **92 local commits**
to `origin` before DEPLOY. Push-every-branch-at-sprint-end (DEC-016) preserved everything, but the
sprint's work lived only locally until delivery — a single point of loss.

**Source:** conversation memory (DELIVER step); `git log` (the 92-commit push before DEPLOY);
`compound.md` Axe 1 Lessons Learned.

**Proposed improvement:** push **at least once mid-sprint** (or at each creator-activity close) so
the remote is never more than a day behind; keep the sprint-end push as the backstop.

---

### Theme 9: review substrate (POSITIVE)

**Observation:** the devil's advocate **worked in every direction this sprint**: it **falsified** the
sprint's own parity claim and found **two real bugs** the six standard perspectives missed
(RVW-1034/1035/1036); it **discharged** the standard reviewers' leaderboard suspicion as a **false
positive** (RVW-1043); and its two bugs were fixed **RED-first** with regression tests. The attended
FIX (the user chose the scope group by group — eight focused groups) is the right companion to an
unattended-chained sprint. The `partially-verified` evidence labels were honest (P15).

**Source:** `review.md` AI-Integrity section + §Fix resolution; DEC-047/049; `compound.md` Axe 1
Best Practices 1–3.

**Proposed improvement:** keep the DA pass and the attended-FIX option; the methodology could name
"the DA read the behaviour when the tests were structural" as the canonical example of why the pass
is not optional.

---

### Theme 10: state schema integrity

**Observation:** OQ-009 was marked `status: "resolved (partial)"` — a **non-enum** value on a
`pending | resolved` field (RVW-1017), so the deferred browser half was neither pending nor a TASK.
The FIX kept OQ-009 `pending` with a note.

**Source:** `review.md` RVW-1017; `reqs.md` §Open Questions; `compound.md` Axe 2 Theme J.

**Proposed improvement:** keep Open Question `status` on its documented enum; validate resolution
fields after a state write (the P15 state-integrity principle).

---

## Calibration Falsifiability Review

_Confronted with the `## Outcome Metrics` of the last ≤ 3 `plan-summary.md` archives. **Sprint 7's
plan-summary carries no metrics section** (pre-metrics format), so the review rests on **sprints 8
and 9** (the rule requires ≥ 2 archives — met)._

| Calibration constant | Expected | Observed (sprint 8 / sprint 9) | Verdict |
|----------------------|----------|--------------------------------|---------|
| Sprint complexity budget (`budget_per_sprint: 4`) | Sprint lands within budget | sprint 8 **13/4**, sprint 9 **20/4** (sprints 5/6/7 = 13/7/37 vs 4) | **CONTRADICTION** — 5 consecutive sprints; the constant is a fiction (Theme 1) |
| P16 pushback threshold (intermediate = 5) | An acceptance streak near 5 triggers a pushback prompt | `consecutive_acceptances_at_close` = **0** (both); `pushback_dismissed_at_close` = **0** | **Inert by profile** — a `collaborative` user Gates/modifies almost everything, so the counter never accumulates; the `engagement_pattern` axis is the real signal |
| Root-cause escalation threshold (intermediate = 3) | ≥ 3 unresolved patches escalate to the DA | `fix_attempts_on_current_symptom` = **0** (both) | **No contradiction** — no stuck symptom |
| Velocity ≥ 60 % of budget | Velocity not below 60 % for 3 sprints | Velocity **above** budget every sprint | **Opposite failure mode** — chronic *over*-commit (Theme 1) |
| Rework ∝ findings | High findings density ⇒ more rounds + DA escalations | `findings_per_point` 2.8 / 2.1; `review_rounds` 1, `fix_rounds` 1, `da_escalations` 1 | **No contradiction** — one review + one fix absorbed all findings |

**Net:** the only hard **contradiction** is the **complexity-budget constant** (Theme 1) — an
improvement proposal (re-anchor, or braked over-scope) flows through the normal local-export route.
The **pushback threshold is inert by profile** (collaborative), which the methodology should note
rather than treat as "satisfied". No dedicated mechanism is needed; both become regular observations
routed as above.

## Totals

- **Observations collected:** 12
- **Themes produced:** 10
- **Severity split:** 2 HIGH / 6 MEDIUM / 4 LOW
- **Route chosen:** local export
- **Tickets proposed to upstream:** none (GitHub disabled — `github.enabled: false`,
  `github.upstream_repo` unset). Nothing submitted; this run was unattended.

## Next steps

- Share this file through any channel if desired (email, chat, manual issue). No GitHub submission was made.
- **Speak to a future `/gse:integrate` Axe 1** — add the review `custom_check` "a parity/regression claim asserts a behaviour, not a presence" (Theme 2) and re-express the rule-in-view check as a **class** rule (Theme 5); add **TASK-078** (sprint-9 LOW residue) and **TASK-079** (behavioural parity audit) to the pool.
- **Re-anchor `budget_per_sprint`** — the 5th consecutive over-budget sprint (Theme 1).
- **Extend the deterministic traceability check to the Traceability Matrix rows** (Theme 3).
- **Extend the security design pass to failure paths + deployment filesystem assumptions** (Theme 7).
- Re-run `/gse:compound Axe 2` after a few sprints to check whether Themes 1, 3, 4, 5 and 6 recur (they are the standing friction set).
