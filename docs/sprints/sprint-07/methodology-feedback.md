---
gse:
  type: methodology-feedback
  sprint: 7
  created: "2026-12-11"
  status: exported
  traces:
    derives_from: [DEC-034, DEC-035, RVW-800, RVW-820, RVW-840, RVW-841, RVW-842, RVW-843, RVW-846]
---

# Sprint 7 — Methodology Feedback

<!-- Target: docs/sprints/sprint-07/methodology-feedback.md -->
<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1 or 3). Route: local export (github.enabled: false) — NOTHING submitted. -->
<!-- Each observation follows the structured entry: What happened · Expectation · Gap · Suggestion ([METH-FEEDBACK]). -->

## Summary

Sprint 7 (Full mode) **closed the backlog** and delivered **v0.7.0** — 21 TASKs, **37 pts vs a 4-pt budget** (a 3rd consecutive over-budget, DEC-034), produced by **two parallel streams** merged by hand (DEC-035), **deployed live** and verified end-to-end (the version, the online API `201`, the CSP header). The review found **22 findings (6 HIGH · 10 MEDIUM · 6 LOW), 0 rejected**. The headline is a **composition defect**: two correct changes — a **CSP** and a **browser-direct LLM egress** — broke a **Must** REQ in production while the suite stayed green (jsdom enforces no CSP). The recurring classes also held: the **reverse-trace** a 7th time, the new **docs checker inert** (present but unfed and unrun), and a **flaky suite** whose "green" was not reproducible. **11 observations → 6 themes**; the connective lesson is a **new variant of the measurement-substrate family — the integration and the deployed environment**. Route **local export**.

## Observations grouped by theme

### Theme A: Parallel streams need a composition / integration check — NEW

**Observation.** Sprint 7 was built by **two parallel streams** (frontend / engine+server) and merged by hand (DEC-035). Stream A added a **Content-Security-Policy** to the static host (`server/app.ts`, TASK-031) with `connect-src 'self'`. Stream B added the **LLM opponent** (TASK-009, REQ-019) whose adapter (`src/game/llm.ts`) calls `api.openai.com` **directly from the browser**. **Each change was correct in isolation; together they broke a *Must* REQ**: the CSP refused the call, the adapter **silently fell back** to the rule-based bot, and **REQ-019 AC2 was unmet in the deployed artefact** (RVW-800/820, HIGH). The test suite was **green** the whole time, because **jsdom enforces no CSP** — the collision was structurally invisible to the suite. The fix is a one-line CSP change pinning the provider origin; the *detection* required a reviewer to reason across two features.

**Source.** RVW-800/820 (`review.md`); DEC-035; the diff `50070d4..a3e9af5` (the whole remaining backlog); `release.md` (the served CSP now carries `connect-src … https://api.openai.com`).

**Expectation.** A change is correct not only against its own tests but against the **system it joins**. When work is produced in parallel, the **seams** between the streams are exactly where integration defects live, and something must own them.

**Gap.** The methodology verifies **per-feature** (its REQs, its TSTs, its review perspective) and the merge (git-level), but has **no pass that verifies the *composition*** of changes that meet. Parallelising amplifies throughput **and** introduces a new failure class — an interaction defect — with no compensating check. The merge being resolved **by hand** (DEC-035) makes the seam human-dependent and unreviewed. [METH-FEEDBACK]

**Suggestion.** (1) Add a **composition / integration pass before DELIVER** for any sprint built from parallel streams: enumerate the seams the streams share (security headers × egress; client × server protocol; shared types/state; layout × behaviour) and reason across each. (2) Make it a **recorded preflight** (a custom_check) so it is executed, not merely available. (3) In the review brief, when a sprint used parallel streams, ask each perspective to **reason across the streams' seams**, not only within one feature.

---

### Theme B: The reverse-trace class (7th) + the checker that reads nothing — RECURRING

**Observation.** Two linked failures. (1) The **reverse-trace** class recurred a **7th** time: the sprint-7 REQs' own `tested_by` and the **carried** sprint-6 REQs (REQ-016/017/106) were unsynced (RVW-842/846) — the "sync" commit did not reach the carried file — and this is **invisible** to the deterministic check (the changed/added-REQ case is still not fully engineered; TASK-034's target). (2) The **new docs checker** (`tools/check-docs.mjs`, TASK-034) **passed vacuously**: the sprint-7 TSTs were **bare H3 headings with no `**Validates:**` bullet**, so the reverse-trace check read **nothing** (RVW-841); and it was **never run for real** — there is no `check-docs` script, only the self-test (RVW-803). The self-test (TST-094) proves the checker *can* read data; it does not prove it *is* reading the real data.

**Source.** RVW-841/842/846/803 (`review.md`); `docs/sprints/sprint-07/test-strategy.md` (the TST stubs, later expanded with `**Validates:**`); sprint-6 Theme B; LRN-006/LRN-008.

**Expectation.** Every added/changed REQ carries its `tested_by` bullet + matrix cell before delivery; a check **runs** and **reads** the data it claims to check.

**Gap.** The sprint-5/6 lesson — *a check must read what it claims to read* — was **re-proven on the very instrument built to enforce it**: the checker existed (LRN-008's "real tool") but (a) was **not executed** in any pipeline and (b) had **no input** (the tests named no REQ). Building the instrument is not operating it. [METH-FEEDBACK]

**Suggestion.** (1) **Run** the checker: add a `check-docs` script and call it from the DELIVER preflight (next to the typecheck), so a vacuous pass cannot ship. (2) **Feed** it: require a `**Validates:**` bullet on **every** TST (done at FIX) and assert that requirement in the strategy review. (3) **Complete TASK-034**: the changed/added-REQ `tested_by` case + the parser-scope assertion + the seeded-violation self-test. (4) Generalise: a checker's own output must state **how many links it read**, so a zero-read is visible as a zero-read, not a pass.

---

### Theme C: The suite is not the deployment — NEW variant of the measurement family

**Observation.** The release claims **302/302 green** and the deployment works — but the **deployed** CSP was the thing that broke REQ-019, and **no test could have caught it**: jsdom enforces **no CSP** and models **no network egress**, so the adversarial environment that *defines* the defect does not exist in the test runtime. The suite measured **the code**, not **the served artefact**. The mobile test has the same shape (RVW-805: it proves structure, not "no horizontal scroll", because jsdom computes no layout).

**Source.** RVW-800/820 (the composition defect); RVW-805 (the mobile AC1 not automatable in jsdom); the live verification (`release.md`).

**Expectation.** "Green" is evidence about the code under test, and the environment under test should match the environment the claim is about.

**Gap.** The strategy is honest that jsdom cannot observe CSS/layout (DEC-018) but has **no served-artefact smoke**: nothing starts the built server and asserts the **served document + its headers**, or makes a real cross-origin allowance. So a delivered, *broken* deployment can carry a fully green suite. This is the same family as sprints 3/5/6 (name↔measurement, tooling, stale review input), extended to the **deployed environment**: the measurement does not include the environment where the product runs. [METH-FEEDBACK]

**Suggestion.** Add a **served-build smoke** as a recorded DELIVER preflight: start `npm start` (or the container), assert the served document, its **security headers** (the CSP and its `connect-src`), and a real origin allowance for the LLM egress. Where an acceptance criterion is not automatable in jsdom (mobile layout, focus visibility), name it as a **manual/served check** rather than asserting a structural proxy.

---

### Theme D: State and artefacts lag the sprint — RECURRING

**Observation.** At review time the **backlog state was never advanced** — all 20 tasks still read `planned` (RVW-843) — and `plan.yaml`/`status.yaml` said the sprint was at REQS / 0 pts (RVW-844). The reviewers were reading a sprint whose state files described an **earlier** moment. It was reconciled the same day (to `fixing` + DEC-035), but the elapsed interval is the point: during a parallel run the per-transition state writes did not fire.

**Source.** RVW-843/844 (`review.md`); DEC-035; `.gse/backlog.yaml` / `.gse/status.yaml` (reconciled).

**Expectation.** Each activity close drives the TASK-status transitions and the plan/status update (the orchestration's Sprint Plan Maintenance steps), so the state files **describe the sprint they accompany**.

**Gap.** The status advance is an obligation that a fast parallel run can **skip silently** — and nothing surfaces the skip until a reviewer reads a state file that is a sprint behind. This is the "artefacts lag the code" family, this time on the **state** rather than the prose. [METH-FEEDBACK]

**Suggestion.** (1) Make the TASK-status transition + the plan/status update a **per-close obligation** with an assertion at REVIEW (the reviewer checks the state files describe the sprint under review). (2) After a parallel-stream sprint, run a **state reconciliation** as part of the (new) composition pass (Theme A) before DELIVER.

---

### Theme E: Budget guardrail strength — RECURRENCE (3rd consecutive)

**Observation.** Sprint 7 ran **37 complexity points against a budget of 4** (DEC-034) — the user's "integrate all remaining tasks" closure directive — after sprint 6's **7 vs 4** (DEC-031) and sprint 5's **13 vs 4** (DEC-026). All three were flagged at PLAN and recorded as explicit Hard-guardrail overrides; none was silent. `budget_per_sprint: 4` is now **3-for-3 wrong**.

**Source.** DEC-034; `plan-summary.md → ## Budget`; sprint-6 Theme C; sprint-5 Theme D; the coach `sprint_velocity` observations.

**Expectation.** The sprint complexity budget is a **Hard guardrail** — it blocks until the user decides, and the calibration re-anchors when reality diverges.

**Gap.** The Gate remains a one-question, recommended-but-overridable default **with no escalating brake**; a ~9× over-commit is accepted on the first ask and the constant is not re-anchored even after three consecutive data points proving it wrong. The guardrail is now **ceremonial**. [METH-FEEDBACK]

**Suggestion.** (1) **Re-anchor `budget_per_sprint`** to the observed norm (the coach has recommended this since sprint 5); a reference that is always overridden measures nothing. (2) When scope exceeds a threshold (e.g. > 2× budget), require a **mandated partial-delivery plan** or a **second confirmation**. (3) Re-Gate each scope addition. (4) Distinguish an intentional **closure sprint** (scope = "finish the backlog", DEC-034) from an accidental over-commit — the former is legitimate but should be modelled, not forced through the same one-question Gate.

---

### Theme F: Deployment evidence + a clean security review — POSITIVE

**Observation.** The deploy was **verified end-to-end** — the version, the online API `201`, and the served CSP header — so the delivery evidence is a running system. The LLM key handling is **clean** (memory-only, header-only, unrendered, unlogged, unproxied; the prompt carries public info only), a pre-PRODUCE security review (DES-022) being the reason. And the review had **0 rejected findings** — every finding was evidence-backed.

**Source.** `release.md`; `review.md` (the security positives + the 0-rejected note).

**Expectation.** The strongest review is multi-perspective, and "it works" is evidenced by a running system, not a test count.

**Gap.** None — recorded so it is reinforced. The one refinement is *what* the live check should assert: it caught the deployment **after** the fix; folding the served-header assertion into the pre-DELIVER smoke (Theme C) would catch it **before**. [METH-FEEDBACK]

**Suggestion.** Keep the multi-perspective + DA pass; promote the production smoke (version + API + **security headers**) to a recorded DELIVER preflight; keep a dedicated secret-handling security review before any feature that touches a credential.

---

## Totals

- **Observations collected:** 11
- **Themes produced:** 6
- **Severity split:** 3 HIGH / 2 MEDIUM / 1 positive (LOW)
- **Route chosen:** local export
- **Tickets proposed to upstream:** **none** — route = local export (`github.enabled: false`). **Nothing was submitted.**

## Next steps

- **The engineering follow-ups (for the pool, not filed here):**
  1. A **composition / integration pass before DELIVER** for parallel-stream sprints — reason across the seams (headers × egress, client × server, shared types) (Theme A).
  2. **Run + feed the docs checker** — a `check-docs` script, a `**Validates:**` bullet on every TST, and **complete TASK-034** (the changed/added-REQ case + parser scope + the seeded-violation self-test) (Theme B).
  3. A **served-build smoke** (the built, served, header-bearing artefact) as a DELIVER preflight (Theme C).
  4. A **state-reconciliation step** after a parallel run (backlog/plan/status describe the sprint) (Theme D).
  5. **Re-anchor `budget_per_sprint`** + an escalating brake beyond 2× (Theme E).
- **A methodology-review candidate:** the generalised principle **"verify the integrated, deployed artefact — not the parts."** The family is now: *does the assertion match the claim?* (sprint 3) → *does the tooling see the data?* (sprint 5) → *does the review read the right tree?* (sprint 6) → **does the composition hold in the real environment?** (sprint 7). One rule, four surfaces.
- **Guardrail review:** the budget brake and the re-anchoring of `budget_per_sprint` (Theme E) — now **3-for-3**.
- The project is **finished** (the backlog is closed at v0.7.0); the next compound, if any, is for a successor sprint (the carried open questions) rather than a backlog close.
