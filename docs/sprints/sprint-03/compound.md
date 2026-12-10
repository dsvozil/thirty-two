---
gse:
  type: compound
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [RVW-107, RVW-108, RVW-109, RVW-110, RVW-111, RVW-112, RVW-113, RVW-114, RVW-115, RVW-116, RVW-117, RVW-118, RVW-119, DEC-016, DEC-017, DEC-018, DEC-019, DEC-020]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Capitalization — Sprint 3

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> _Sprint 3 (Full mode) delivered the **playable page + accessibility** to `main` under tag `v0.3.0` (merge `87aa486`, `--no-ff`) — 2/2 tasks, 4/4 complexity points, **109 tests**, `src/game` line coverage 98.13 %, `src/play` 97.5 %. Review found **29 findings (1 HIGH / 12 MEDIUM / 16 LOW)** across **6 isolated perspectives + the devil's advocate**; FIX closed all 13 HIGH+MEDIUM. DEC-016…020 recorded._
>
> **_The headline is a recurrence — named honestly._** The review's single HIGH (RVW-107) was that the **recurring corrective actions recurred a THIRD time**: the reverse-trace sync and the carried-artefact amendment were recorded at the end of sprint 1 and in sprint 2's compound, `reqs.md:235` repeated the reminder — yet REQ-007/REQ-103 shipped with empty reverse links and the design contract shipped stale. What is **new** this sprint: it was fixed **at the root** — DEC-020 turns the reverse-trace check into an **executed** DELIVER preflight (the check already existed in `config.yaml` but had **never been run**) — and the **integration-freshness preflight** was applied for the **first time**. The honest verdict: **the recording→execution cycle was finally broken for the reverse-trace class, and the git-topology class did not recur — but the same "recording is not implementing" failure mode is what drove all three sprints, and the artefact-lag / test-falsifiability classes recurred again** (doc count, design contract, two unfalsifiable tests). The lessons are now engineered, not re-recorded — for two of the three classes._

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **The play page is honest** — 94→109 tests, `src/game` 98.03→98.13 %, `src/play` 97.5 %, **no new dependency** (DEC-018), REQ-007 AC6 holds end-to-end (DA-verified) | A correct, honest implementation; the DA found **no CRITICAL** and confirmed every headline figure against `coverage-summary.json` | Yes |
| **The interactive session seam** (`src/game/session.ts`, DES-005/DEC-017) — the sprint's key architectural choice, a **Gate** driven by the user | Keeps the DEC-001 boundary **structural** (UI → session → engine) rather than enforced by review; the interactive path is unit-testable without the DOM | Yes — the "step-wise orchestration lives in the pure core, the view dispatches intents" pattern |
| **Single live region for turn + result** (DES-008/RVW-100) — one polite `role="status"` | Turn and result never double-announce; every REQ-007/REQ-103 assertion has one stable role to query | Yes — one live region per logical status surface |
| **Falsifiable fixtures** — TST-031's round-2 bot fixture gives the bot **≥ 2 cards** so a non-choice fails (RVW-111) | The LRN-002 lesson applied to *UI* fixtures, not just engine tests | Yes — a fixture must be able to make its assertion fail |
| **Truth-in-measurement** — the DA's "tests that cannot fail" (RVW-111/112) and the misnamed `focusRing` token → `selectionRing` (RVW-110) were caught and corrected | A test/token now names what it actually measures; the contrast test covers **composed** pairs, not only declared hex (RVW-109) | Yes — "the name must match the measurement" |
| **The recurrence was fixed at the ROOT** — DEC-020 makes the reverse-trace check an **executed** DELIVER preflight | The check exists once and *runs*; it can no longer be "recorded and forgotten" | Yes — engineering a check > re-recording a lesson |
| **Integration-freshness preflight applied for the first time** — integration fast-forwarded to `main` before branching | The `main`↔integration divergence that bit sprints 1 and 2 did **not** recur this sprint | Yes — reconcile before you branch/merge |
| **Full-mode flow ran clean** — collect→deliver, budget held 4/4, no activity silently skipped, no `budget_pressure`/`velocity_risk`/`scope_drift` alert | Planning matched execution for a third sprint | Yes |
| **Delivery hygiene** — `--no-ff` sprint merge, tag `v0.3.0`, backup tags, **all branches pushed at sprint end (DEC-016)** then cleaned | Reproducible release, mid-sprint backup on `origin`, single readable history | Yes — every DELIVER |
| **Six isolated review perspectives + the DA (parallel)** — the DA added **10 findings including the only HIGH** | The methodology's most effective integrity net; the recurrence was caught by *the methodology reviewing itself* | Yes — multi-perspective + DA |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **The recurring corrective actions recurred a THIRD time** — REQ-007/REQ-103 shipped with empty `tested_by`/matrix cells; the design contract shipped stale (RVW-107, HIGH) | The methodology treats a **recorded** corrective action as if it were **implemented**; the reverse-trace `custom_check` existed in `config.yaml` but was never **run** | **Engineer the check** (DEC-020): it is now an executed DELIVER preflight (project-audit + reverse-link scan). Generalise: every corrective action must resolve to an executable step, not a prose reminder |
| **The design contract drifted and was reconciled twice** — `MatchSession` under-specified at DESIGN (DES-005 shape amendment added `deck`/`roundTricks` at PRODUCE; then `actingSide` absent from the contract, RVW-119) | The carried interface contract named the type but not every load-bearing selector; new code outran the doc again | On any new interface, list **every** selector the UI reads (not just the builders) before closure; reconcile the whole block, not one field |
| **The UI was unmeasured by default** — `vitest.config.ts` scoped coverage to `src/game/**`, so `src/play/**` had none despite the strategy's "UI covered by component tests" (RVW-114) | Coverage `include` listed only the module with a hard floor | Default coverage to **all shipped source dirs**, not only the one with a floor; add a modest floor for the new layer |
| **Two tests could not fail again** — TST-031's round-1 fixture (one bot card) was tautological; TST-037 "keyboard activation" only dispatched a click (RVW-111/112) | The LRN-002 falsifiability question was not asked of the *UI* tests — only the engine got it | Ask the falsifiability question per assertion, **including component tests**; relabel honestly when jsdom cannot observe the real behaviour |
| **Artefacts lag/overstate the code (the recurring family)** — the feature doc said "90 tests" while the suite ran 94 (RVW-117); the carried diagram named `MatchPage` while the code is `PlayPage` (RVW-118) | Hand-written snapshots never re-derived from a run; a renamed component not propagated to the carried doc | Make numbers machine-checked (extend the doc-contract test to counts); reconcile carried docs on any rename |
| **`REQ-103`'s measurement was misnamed** — `colors.focusRing` styled the *selection* cue; the contrast test verified only declared hex, so a rendered pair below 4.5:1 slipped through (RVW-109/110) | A token named for one thing used for another; the test read the source of truth but not the rendered result | Rename to match intent (`selectionRing`); extend the test to the **composed/rendered** pairs the components actually apply |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **The interactive session seam** — keep step-wise game orchestration in a pure, framework-free module (`src/game/session.ts`: `startMatch`/`playerPlay`/`botStep`) and let the UI be **view-only**, dispatching intents. The one-way `UI → session → engine` boundary becomes structural (a policy test can assert it), and the interactive path is unit-testable without a DOM. Apply whenever a UI must step through a domain state machine (DEC-017).
2. **One live region for one logical status surface** — fold "whose turn" and "the result" into a **single** polite `role="status"` so a screen reader never hears the same event twice (DES-008/RVW-100). Apply to any screen with a changing status line.
3. **Falsifiable fixtures (the UI form of LRN-002)** — a fixture must be able to make its assertion fail: give the bot **≥ 2 cards** so its *choice* is observably non-trivial (TST-031/RVW-111). Apply the falsifiability question to component/integration fixtures, not only engine unit tests.
4. **Truth-in-measurement** — a test or a token must **name what it measures**: `selectionRing` measures the selection cue (not the focus ring), and the contrast test checks the **composed** pairs the components render (not only the declared source). Apply whenever a name and an assertion/token drift apart (RVW-109/110/111/112).
5. **Engineer the check, don't re-record the lesson** — a corrective action is only done when it is an **executable step** (a preflight/hook/test that *runs*), not prose in a retrospective (DEC-020). Apply to every "we must remember to…" item. *(See `LRN-003`.)*
6. **Reconcile the topology before you branch/merge** — fast-forward the sprint integration branch to `main` **before** creating feature branches (and push every branch at sprint end, DEC-016), so records-on-`main` and code-on-integration can never silently diverge. Apply at every PRODUCE/DELIVER.

### Best Practices Confirmed

1. **atdd for code tasks tracing a REQ** — TASK-005's acceptance tests (`tests/play/play-page.test.tsx`) were committed first, failing (`a743cb6`), and **never modified**; the implementation followed (TCP-003).
2. **Multi-perspective review with converging-signal counts** — 6 standard perspectives + the DA; the HIGH was corroborated by three passes (DA + requirements-analyst + test-strategist), which is why it led.
3. **The devil's advocate as the integrity net** — the DA independently **re-verified** the headline claims ("94 tests", "98.03 %", "no new dependency", AC6, the drawn-match fixture) and found the only HIGH; it is the check that catches "a test that cannot fail".
4. **Root-cause + evidence commit trailers, with a before/after evidence test per fix** — every sprint-3 FIX fix is anchored in an observable (P16).
5. **Gate decisions with consequence horizons + an excluded alternative** — DEC-017 (session seam) and DEC-018 (no new dependency for a11y) each state Now/3-months/1-year and name the credible alternative not taken.
6. **Single declared artefact for colours** — the contrast test reads `src/theme.ts` tokens, not scattered inline hex (DES-009).
7. **`main` is sacred** — no direct commits; the sprint merged by `--no-ff`; branches and worktrees pruned after delivery.
8. **An honest manual check stays honest** — TST-039 (focus visibility) is recorded as a human browser action; no automated evidence is invented for what jsdom cannot compute (RVW-110; P15).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Scope changes`, with the corrective action for future sprints. **Bold marks lessons that RECURRED** — a recurrence is itself a lesson._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **The recurring corrective actions were recorded (again) and not implemented (again)** (RVW-107, HIGH, `[AI-INTEGRITY]`) | A recorded corrective action is carried out before the next delivery | The sprint-2 compound promised a "pre-DELIVER reverse-link check"; `reqs.md:235` repeated it; the `custom_check` was even in `config.yaml` — yet REQ-007/103 shipped with empty reverse links and the design contract shipped stale | **RECURRENCE (3rd).** Engineer the check: DEC-020 makes it an **executed** DELIVER preflight. **Rule: a corrective action is done when it *runs*, not when it is *recorded*.** |
| **The carried design contract lagged the code** (RVW-119; DES-005 shape amendment) | A carried interface contract matches the code before the next PRODUCE | `MatchSession` was under-specified (`deck`/`roundTricks` added at PRODUCE; `actingSide` absent from the block) — reconciled **twice** | **RECURRENCE of the "artefacts lag the code" family (RVW-027 → RVW-072 → RVW-118/119).** When a new interface is declared, list **every** selector/field the consumer reads; reconcile the whole block before closure |
| **Two tests could not fail** — a tautological UI fixture (TST-031) and a "keyboard activation" test that only dispatched a click (TST-037) (RVW-111/112) | A test observes the behaviour it names | The round-1 fixture dealt the bot one card (any implementation passes); `fireEvent.click` cannot distinguish a keyboard-operable control | **RECURRENCE of sprint-2 Theme D (TST-025/RVW-069, the `>=` boundary/RVW-073).** Ask the falsifiability question per assertion — **including component tests**; relabel honestly (TST-037 → "activation handler"; the real check is the manual TST-039) |
| **The feature doc stated a false test count** — "90 tests" vs the suite's 94 (RVW-117) | A metric in a generated doc is true | A hand-written count from the post-TASK-005 state drifted as the suite grew | **RECURRENCE (3rd) of the sprint-1 count-drift lesson (RVW-036).** Extend the doc-contract test (TST-019) to assert the count, or drop the number from prose |
| **`src/play` was unmeasured** (RVW-114) | The test strategy's "UI covered by component tests" is measured | Coverage `include` scoped to `src/game/**` only | **RECURRENCE (weaker) of the sprint-1 "unmeasured Must metric" class (RVW-026).** Default coverage to all shipped source dirs; add a modest floor for the UI layer (now on — `src/play` 97.5 %) |
| **`REQ-103`'s measurement was misnamed / weaker than asserted** — `focusRing` styled the selection cue; the contrast test read only declared hex (RVW-109/110) | A REQ's stated measurement verifies what it names | The rendered placeholder/disabled-label pairs fell below 4.5:1 while the test passed; the token name did not match its use | Rename (`selectionRing`); test the **composed** pairs; keep the manual focus check honest (RVW-110) |
| **Deploy dropped from the sprint** (TASK-006 deferred) | The sprint goal as first planned | Deploy was dropped (budget 5 → 4) to keep the page + docs; recorded in `docs/ideas.md` and `plan-summary → ## Scope changes` | A deliberate, recorded scope change — **not** a deviation; keep distinguishing deliberate scope changes from drift |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **16 open LOW findings** — RVW-120 (AC2 notation vs rendered suit symbols), RVW-121 (REQ-102 coverage figure stale), RVW-122 (error-path tests untraced), RVW-123 (duplicated `cardFace` style), RVW-124 (unused exports `suitSymbol`/`ThemeColors`), RVW-125 (`colors.background` never applied), RVW-126 (redundant hand-membership check), RVW-127 (TST-044 seed-dependent; `playerPlay` out-of-phase throw unexecuted), RVW-128 (sprint-1 `style.css` residue), RVW-129 (no round indicator), RVW-130 (`index.html` title still "miniproject"), RVW-131 (`New match` no confirmation), RVW-132 (status region re-announces), RVW-133 (magic numbers `botMoveDelayMs = 350`, `opacity .5`), RVW-134 (dangling provenance comment in `session.ts`), RVW-135 (minor reuse nits) | Cosmetic/upkeep; none blocks delivery | Batch as a low-priority upkeep task, or fold into the task that next touches each file |
| **TST-039 — the focus-visibility manual check** | A human must confirm a visible focus ring in a real browser before REQ-103's 2.4.7 can be called *verified* | A genuine human action (no automated substitute without a dependency) — perform before the next UI delivery | 
| **The stale REQ-102 coverage figure** (RVW-121) — `98.48 %` (sprint-1 close) still carried | A trace cites an out-of-date number — the "artefacts lag" theme inside the traceability layer | Refresh at the next `/gse:reqs` (flagged in `alignment.md`) |
| **Starter residue** — `style.css` (RVW-128), the unreferenced starter `api.ts`/server (RVW-096, DEC-019) | Dead code carried in the app until the deploy sprint | Owned by **TASK-006** (deploy) — remove the starter files + build server step |
| **`src/play` coverage floor** is modest; UI branches still thin (RVW-114 partially addressed) | New UI branches could regress unwatched | Raise the floor as the UI grows (menu/help, TASK-020/021) |
| **Bot leading rule is shallow; difficulty deferred** (TASK-015) | A gameplay limitation, not a defect | Already tracked as **TASK-015** |
| **The LLM opponent** (TASK-009) must run a dedicated key-handling security review | Deferred by design (OQ-003) | Already tracked as **TASK-009** |

> **Backlog candidates for next sprint (for the orchestrator to add — NOT created here):**
> 1. An upkeep task for the **16 open LOW findings** (RVW-120…135; `artefact_type: code`/`refactor`) — note RVW-121 (REQ-102 figure) is best owned by the next `/gse:reqs`, and RVW-128/130 fold into **TASK-006**.
> 2. A task to **record the TST-039 manual focus check** as sprint evidence (or close it as accepted) once a human confirms the ring in a browser.
> 3. A task to **extend the doc-contract test (TST-019) to assert the test count** so the sprint-1/3 count-drift class cannot recur a 4th time (`artefact_type: test`).
>
> **Already in the backlog pool — no new item needed:** **TASK-006** (deploy; owns the starter-file cleanup, RVW-096/128/130), **TASK-015** (bot difficulty), **TASK-016** (sprint-2 LOWs + REQ-102 coverage trace — the same class as RVW-121), **TASK-019** (common deck), **TASK-020** (main menu), **TASK-021** (help screen).

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-003 | `engineering-checks` — engineering a check vs recording a lesson (turn a retrospective into a deterministic, executed gate — the RVW-107 → DEC-020 arc) | FIX fixed the 3rd recurrence **at the root**: the reverse-trace check, already in `config.yaml`, had never been run; DEC-020 makes it an executed DELIVER preflight |
| LRN-004 | `truth-in-measurement` — a test/token must name what it measures (the misnamed `selectionRing`; the contrast test that read declared but not composed pairs; "tests that cannot fail") | RVW-109/110 (misnamed token, declared-only contrast test) and RVW-111/112 (falsifiable fixture; click≠keyboard) |
| LRN-005 | `ui-domain-seam` — keeping a view derivational-free (the `src/game/session.ts` seam; WHY AC5 was weaker than asserted until `isLeading`/`tricksWon` moved back into the session) | DES-005/DEC-017 + RVW-113 (the view re-derived the "leading" predicate and recomputed the tally) |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| The sprint's own review recorded the recurring corrective actions **again** — the reverse-trace sync and the carried-artefact amendment shipped unimplemented for a **third** sprint | RVW-107; `review.md` HIGH | check-vs-lesson | HIGH |
| A reverse-trace `custom_check` **already existed in `config.yaml`** but was never **executed** — the defect was "not run", not "not known" | DEC-020; `config.yaml → review.custom_checks` | check-vs-lesson | HIGH |
| FIX fixed it **at the root**: the reverse-trace requirement is now an **executed DELIVER preflight** (project-audit + reverse-link scan), and `config.yaml` renames the check as executed | DEC-020; `status.yaml` workflow_observations (`/gse:fix`) | check-vs-lesson (positive) | LOW |
| The **integration-freshness preflight was applied for the first time** (integration fast-forwarded to `main` before branching); **no** branch-divergence recurrence is recorded this sprint | `status.yaml` workflow_observations (`/gse:produce` TASK-005) | git-topology (positive) | LOW |
| Advisor ticket #2 **accepted**: `git push --all` at each sprint's end (DEC-016) — implemented at DELIVER before cleanup | DEC-016; `plan-summary.md → ## Scope changes` | external-review intake (positive) | LOW |
| The **6-perspective parallel review + the DA** worked: the DA added **10 findings including the only HIGH**; the HIGH was 3-pass corroborated | `review.md` (perspectives + DA section) | review-efficacy | MEDIUM |
| `src/play/**` had **no coverage measurement** — the strategy's "UI covered by component tests" was unmeasured; now on (97.5 %) | RVW-114; `vitest.config.ts` | evidence-substrate | MEDIUM |
| **Two tests could not fail** again (a tautological UI fixture; a "keyboard" test that only clicked) — the sprint-2 Theme D class recurred in the UI layer | RVW-111/112; `LRN-002` | test-falsifiability (RECURRENCE) | MEDIUM |
| The feature doc **stated a false test count** ("90" vs 94) — the sprint-1 count-drift class recurred a **third** time | RVW-117 | artefact-drift (RECURRENCE) | MEDIUM |
| The carried design contract **lagged the code** and was reconciled **twice** (`MatchSession` shape; `actingSide`) — the "artefacts lag" family recurred | RVW-119; DES-005 amendment | artefact-drift (RECURRENCE) | MEDIUM |
| **Truth-in-measurement gap**: `focusRing` styled the selection cue; the contrast test verified declared hex only, so a rendered pair below 4.5:1 passed | RVW-109/110 | truth-in-measurement | MEDIUM |
| The coach now has **3 sprints of history** — the trend axes (`sprint_velocity`, `quality_trends`, `sustainability`) can run **formally** for the first time | `status.yaml` workflow_observations (sprints 1–3) | coach-history (3/3) | MEDIUM |
| The **manual focus check (TST-039)** stayed a genuine human action — no invented evidence for what jsdom cannot compute | RVW-110; `test-strategy.md` | evidence-substrate (positive, honest) | LOW |
| P16 thresholds (pushback 3/5/8; root-cause 2/3/4) are **still untriggered** across 3 sprints (`consecutive_acceptances: 0`) — still not falsifiable | `status.yaml` counters | calibration | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — Recording a check vs executing it (the recurrence → root-fix arc)** | The DA caught the recurrence; FIX fixed it at the **root** — DEC-020 turns the reverse-trace requirement into an **executed** DELIVER preflight; `config.yaml` now names it as executed | The corrective actions were **recorded for a third sprint and not implemented**; the very check that would have caught them existed in `config.yaml` but was **never run**. The methodology treats "recorded" as "implemented" | No distinction between a **recorded** corrective action and an **executed** one; no mechanism guarantees a declared `custom_check` actually runs | **Every corrective action must resolve to an executable step** (a preflight/hook/test that runs) — the DEC-020 pattern. Add a "recorded vs executed" audit: a `custom_check` (or compound lesson) with no executable home is an open finding, not a closed one |
| **B — Git topology & integration freshness (first preflight; positive)** | The integration-freshness preflight was **applied for the first time** (fast-forward before branching); advisor #2's `push --all` at sprint end (DEC-016) was implemented; the 3-sprint divergence streak **did not recur** | The preflight was again applied **manually/inside PRODUCE** rather than as a named, reported Step 0 with a HEAD-distance figure — so its effect is inferable, not auditable | No standard "HEAD distance `main` ↔ integration" report at PRODUCE/DELIVER open | Formalise the preflight as a **named Step 0** on PRODUCE and DELIVER that **reports** the HEAD distance before reconciling; keep the DEC-016 sprint-end push |
| **C — Review efficacy: 6 parallel perspectives + the devil's advocate (positive)** | The 6-perspective + DA pass produced 29 findings with converging-signal ranking; the DA added 10 findings **including the only HIGH**, and independently re-verified the headline claims (94 tests, 98.03 %, no new dependency, AC6) | None material — the mechanism is the methodology's strongest integrity net | The DA runs only at REVIEW; the same "can this claim fail?" instinct is not applied at PRODUCE closure | Keep the DA mandatory at REVIEW; **reuse the falsifiability question at PRODUCE closure** for the sprint's new tests (it would have caught RVW-111/112 before REVIEW) |
| **D — Evidence substrate: unmeasured UI + honest manual check** | The manual focus check (TST-039) is recorded honestly (no invented evidence); the review caught the unmeasured UI and FIX turned coverage on (97.5 %) | Coverage `include` defaulted to the one module with a floor, so a **whole shipped layer** (`src/play/**`) was unmeasured — the sprint-1 "unmeasured Must metric" class, weaker | Coverage config does not default to **all shipped source dirs**; a new layer can be born unmeasured | Default coverage `include` to every shipped source dir (add a floor per layer); treat "a new layer with no coverage entry" as an open finding |
| **E — Truthfulness of artefacts and tests (RECURRING)** | The recurrence was caught each time by the review/DA; FIX corrected the count, the diagram name, the token name, and made the tests falsifiable | The **same family** recurred: a false doc count (RVW-117, 3rd), a lagging design contract (RVW-118/119), two tests that cannot fail (RVW-111/112), and a misnamed token + declared-only contrast test (RVW-109/110) | No per-assertion falsifiability step **in the UI layer**; numbers in generated docs are not machine-checked; a token/name is not reconciled with its use | (1) Extend the doc-contract test to assert **counts** (kills the count-drift class); (2) ask the falsifiability question **per component test** at PRODUCE closure; (3) reconcile names↔use on any rename (the LRN-004 discipline) |
| **F — Coach trend maturity (3/3) & calibration** | 3 sprints of `workflow_observations` exist; the trend axes can now **formally** run for the first time — a stable velocity (4/4 ×3), a quality direction, and a visible process signal (the recurrence) | The P16 pushback/root-cause thresholds remain **untriggered** across 3 sprints — not falsifiable; `sprint_velocity` and `sustainability` are flat because every sprint ran in one long session on one day | No trend is surfaced automatically (the ledger is written but not read back as a formal trend) | Acknowledge the **first formal 3-sprint trend** in this compound (below); keep thresholds recorded-but-not-recalibrated (still not falsifiable at 3 sprints); the actionable signal is **Theme A** |

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **~20 raw observations from sprint 3 across 2 axes** (`workflow_health` ×12, `quality_trends` ×5) → 2 summary entries. The sprint-0 raw entries and the sprint-1/2 (already summarized) entries remain as-is.

**Coach note — the first formal 3-sprint trend (honest).** Unlike sprint 1 (`trend deferred (1/3)`) and sprint 2 (`trend deferred (2/3)`), **sprint 3 is the third data point**, so the trend axes can now be read as trends, not directions:
- **`quality_trends` — the trend is a *recurrence*, not a decline.** HIGH findings per sprint: **4 → 0 → 1**; tests: **44 → 62 → 109**; `src/game` coverage: **98.48 % → 98.69 % → 98.13 %** (flat, essentially saturated). The single sprint-3 HIGH is **not** a new defect class — it is the *same* "artefacts lag / lessons not executed" class that drove sprints 1 and 2, finally caught in the act. The honest read: **the code quality trend is stable-and-good; the *methodology-adherence* trend is the one that was degrading** (a corrective action survived three sprints unimplemented) — and this sprint is the first one where it was **broken at the root**.
- **`sprint_velocity` — perfectly stable:** 4/4 points delivered in all three sprints; no `budget_pressure`/`velocity_risk` alert in any sprint.
- **`process_deviation` — the git-topology divergence reached a 3rd occurrence (sprints 1–2) and then stopped** (the freshness preflight was applied in sprint 3); the reverse-trace class reached a 3rd occurrence and was **root-fixed** (DEC-020). One class (unjournaled in-FIX Gates, sprint-2 Theme B) did **not** recur.
- **`sustainability` — flat/degenerate:** all three sprints ran as single long sessions on 2026-12-10, so cadence drift is unobservable (a course-artefact, not a signal).
- **Calibration:** the P16 counters are still `0` after 3 sprints — **recorded, not recalibrated** (still not falsifiable).

**The 3-sprint signal, in one line:** the recurring failure was never the code — it was **recording lessons instead of engineering checks**; sprint 3 is the first sprints where that cycle was explicitly broken (DEC-020 + the applied freshness preflight), and the trend to watch is whether the remaining families (truth-in-measurement, unmeasured layers) get the same engineering treatment.

### Closure Gate Outcome

- **Observations collected:** 14
- **Themes identified:** 6
- **Route chosen:** local export
- **References:**
  - `methodology-feedback.md`: produced
  - `compound-tickets-draft.yaml`: not produced
- **Reason options 2/3 were not offered:** `config.yaml → github.enabled: false` — per SKILL Step 2.3, only the local-export route is available. An upstream repository *does* resolve (`gse.json → https://github.com/nicolasguelfi/gensem`), so GitHub tickets can be proposed later via `/gse:integrate` Axe 2 if the user enables GitHub.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-003 | `engineering-checks` — engineering a check vs recording a lesson (a retrospective becomes a deterministic, executed gate) | FIX fixed the 3rd recurrence at the root: the reverse-trace check already existed in `config.yaml` but was never run; DEC-020 makes it an executed DELIVER preflight | `docs/learning/LRN-003-engineering-checks.md` |
| LRN-004 | `truth-in-measurement` — a test or token must name what it actually measures | RVW-109/110 (the `focusRing` token styled the selection cue; the contrast test read declared hex, not the rendered pairs); RVW-111/112 (a tautological UI fixture; a "keyboard" test that only clicked) | `docs/learning/LRN-004-truth-in-measurement.md` |
| LRN-005 | `ui-domain-seam` — keeping a view derivational-free | DES-005/DEC-017 (the `src/game/session.ts` seam) + RVW-113 (the view re-derived the "leading" predicate and recomputed the tally until `isLeading`/`tricksWon` moved back into the session) | `docs/learning/LRN-005-ui-domain-seam.md` |

### Competency Map Updates

_Applied in `profile.yaml → competency_map.topics` by the orchestrator (this delegation does not write `.gse/`); recorded here as suggestions._

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `engineering-checks` (a corrective action must be executable) | not covered | introduced — saw a lesson recorded for 3 sprints, and the fix that made it **run** | RVW-107 → DEC-020 (executed DELIVER preflight) |
| `truth-in-measurement` (name ↔ measurement) | not covered | introduced — a token named for the focus ring styled the selection; a "keyboard" test only clicked | RVW-109/110/111/112 |
| `ui-domain-seam` (view derivational-free) | not covered | introduced — why AC5 was weaker than asserted until the rule logic moved back into the session | DES-005/DEC-017; RVW-113 |
| `mutation-testing` (can the test fail?) | explained (LRN-002) | reinforced — the class **recurred in the UI layer** (a tautological fixture, a click masquerading as a keypress) | RVW-111/112 |
| `architecture-fitness-functions` (policy tests as enforced rules) | practiced | reinforced — the import-graph policy test (TST-034) enforces REQ-007 AC5 structurally; but RVW-113 showed a **3-name denylist** is a weak fitness function | TST-034; RVW-113 (strengthen to a positive `../game` allowlist) |
| `input-shape-enforcement` (make an invariant inexpressible) | mentioned | practiced/reinforced — the page cannot leak a bot card id by construction (count-only DOM; fixed generic error message) | REQ-007 AC6; DES-008 (error path) |
| `root-cause-discipline` (probe-before-patch) | practiced | reinforced — every sprint-3 FIX proven by a before/after evidence test | FIX commits `8288fcc`/`8a549ec`/`e75929a`/`5776515`/`d5bf38f`/`374ebdb`/`6ee4f16`/`3e5efed`/`e25a8ab`/`804e173`/`2fbc482` |
| `evidence-substrate` (declared vs measured) | reinforced (sprint 1) | reinforced — coverage extended to the UI layer; the manual focus check kept honestly unclaimed | RVW-114 (coverage on); RVW-110 (manual, no invented evidence) |

### Proactive LEARN Proposals

1. **Engineering a check instead of recording a lesson** — the sprint's clearest lesson. A corrective action sat in the compound and in `config.yaml` for three sprints and changed nothing until it became a **step that runs** (DEC-020). *When* to turn a retrospective lesson into a deterministic gate, and how to tell a "recorded" check from an "executed" one. *(Preamble offered at the next activity start; note file `LRN-003` already written.)*
2. **Truth-in-measurement** — a test that cannot fail and a token named for one thing but used for another both look "green" while proving nothing (RVW-109/110/111/112). *How* to keep a name and its measurement aligned, on both engine and UI tests. *(Low pressure; note `LRN-004`.)*
3. **Keeping a view derivational-free** — why the play page's "is this a new trick being led?" predicate belonged in `src/game/session.ts`, not in JSX (RVW-113), and how a policy test can enforce the seam. *(Low pressure; note `LRN-005`.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — recording vs executing a check (RECURRING 3×, now root-fixed) | Local export only (`github.enabled: false`) | GitHub enabled; the root-fix (DEC-020) can be cited as the resolution when a ticket is finally filed |
| Theme B — integration-freshness preflight (applied manually) | Local export only | GitHub enabled, or the divergence recurs *despite* the preflight |
| Theme E — truthfulness of artefacts and tests (RECURRING ≥3×) | Local export only | GitHub enabled, or the family recurs a 4th time |
| Theme F — coach first formal 3-sprint trend; calibration still not falsifiable | Local export only; not actionable until more sprints + a counter event | a P16 counter finally triggers, or after 5+ sprints |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 2 tasks (TASK-005, TASK-017) |
| Complexity consumed | 4 / 4 points |
| Review findings resolved | 13 / 13 HIGH+MEDIUM (1 HIGH + 12 MEDIUM); 1 LOW fixed; 16 LOW open (non-blocking) |
| Tests at close | 109 / 109 passing · `src/game` 98.13 % lines · `src/play` 97.5 % lines |
| Decisions | DEC-016…020 (Gate: 016/017/018; Inform: 019/020) |
| Learning notes generated | 3 (LRN-003, LRN-004, LRN-005) |
| Methodology observations / themes | 14 / 6 |
| Health score at close | 9.3 / 10 (`status.yaml`) |
| Health score delta | +0.5 vs sprint 2 (8.8) |

### Top 3 Takeaways

1. **The headline is a recurrence — named honestly.** The corrective actions recorded at the end of sprint 1 and in sprint 2's compound came back a **third** time: REQ-007/103 shipped with empty reverse links and the design contract shipped stale (RVW-107, the only HIGH). The genuinely new thing is that it was fixed **at the root**: DEC-020 turns the check into an **executed** DELIVER preflight, and the integration-freshness preflight was applied for the first time. Verdict: **the reverse-trace and git-topology cycles are broken; the "recorded ≠ implemented" failure mode is what drove all three sprints, and the remaining families were treated by engineering, not by re-recording — but only after a third recurrence forced it.**
2. **The code stayed honest; the truthfulness of artefacts and tests is where the sprints keep paying.** The DA re-verified every headline claim and found the only HIGH. The residue is now concentrated in **artefact/test truth-in-measurement** (a false doc count, a lagging design contract, two tests that cannot fail, a misnamed token) — the same family across three sprints. The reusable patterns this sprint — the **session seam**, the **single live region**, **falsifiable fixtures**, **truth-in-measurement**, and **engineer-the-check** — are the project's new conventions.
3. **The coach trends are now real (3/3 sprints), and they say the risk is methodology-adherence, not code quality.** Across three sprints: velocity perfectly stable (4/4 ×3), code quality stable-and-good (HIGH 4 → 0 → 1, tests 44 → 62 → 109), while the recurring failure was **recording lessons instead of engineering checks**. Sprint 3 is the first sprint where that was explicitly fixed; the trend to watch is whether the remaining families get the same treatment — and whether the preflight that was applied *manually* this sprint becomes a *named, reported* Step 0 next sprint.
