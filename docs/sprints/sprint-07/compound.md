---
gse:
  type: compound
  sprint: 7
  branch: gse/sprint-07/integration
  traces:
    derives_from: [TASK-008, TASK-009, TASK-011, TASK-012, TASK-013, TASK-015, TASK-016, TASK-018, TASK-024, TASK-031, TASK-032, TASK-033, TASK-034, TASK-035, TASK-036, TASK-040, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046, DEC-034, DEC-035, RVW-800, RVW-820, RVW-840, RVW-841, RVW-842, RVW-843, RVW-846]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 7 (the final sprint)

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> **Methodology feedback:** [methodology-feedback.md](methodology-feedback.md) — the observations below gathered into structured `[METH-FEEDBACK]` entries.

> **Open questions carried to Sprint 8:** [open-questions.md](open-questions.md) — the four questions the close of the backlog leaves open.

> _Sprint 7 (Full mode) **closed the backlog** and delivered **v0.7.0** (tag `v0.7.0`, commit `cec4f18`) — **21 TASKs delivered**, **37/37 complexity points against a budget of 4** (an explicit Hard-guardrail override, DEC-034), produced by **two parallel streams** merged by hand (DEC-035). **302/302 tests** (two consecutive green runs), typecheck 0, build 0, and **deployed live** (verified end-to-end: the version, the online API answering `201`, and the CSP header carrying `connect-src … https://api.openai.com`). The review found **22 findings (6 HIGH · 10 MEDIUM · 6 LOW)** across **3 isolated perspectives** — **0 rejected**. The headline catch is a **composition defect**: a sprint built by parallel streams added a **CSP** and a **browser-direct LLM egress** that were each correct on their own but **did not compose**, breaking a **Must** REQ (REQ-019 AC2) in the deployed artefact while the test suite stayed green (jsdom enforces no CSP)._

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **The whole remaining backlog was closed in one sprint** — the last features (mobile UI, the LLM opponent, the pyramid rounds, blind round 1, bot difficulty, display names, the sorted green-winner scoreboard, the online lobby human/bot count), the hardening (CSP, non-root, online hardening), the audit/checker residue and the sprint-1..5 LOWs. | The project reached a genuinely **finished** state: v0.7.0 is feature-complete for the agreed scope, with nothing substantive left in the pool. | Partly — a deliberate "closure sprint" is a valid move when the backlog is small and the risk is understood |
| **A working LLM opponent — the project's second new capability** — a client-side adapter (`src/game/llm.ts`) behind the existing bot seam, a **player-supplied key kept in memory only**, the call made **browser → provider directly**, and a **fallback to the rule-based bot on every failure** (no key / network error / non-2xx / unparsable / out-of-hand). The **key handling is clean** (RVW review: memory-only, header-only, unrendered, unlogged, unproxied; the prompt carries public info only). | A security-sensitive feature (a project's first secret-handling surface, REQ-107) shipped with **0 key-handling defects** — the security review before PRODUCE paid off. | Yes — "a key lives in memory, the browser calls the provider, the rule-based path is the fallback" |
| **The deploy was verified end-to-end, not just "green"** — the release confirms the **version** deployed, the **online API** answers `201` in production, and the **CSP header** is served with the pinned provider origin. | The delivery evidence is a **running system**, not a test count: the one defect the suite could not see (the CSP × LLM collision) was caught by a reviewer and is now visible in the served header. | Yes — a production smoke that names the version + the API + the security header |
| **The CSP × LLM composition defect was caught and fixed in one round** — `connect-src 'self'` refused the browser-direct call; the fix is a one-line CSP change pinning `https://api.openai.com`, plus a serve-time test. | The single most dangerous finding of the sprint — a **Must** REQ silently unmet in production — was found and closed before release, with **0 rejected** findings. | Yes — but see the lesson: the *detection* is the scarce resource, not the fix |
| **Zero new dependency held under the sprint's largest surface** — the LLM adapter, the pyramid rounds, the mobile breakpoint, the online lobby and the hardening all landed with **no new package** (DEC-018). | The project's strictest standing rule survived its fourth consecutive stress test. | Yes — CSS breakpoints, a `fetch` adapter, engine changes, no dependency |
| **Two parallel streams delivered 21 tasks where a single stream had never exceeded ~7** — the merge was resolved by hand (DEC-035) and the integration held. | The throughput the closure needed; the parallel split (frontend / engine+server) was a real lever. | Partly — **only with a composition check** (see the lesson); the leverage came bundled with the headline risk |
| **The review's integrity net worked — 0 rejected findings** — every finding was evidence-backed or explicitly confidence-tagged (unlike sprint 6's "phantom" HIGH). The DA's meta-answer named the two recurring classes and the inert checker. | A review that is both loud (22 findings) and honest (0 false charges) — the two-sided integrity a P16 pass should give. | Yes — multi-perspective + DA, ranked by converging signal |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **The composition defect was designed in by parallelising** — the CSP (TASK-031, stream A) and the browser-direct LLM egress (TASK-009, stream B) were each correct; together they broke REQ-019 in production. `connect-src 'self'` refused `api.openai.com`; the adapter silently fell back; the suite was green because **jsdom enforces no CSP**. | Two streams optimised their own feature; **nothing verified the *integration*** of changes that meet. The risk is intrinsic to parallelism and was accepted (DEC-035) without a compensating cross-feature check. | A **composition/integration pass** before DELIVER for any sprint built from parallel streams (propose → pool + Axe 2 Theme A) |
| **The test suite is not the deployment** — "302 green" did not prove the *deployed* app worked: jsdom **cannot model CSP or network egress**, so the exact failure that mattered was structurally invisible to the suite. | The strategy has no **served-build smoke**: everything is exercised in jsdom (UI) + supertest (server), but never the *built, served, header-bearing* artefact. | A **served-build smoke** (start `npm start`, assert the served document + headers + a real provider-origin allowance) → pool + Axe 2 Theme C |
| **The docs checker existed but read nothing** — `tools/check-docs.mjs` passed **vacuously** because the sprint-7 TSTs were **bare H3 headings with no `**Validates:**` bullet**, so the reverse-trace check had no data to read (RVW-841); the checker was also **never run for real** (no `check-docs` script — RVW-803). | A checker that is *present* is not a checker that is *executed* **and fed**. The sprint-5/6 lesson ("a check must read what it claims") recurred on the new instrument. | Give every TST a `**Validates:**` bullet (done) + **run** the checker (window a `check-docs` script) + keep the self-test → pool + Axe 2 Theme B |
| **The reverse-trace class recurred a 7th time** — the sprint-7 REQs' own `tested_by` and the carried sprint-6 REQs were unsynced (RVW-842/846), invisible to the deterministic check. | The changed/added-REQ case (TASK-034's target) was still only partly engineered at the moment it was needed. | Sync at the next `/gse:reqs`; complete the checker's changed-REQ case → **pool (TASK-034 follow-on)** |
| **The backlog state was never advanced** — all 20 tasks still read `planned` at review time (RVW-843), so `status.yaml`/`backlog.yaml` did not describe the sprint the reviewers were reading. | The status transitions were not driven at each activity close during the parallel run. | Reconcile to `fixing`/`done` (done, + DEC-035 note); the state-advance is a **per-transition obligation** (Axe 2 Theme D) |
| **The suite was flaky under parallel load** (RVW-840/804 — TST-074/080/046 time out at 5 s, a different test each run) — the "286 green" claim was **flaky-red**. | New async UI under jsdom is timing-sensitive; the timeout was too tight. | Raise `testTimeout` / cap workers (done, a 15 s timeout) — but the *evidence* claim ("green") should only be made on a **reproducible** run |
| **A hand-resolved merge** — two streams merged by hand (DEC-035), with a residual doc/state reconciliation needed after. | Parallel streams from separate branches always need a hand merge; the cost was under-estimated. | Budget the merge (and its reconciliation) as an explicit step when streams are used |

> **Cross-sprint theme (the reason this is one lesson, not four).** Across sprints 1–6 the recurring failure was **never the code** (stable and honest, DA-verified each sprint) — it was **the substrate that measures and links the code** (a check that looks past the changed case; a parser that matches nothing; a review that read the wrong tree). **Sprint 7 adds the next variant, and it is the sharpest yet: a *correct* pair of changes that fails *only in composition*, invisible to a suite that structurally cannot model the deployed environment.** The family is now: *does the assertion match the claim?* (sprint 3) → *does the tooling see the data?* (sprint 5) → *does the review read the right tree?* (sprint 6) → **does the integration of the parts actually hold in the real environment?** (sprint 7). One rule, four surfaces: **verify the integrated, deployed thing — not the parts.**

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **A client-side adapter behind an existing seam** — the LLM opponent reuses the bot's `decideCard` signature exactly, so the session (and the whole engine) needed no change; the adapter is a drop-in policy that falls back to the rule-based path on any failure. Apply whenever a new "brain" is wanted behind a stable interface (the seam pays off here exactly as DEC-013 predicted).
2. **A secret lives in memory, never on the wire to your own server** — the player key is held in memory, sent only in an `Authorization` header to the provider, and is never stored, logged, rendered, put in a URL, or proxied. Apply to any browser-held credential (it removes the server from the trust path entirely).
3. **A pyramid round model from a per-round reshuffle** — reshuffling the full deck each round **decouples** a round's size from the cards already dealt, which makes both "up to 8 rounds" (TASK-042) and the ascending/descending pyramid `1..M, M..1` (TASK-045, `M = min(8, ⌊32/players⌋)`) fall out cleanly. Apply when a rule's limit is an artefact of an earlier constraint (here: one-shuffle-per-match).
4. **Colour + a non-colour cue** — the green winner marker ships with a text cue, honouring REQ-103 ("never colour alone"). Apply to every status conveyed by colour.
5. **Verify the integration, not the parts (NEW)** — a change that is correct alone can be wrong in composition; when work is produced in parallel, add an explicit pass that reasons across the seams (the CSP × egress collision). Apply to every parallel-stream sprint.

### Best Practices Confirmed

1. **Multi-perspective review with converging-signal ranking** — 3 perspectives; the composition HIGH led because it was reachable from more than one angle, and **0 findings were rejected** (the honesty the sprint-6 false alarm was *not*).
2. **A dedicated security review before a secret-handling PRODUCE** — the key-handling review (DES-022) is why the LLM key handling shipped clean despite being the project's first secret surface.
3. **Deployment evidence, not just local green** — the live verification (version, online API `201`, the CSP header) is what turned a "green suite" into a "running system" and made the served CSP a fact.
4. **Gate decisions with consequence horizons + an excluded alternative** — DEC-034 (the 37-vs-4 override) and DEC-035 (the parallel streams + hand merge) are recorded with their reasoning, not silent.
5. **An intent supersession is a pointer, not an edit** — INT-001 is not rewritten; the reconciliation notes point at the new REQs, exactly as sprints 5 and 6 did.
6. **A "green" claim only on a reproducible run** — the flake (RVW-840) shows a single green run is not evidence; two consecutive green runs (the release's claim) is the honest bar.
7. **The pure engine absorbed every change unchanged** — the pyramid rounds, the bot difficulty, the blind swap and the LLM adapter all sit around or behind `src/game/`; DEC-001's boundary held across the close of the backlog.

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Coherence summary`, with the corrective action for future sprints. **Bold marks lessons that RECURRED** — a recurrence is itself a lesson._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **A composition defect shipped from parallel streams** — the CSP and the browser-direct LLM egress did not compose (RVW-800/820, HIGH) | A change is verified against the **system** it joins, not only against its own tests | Two correct changes (TASK-031 CSP × TASK-009 LLM) broke a **Must** REQ in the deployed artefact; the suite could not see it (jsdom enforces no CSP) | **NEW.** Add a **composition/integration pass before DELIVER** when a sprint is built from parallel streams; make it reason across the seams the streams share. Follow-up → pool + Axe 2 Theme A |
| **"302 green" was not evidence the deployed thing worked** — the suite structurally cannot model CSP/network egress | A green suite is evidence about the **code under test** | The exact production failure (a refused egress) was invisible to the suite; only a reviewer + the served header caught it | **NEW (a variant of the sprint-6 "measured the wrong substrate" family).** Add a **served-build smoke** (the built, served, header-bearing artefact). Follow-up → Axe 2 Theme C |
| **The docs checker read nothing** — `tools/check-docs.mjs` passed vacuously (RVW-841; the sprint-7 TSTs were bare H3 with no `**Validates:**`) and was never run for real (RVW-803) | A check **ran** and **read** what it claims | The new review-substrate guard (LRN-008) **existed as a real tool but did not guard the current data**; it had no input | **RECURRENCE of `truth-in-measurement` (the measurement instrument again).** Feed the checker `**Validates:**` data (done) + **run** it via a `check-docs` script. Follow-up → pool + Axe 2 Theme B |
| **The reverse-trace class recurred a 7th time** — the sprint-7 REQs' and the carried sprint-6 REQs' `tested_by` unsynced (RVW-842/846) | Every **added/changed** REQ carries its `tested_by` bullet + matrix cell before delivery | Invisible to the deterministic check (the changed-REQ case was still only partly engineered) | **RECURRENCE (7th).** Sync at `/gse:reqs`; complete the checker's changed-REQ case. Follow-up → pool |
| **The backlog state was never advanced** — all 20 tasks still `planned` (RVW-843) | Each activity close drives the TASK status transitions | `status.yaml`/`backlog.yaml` did not describe the sprint under review; the plan/status also lagged (RVW-844) | **RECURRENCE of the "state lags the artefacts" family.** Reconcile (done, + DEC-035); make the status advance a per-transition obligation. Follow-up → Axe 2 Theme D |
| **The over-budget norm recurred a 3rd consecutive sprint** — 37 vs 4 (DEC-034), after 13 vs 4 and 7 vs 4 | The sprint budget is a **Hard guardrail** | The one-question Gate was overridden again on the first ask; `budget_per_sprint: 4` is now **3-for-3 wrong** | **RECURRENCE (3rd consecutive).** Re-anchor `budget_per_sprint`; add the escalating brake. Follow-up → Axe 2 Theme E |
| **The suite was flaky** — TST-074/080/046 timed out under parallel load (RVW-840/804) | The suite is **deterministic** | A "286 green" run did not reproduce; a different test failed each time | Raise `testTimeout` / cap workers (done). Record green only on a **reproducible** run. Follow-up → pool |
| **TASK-024 not fully resolved** — the HIGH + the enforce-by-test part unproven (RVW-845) | A task is closed when its acceptance criteria are met | The UI half is done; the enforcement half is unproven | **KEPT OPEN** (TASK-024); the residual is carried. Follow-up → pool |
| **`src/game/llm.ts` is a second `src/` network module** unnamed by REQ-105/the design (RVW-809) | REQ-105 names the single `src/` network module | The LLM adapter adds a second egress site not enumerated by the scope clause | Amend REQ-105's enumeration (a lightweight REQ amendment) → pool |
| **The carried design overview lagged the code** — the seeded overview described the sprint-6 system, not the delivered pyramid/LLM/mobile system | The six overview sections are updated **in place** so the latest design.md is always complete | Recurring "artefacts lag the code" family (RVW-027 → … → this) | Reconcile the overview at this consolidation (done in the seeded `sprint-08/design.md`) |
| **The blind-round-1 UI test is owed** — the session contract verified sound, but no UI-level round-1 test (RVW-847) | A behavioural contract is verified at the level the user sees | The code is right; the proof is partial | Add the UI round-1 test → pool |
| **The mobile test proves structure, not "no horizontal scroll"** (RVW-805) — jsdom computes no layout | A test asserts what its name says | AC1 ("no horizontal scroll") is not automatable in jsdom | Be honest in the TST name; keep the manual/served check → pool |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **No composition/integration check for parallel streams** | The exact class that broke REQ-019 in production can recur whenever streams meet | Add a pre-DELIVER composition pass (Axe 2 Theme A) |
| **No served-build smoke** | A green suite cannot catch CSP/egress/header defects (jsdom models neither) | Add a served-build smoke (Axe 2 Theme C) |
| **The docs checker is unwired / was unfed** | The reverse-trace and format guards silently pass | A `check-docs` script + `**Validates:**` data + the self-test (Axe 2 Theme B) |
| **The changed/added-REQ reverse-trace case is incomplete** (RVW-842/846; 7th recurrence) | The next added/changed REQ can recur an 8th time | Complete TASK-034's changed-REQ case + parser scope |
| **`src/game/llm.ts` not enumerated by REQ-105 / the design** (RVW-809) | A second `src/` egress site is outside the stated attack-surface clause | Amend REQ-105's enumeration (lightweight REQ amendment) |
| **The LLM CORS caveat** — the browser-direct call can be blocked by the provider's CORS **regardless of the CSP**; the fallback holds but the LLM feature may be inert | The headline feature may not actually run for a real user, even with a valid key | **Verify or proxy** → open-questions.md OQ-007; pool |
| **The online DB is ephemeral in the container** (no volume) | Rooms vanish on redeploy | Declare a volume or accept ephemeral → open-questions.md OQ-008; pool |
| **The online live verification is incomplete** — the lobby seats/bots and a real 2-human match unverified end-to-end | The online mode's live behaviour is asserted, not observed | A live 2-client verification → open-questions.md OQ-009; pool |
| **TASK-024 not fully resolved** (RVW-845) | A pre-existing HIGH/its enforcement is unproven | Keep TASK-024 open; close the enforcement half |
| **TASK-018 (compact the backlog) — deferred** | `backlog.yaml` is large (~1 500 lines) | The backlog compaction → open-questions.md OQ-010; pool |
| **Residual LOW cleanups** — `session.deck` vestigial (RVW-807), the `firstLeader` rng guard (RVW-808), the `advanced`-bot empty-unseen edge (RVW-850) | Small correctness/consistency nits | Pool |

> **Pool-bound follow-ups (for the orchestrator to add — NOT created here):**
> 1. **A pre-DELIVER composition / integration pass** for parallel-stream sprints (`artefact_type: test`) — reason across the seams two streams share; the CSP × egress collision is the worked example.
> 2. **A served-build smoke** (`artefact_type: test`) — start the built server, assert the served document **and its headers** (CSP `connect-src`), and a real origin allowance.
> 3. **Wire and feed the docs checker** — a `check-docs` script + `**Validates:**` data on every TST + the seeded-violation self-test.
> 4. **Complete TASK-034's changed/added-REQ reverse-trace case** (re-prioritise — now 7th recurrence).
> 5. **REQ-105 amendment** — enumerate `src/game/llm.ts` as a second `src/` network module.
> 6. **The blind-round-1 UI test** (RVW-847) and the **honest mobile AC1** (RVW-805).
> 7. **The residual LOWs** — `session.deck` (RVW-807), the `firstLeader` guard (RVW-808), the `advanced`-bot edge (RVW-850).
> 8. **The four carried open questions** (open-questions.md) — LLM CORS, DB volume/TTL, online live verification, TASK-018.
> 9. **Re-anchor `budget_per_sprint`** (Axe 2 Theme E).
>
> **Already in the backlog pool — no new item needed:** **TASK-024** (sprint-4 findings; keep open).

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-010 | `composition-over-parts` — verify the **integrated, deployed** thing, not each part: a CSP and a browser-direct egress were each correct and together broke a Must REQ; a suite that cannot model the environment (jsdom ≠ CSP/egress) reports green | RVW-800/820 (the CSP × LLM collision) + the live verification (the served CSP carries the provider origin) |
| LRN-011 | `checker-must-run-and-be-fed` — a check that is *present* but *not run* and *not fed input* is not a check; the docs checker passed vacuously because the TSTs carried no `**Validates:**` bullet | RVW-841/803; LRN-006/LRN-008 (the measurement-substrate family) |

_This delegation writes only under `docs/sprints/`; the notes are written by the coach/orchestrator in `docs/learning/`. **LRN-006** (`measurement-substrate`) and **LRN-008** (`review-substrate-freshness`) remain live conventions; sprint 7 **reinforces both** (an inert checker; a suite that measured the code but not the deployment)._

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint. Full structured entries in [methodology-feedback.md](methodology-feedback.md)._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| **A composition defect from parallel streams** — the CSP × browser-direct LLM egress broke REQ-019 in production; the suite could not see it | RVW-800/820; DEC-035; `release.md` | parallel-streams / composition (**NEW**) | HIGH |
| **The suite is not the deployment** — jsdom models no CSP/egress, so "302 green" did not prove the deployed app worked | RVW-800/820; `test-strategy.md`; the live verification | truth-in-measurement (code → deployed) | HIGH |
| **The docs checker read nothing** — it passed vacuously (no `**Validates:**` data) and was never run for real | RVW-841/803; LRN-008 | review-substrate / checker (**RECURRENCE**) | HIGH |
| **The reverse-trace class recurred a 7th time** — the sprint-7 and carried sprint-6 REQs' `tested_by` unsynced | RVW-842/846; sprint-6 Theme B | reverse-trace (**RECURRENCE 7th**) | MEDIUM |
| **The backlog state was never advanced** — all 20 tasks still `planned`; plan/status lagged too | RVW-843/844; DEC-035 | state-lags-artefacts (**RECURRENCE**) | MEDIUM |
| **The over-budget norm recurred a 3rd consecutive sprint** — 37 vs 4 (after 13 vs 4, 7 vs 4) | DEC-034; `plan-summary.md → ## Budget` | budget-guardrail (**RECURRENCE 3rd**) | HIGH |
| **The suite was flaky under parallel load** — the "286 green" claim did not reproduce | RVW-840/804 | truth-in-measurement (**RECURRENCE**) | HIGH |
| **The deploy was verified end-to-end** — version + online API `201` + the served CSP header | `release.md`; `review.md` (DA positives) | deployment-evidence (positive) | LOW |
| **0 rejected findings** — every finding evidence-backed (unlike sprint-6's false HIGH) | `review.md` | review-efficacy (positive) | LOW |
| **The LLM key handling was clean** — memory-only, header-only, unrendered, unlogged, unproxied | RVW (security positives); REQ-107 | security-by-construction (positive) | LOW |
| **The parallel streams delivered 21 tasks** — a real throughput lever | DEC-035; `plan-summary.md` | velocity (positive, with a cost) | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — Parallel streams need a composition/integration check (NEW)** | The parallel split delivered 21 tasks where a single stream never exceeded ~7; the merge held; the review caught the one collision that mattered | Two correct changes (CSP × browser-direct egress) broke a **Must** REQ **only in composition**; nothing owned the seam between the streams; the merge was hand-resolved (DEC-035) | No precondition that verifies the **integration** of changes that meet — only per-feature tests | A **composition/integration pass before DELIVER** for parallel-stream sprints: enumerate the seams the streams share (headers × egress, security × feature, client × server) and reason across each; record it as a preflight |
| **B — The reverse-trace class (7th) + the inert checker (RECURRENCE)** | The checker **ran** and the self-test (TST-094) proves it can catch a seeded violation | The real sprint-7 TSTs were **bare H3 with no `**Validates:**`**, so the checker read nothing; it was also **never run** (no script). The changed-REQ case was still only partly built | The checker is not **executed** in the pipeline and not **fed**; the changed/added-REQ case is incomplete | **Run + feed** the checker: a `check-docs` script, a `**Validates:**` bullet on every TST, and complete TASK-034's changed-REQ case |
| **C — The suite is not the deployment (NEW variant of the measurement family)** | The live verification (version + API `201` + the CSP header) is the honest evidence | jsdom enforces **no CSP** and models **no network egress**, so the exact production failure was structurally invisible; a green suite reported success on a broken deployment | No **served-build smoke**; no environment-aware assertion | Add a **served-build smoke** (the built, served, header-bearing artefact) as a DELIVER preflight |
| **D — State and artefacts lag the sprint (RECURRENCE)** | The DA caught it and it was reconciled the same day | `backlog.yaml` (all `planned`), `plan.yaml` and `status.yaml` did not describe the sprint under review (RVW-843/844) | The status advance is not enforced at each activity close during a parallel run | Make the TASK-status transition and the plan/status update a **per-close obligation**; audit after a parallel sprint |
| **E — Budget guardrail strength (RECURRENCE, 3rd consecutive)** | The over-scope was recorded honestly (DEC-034) with the user's directive as context | The Hard budget Gate is a one-question, recommended-but-overridable default with no escalating brake; 37/4 (≈ 9×) was accepted on the first ask — `budget_per_sprint: 4` is now 3-for-3 wrong | No escalating brake; no mandated partial-delivery plan; no re-anchoring | (1) Re-anchor `budget_per_sprint` to the observed norm; (2) when scope > 2× budget, require a **mandated partial-delivery plan** or a second confirmation; (3) re-Gate each scope addition |
| **F — Deployment evidence + a clean security review (POSITIVE)** | The deploy was verified end-to-end; the LLM key handling was clean; 0 findings rejected | — (the mechanisms worked) | — | Keep the multi-perspective + DA pass; make the production smoke (version + API + headers) a recorded DELIVER step |

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **the sprint-7 raw observations** across the workflow axes (the sprint-6 compound summarized sprints 0–6; the sprint-7 entries — if any were written before this compound — are the ones to condense) → one summary entry per fired axis. Respond to the sprint-6 challenge: *(a) did the reverse-trace class recur a 7th time? **Yes** (RVW-842/846). (b) Was the review-tree precondition adopted? **No** — not needed this sprint (the docs travelled), but the review still read the code tree, which was the substrate for the composition finding. (c) Did a 3rd consecutive over-budget sprint re-anchor the calibration? **No** — it recurred at 37/4.*

**Coach note — the 7-sprint trend (honest, and the project is now finished).**
- **`sprint_velocity` — the 4-point calibration is fully aspirational:** 4 → 4 → 4 → 4 → **13** → **7** → **37** points. The final sprint was a **deliberate closure** (the user's "integrate all remaining tasks" directive, DEC-034), executed by two parallel streams; the reference (`budget_per_sprint: 4`) has never described a sprint 5–7.
- **`quality_trends` — the code stayed high and honest; the recurring weakness is the measuring substrate, now including the deployed environment.** HIGH findings: **4 → 0 → 1 → 1 → 2 → 1 → 6** (sprint 7's elevated count reflects a **bigger sprint**, not a code regression: 5 of the 6 are *process/measurement* HIGHs — the composition defect is the one genuine product HIGH, and it is a *composition* defect, not a logic error). Tests: **44 → 62 → 109 → 138 → 194 → 230 → 302**; coverage ≈ 96–98 % (far above the ≥ 60 % floor).
- **`process_deviation` — the reverse-trace family recurred (7th) and gained a fourth variant:** sprint 3 name↔measurement, sprint 5 tooling, sprint 6 the review substrate, **sprint 7 the integration/deployed environment** (the suite measured the code, not the deployment).
- **`sustainability` — still degenerate:** every sprint ran as one long session on one or two days (a course context, not a signal).
- **Calibration:** the P16 counters remain `0` after seven sprints — **recorded, not recalibrated** (still not falsifiable).

**The 7-sprint signal, in one line:** the recurring failure was **never the code** (stable and honest, DA-verified every sprint) — it was **the substrate that measures and links the code**, and sprint 7's final form is: **a suite that measures the parts but not the deployed whole.** The closing lesson: *verify the integrated, deployed thing — not the parts.*

### Closure Gate Outcome

- **Observations collected:** 11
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
| LRN-010 | `composition-over-parts` — verify the integrated, deployed thing; a CSP and a browser-direct egress were each correct and together broke a Must REQ; a suite that cannot model the environment (jsdom ≠ CSP/egress) reports green | RVW-800/820 + the live verification | `docs/learning/LRN-010-composition-over-parts.md` |
| LRN-011 | `checker-must-run-and-be-fed` — a check that is present but not run and not fed input is not a check | RVW-841/803 | `docs/learning/LRN-011-checker-must-run-and-be-fed.md` |

_LRN-004 (`truth-in-measurement`), LRN-005 (`ui-domain-seam`), LRN-006 (`measurement-substrate`) and LRN-008 (`review-substrate-freshness`) remain live conventions; sprint 7 **reinforces** them (an inert checker; a suite that measured the code but not the deployment)._

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `composition / integration verification` (a correct part ≠ a correct whole) | mentioned | **introduced** — the CSP × egress collision; verify the seam, not the parts | RVW-800/820 |
| `deployment-evidence` (a running system, not a test count) | practiced (sprint 6) | **reinforced + sharpened** — the live check named the version, the API and the security header; and the suite's structural blind spot (CSP/egress) became explicit | `release.md`; RVW-800/820 |
| `engineering-checks` (a corrective action must be executable **and fed**) | reinforced (sprint 5/6) | **reinforced** — the checker was present but unfed and unrun (the `**Validates:**` gap) | RVW-841/803 |
| `truth-in-measurement` (name ↔ measurement) | extended (sprint 6: stale input) | **extended** — the measurement can be green and still miss a deployment-level defect (the environment is part of the measurement) | RVW-800/820/840 |
| `security-by-construction` (invariants enforced structurally) | reinforced (sprint 6) | **reinforced** — the LLM key in memory only, header-only, unrendered/unlogged/unproxied; a pre-PRODUCE secret-handling review | REQ-107; the security positives |
| `root-cause-discipline` (probe-before-patch) | reinforced (sprint 6) | **reinforced** — the composition defect was diagnosed across two features before the one-line fix | RVW-800/820 |

### Proactive LEARN Proposals

1. **Verify the integration, not the parts** — the sprint's headline lesson. A Content-Security-Policy and a browser-direct API call were both correct; together they broke a required feature **in production**, and the test suite was green the whole time because jsdom enforces no CSP. *How* to check that changes which meet actually compose — and *why* a green suite can hide it. *(Preamble offered at the next activity start; note LRN-010 proposed.)*
2. **A check must run — and be fed** — the docs checker existed, passed, and read nothing, because the tests it inspected carried no `**Validates:**` link and the checker was never wired into a command. *Why* "the check exists" is not "the check works". *(Low pressure; note LRN-011 proposed; RVW-841/803.)*
3. **A browser-held secret and the CORS wall** — the LLM key never touches your server (memory-only, provider-direct), which removes your server from the trust path — and *also* means the provider's CORS policy, not your CSP, is the real gate. *(Low pressure; REQ-107; open-questions.md OQ-007.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — the parallel-stream composition check (NEW; the CSP × LLM collision) | Local export only (`github.enabled: false`) | GitHub enabled; the pre-DELIVER composition pass can be cited as the resolution |
| Theme B — the reverse-trace class (7th) + the inert checker | Local export only; the checker fix + TASK-034 are in the pool | GitHub enabled, or the class recurs an 8th time |
| Theme C — the suite is not the deployment | Local export only; the served-build smoke is a pool item | GitHub enabled, or a served-environment defect ships again |
| Theme D — state/artefacts lag the sprint | Local export only | GitHub enabled, or the state lag recurs |
| Theme E — budget guardrail strength (3rd consecutive over-budget) | Local export only; a user-comfort choice | GitHub enabled, or a 4th consecutive over-budget sprint |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | **21 TASKs** — the whole remaining backlog (features, hardening, audit/checker residue, LOWs) |
| Complexity consumed | 37 / 37 points (**budget 4 — an over-budget override, DEC-034**) |
| Review findings resolved | **6 HIGH + 10 MEDIUM + 6 LOW (22 total)** across 3 perspectives; **0 rejected**; all HIGH+MEDIUM addressed (the CSP/egress HIGH fixed; the docs/state HIGHs resolved by the orchestrator; the code HIGH/MEDIUMs by FIX) |
| Tests at close | **302 / 302 passing** (43 files; two consecutive green runs); typecheck 0; build 0; **deployed live** (the version, the online API `201`, the CSP header) |
| Decisions | DEC-034 (the 37-vs-4 override), DEC-035 (the parallel streams + hand merge) |
| Learning notes generated | 2 proposed (LRN-010, LRN-011); LRN-006/LRN-008 reinforced |
| Methodology observations / themes | 11 / 6 |
| Health score at close | see `status.yaml → health` (the sprint-7 recompute is the orchestrator's Finalize step) |

### Top 3 Takeaways

1. **The backlog closed honestly — and the deploy was verified end-to-end.** v0.7.0 is feature-complete for the agreed scope: mobile UI, a **working LLM opponent** (a clean secret-handling surface — 0 key defects), the **pyramid rounds**, blind round 1, bot difficulty, display names, the sorted green-winner scoreboard and the online lobby — plus the hardening and the residue. The delivery evidence is a **running system** (the version, the online API `201`, the CSP header), not a test count.
2. **The headline lesson is composition — the integration, not the parts.** A sprint built by **two parallel streams** added a **CSP** and a **browser-direct LLM egress** that were each correct and together broke a **Must** REQ in production, while **302 tests stayed green** because jsdom enforces no CSP. Fixing it was one line; **detecting it required reasoning across two features** — and the suite structurally could not. This is a **new variant of the measurement-substrate family**: *does the integrated, deployed thing actually work?* → **verify the integration, not the parts.**
3. **The recurring classes held to the last, and the measuring substrate is the whole story.** The **reverse-trace** recurred a **7th** time; the new **docs checker passed vacuously** (present, unfed, unrun); the **suite was flaky** ("302 green" needed two runs to be true); the **backlog state never advanced**; and the **over-budget norm** recurred a **3rd consecutive** sprint (37 vs 4). Across seven sprints the failure was **never code quality** (stable and honest, DA-verified each sprint) — it was **the check, the link, the tree, and finally the deployed whole** that fail to be verified as claimed.
