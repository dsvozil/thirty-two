---
gse:
  type: compound
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [RVW-023, RVW-024, RVW-025, RVW-026, RVW-039, DEC-005, DEC-011]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Capitalization — Sprint 1

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> _Sprint 1 (Full mode) delivered the **Thirty-Two** rules engine to `main` under tag `v0.1.0` — 4/4 tasks, 4/4 complexity points, 44 tests, `src/game` line coverage 98.48 %. Review found 33 findings (4 HIGH / 13 MEDIUM / 16 LOW); FIX closed all 4 HIGH + 13 MEDIUM; 16 LOW + RVW-039 (accepted, DEC-011) remain. DEC-001…011 recorded._

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **Framework-free pure module** (`src/game/`, DEC-001/DES-001), boundary guarded by a policy test (TST-018) | The engine is importable by the future UI (TASK-005) and bot (TASK-004) with no rewrite; the boundary can no longer drift unseen | Yes — the default shape for any future rule/logic core |
| **Injected seedable RNG** (DEC-002/DES-002) | The two random rules (shuffle, first leader) are deterministic under test — no flaky tests | Yes — the pattern for any nondeterministic rule |
| **Role-agnostic alias identity** (DEC-008 → DEC-009, `Player1`…`PlayerN`) | The engine is player-count agnostic; display names become a later layer (TASK-011) with no signature change | Yes — decouple identity from role |
| **atdd** — acceptance test first, seen failing, per code task (TASK-001/002/003) | Every implementation landed behind a red→green acceptance test (11/16/29 tests) | Yes — config `testing.strategy: auto` |
| **Review as 5 perspectives + devil's advocate** (33 findings; converging-signal counts, e.g. TST-018 flagged by 4 of 6 passes) | Caught a real class of defect (*claimed-but-not-verified*) that example tests missed | Yes — the multi-perspective REVIEW |
| **Test-driven FIX with probe evidence** (RVW-029/030: `scoreRound(['alice'])` printed `alice` before the fix; χ² probe for the shuffle) | Each fix is anchored in an observable falsification, not a guess (P16 root-cause discipline) | Yes — probe-before-patch |
| **Delivery hygiene** — `--no-ff` sprint merge, tag `v0.1.0`, branches + worktrees pruned, release notes + plan-summary + TCP-001 evidence | Reproducible release with an evidence trail | Yes — every DELIVER |
| **Budget held at 4/4** with no `budget_pressure` / `velocity_risk` / `significant_scope_drift` alert raised | Planning matched execution | Yes |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **TST-018 / TST-017 declared in `test-strategy.md` but never written** (RVW-024/025, HIGH) | The strategy was written as a *target* in the present tense; nothing checked that a declared TST exists in code | Add a pre-DELIVER check: every declared `TST-NNN` maps to a real test; report declared-vs-implemented |
| **REQ-102's ≥60 % coverage floor reported `pass` with a null metric** (RVW-026, HIGH) | `@vitest/coverage-v8` was never installed; the metric was asserted, never measured | A Must NFR with a numeric metric must carry a real measurement or be marked `not measured` — never `pass` with a null |
| **Docker build broken by `.dockerignore` (`docs`) vs the build's test stage** (RVW-023, HIGH) | The locally-green suite ran where `docs/` exists; no one ran the container build | Add the "image builds" AC as a pre-DELIVER check (TASK-006) |
| **`design.md` contract still said `human`/`bot` after DEC-009** (RVW-027, MEDIUM) | The alias rename amended the prose but not the two contract/data-model lines sprint 2 would copy | On any design-contract amendment, reconcile the dependent artefacts before closure |
| **`coherence.scope_changes` empty despite 3 documented out-of-plan changes** (RVW-039, MEDIUM) | No activity writes `plan.yaml.coherence.scope_changes` mechanically | Maintain scope changes automatically at each deviation |
| **`features.md` headline "29 tests green" was wrong (true: 44)** (RVW-036, MEDIUM) | A hand-written snapshot never re-derived from a test run | Make test counts machine-checked (or drop them) |
| **Preview-ahead scaffold landed in `src/` owned by no sprint-1 task** (RVW-039) | DEC-005 sanctioned the deviation but no owner/removal plan was attached | Require an owning TASK + review trigger on any preview-ahead |
| **`test-strategy.md` stated aspirational facts in the present tense** (RVW-037, MEDIUM) | No "Actual (sprint N)" status per TST; component names drifted; no CI exists | Add an "Actual" status per TST; fix component names; note "no CI yet" |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Framework-free pure core + policy-test boundary** — a dependency-free `src/game/` module imported by UI/bot, with TST-018 statically asserting no React/DOM/network import. Apply whenever logic must outlive its first consumer.
2. **Injected seedable RNG** — randomness enters only through an injected `Rng` (DEC-002), so random rules are deterministic under test and swappable in production. Apply to any nondeterministic rule (shuffle, dice, sampling).
3. **Alias identity decoupled from role** — the engine identifies players by `Player1…PlayerN`, never `human`/`bot` (DEC-009). Apply to any multi-actor entity to stay extensible and to layer display names later.
4. **Fixtures derived from the implementation's own scorer** — test round fixtures compute `winner = scoreRound(tricks)` rather than hand-labelling, removing label↔behaviour drift (RVW-033). Apply to any object with a derived field.
5. **Composition test as the integration seam** — `play.ts` wires the small helpers into a whole match so the *wiring* (deal → trick → leader hand-off → score) is itself tested (TST-017). Apply when a module is "a set of helpers" and the risk lives in their composition.
6. **Statistical/property test for distribution claims** — a χ² goodness-of-fit test over 32 000 seeded shuffles (TST-004c) catches bias a permutation-only check cannot. Apply to any "uniform"/"fair" claim.
7. **Probe-before-patch evidence** — reproduce the defect observably (print, χ² probe, red test) before patching (RVW-029/030). Apply to every FIX.
8. **Dependency-free tooling as a pure-Node script** — `tools/render-features.mjs` renders Markdown→HTML with no new package (DEC-010). Apply when the toolchain must stay portable.

### Best Practices Confirmed

1. **atdd for code tasks tracing a REQ** — each of TASK-001/002/003 shipped its acceptance test first (`gse(sprint-01/test)` then `gse(sprint-01/feat)`); the failing test was shown.
2. **Multi-perspective review with converging-signal counts** — reporting how many passes flagged a finding (TST-018: 4 of 6) gave a defensible priority signal.
3. **Root-cause + evidence commit trailers** — every FIX commit carries `Root cause:` and `Evidence:` lines (P16), making the fix auditable and preventing speculative patching.
4. **Gate decisions with consequence horizons + excluded alternative** — DEC-001…011 each state Now/3-months/1-year and one credible excluded alternative.
5. **Test-campaign evidence before delivery** — `TCP-001` recorded 9 files / 44 tests / coverage at delivery.
6. **main is sacred** — no direct commits; the sprint merged by `--no-ff`; branches and worktrees pruned after delivery (config `cleanup_on_deliver`).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Scope changes`, with the corrective action for future sprints._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **TST-018 / TST-017 declared but missing** (RVW-024/025, HIGH) | A declared test exists and runs | Declared in `test-strategy.md` (TST-018 even cited as "enforced by a policy test" in DEC-001); no such test existed | Before DELIVER, assert every declared `TST-NNN` resolves to a real test; show declared-vs-implemented |
| **Coverage floor unmeasurable yet `pass`** (RVW-026, HIGH) | A Must NFR's metric is measured | No coverage provider; `test_evidence.status: pass`, metric `null` | A numeric Must metric is measured or marked `not measured`; never `pass` with a null |
| **Docker context vs test stage** (RVW-023, HIGH) | The shipped image builds | `.dockerignore` excluded `docs/`; the build's test stage read a doc and aborted — invisible to the local suite | Run the image build as a pre-DELIVER check |
| **Preview-ahead the sprint-2 page** (DEC-005 / DEC-011, methodology-deviation) | PREVIEW is just-in-time; sprint 1 has no UI → skip PREVIEW | The user asked to validate the game screen early; a scaffold landed in `src/`, unowned by a sprint-1 task | Keep preview-aheads disposable *and* attach an owning TASK + removal plan; record them in `coherence.scope_changes` |
| **Mid-produce design amendment (DEC-009 alias rename)** | A design change is made in DESIGN | The alias rename arrived at PRODUCE closure, needed a refactor branch across TASK-001/002/003, and left `design.md` contracts drifting until FIX (RVW-027) | A design amendment during PRODUCE must list its dependent artefacts and reconcile them before closure (or use `/gse:design --decision`) |
| **Record-only-on-main vs integration-branch divergence** | The integration branch is the sprint's single code line | The integration branch was found **10 commits behind main**; records were committed on `main` while code lived on integration | A preflight reconciles `main` ↔ `gse/sprint-NN/integration` before PRODUCE and DELIVER (an integration-freshness check) |
| **`features.md` count drift (29 vs 44)** (RVW-036) | Metrics in a doc are true | A hand-written count from the post-TASK-003 state drifted as the suite grew | Machine-check any number in a generated doc (TST-019) |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **16 LOW findings** — RVW-040 (`export *` breadth), RVW-041 (`dealRound` union drift), RVW-042 (`leaders()` comment), RVW-043 (mutable vs `readonly`), RVW-044 (renderer unused / MD↔HTML drift), RVW-045 (redundant `!`), RVW-046 (duplicated `card()` fixture), RVW-047 (image `src` scheme), RVW-048 (`rng()` range-check), RVW-049 (TST-014 component field), RVW-050 (evidence package), RVW-051 (TST-006 self-derived ordering), RVW-052 (REQ-001 AC3 at deal level only), RVW-053 (REQ-004 AC1 completeness), RVW-054 (round domain inconsistent), RVW-055 (rule-numbering divergence) | Cosmetic/upkeep; none blocks delivery | Batch as a low-priority upkeep task in a later sprint (or fold into the task that next touches each file) |
| **`scoreMatch` trusts `Round.winner` without cross-checking `Round.tricks`** (noted at RVW-033; deliberately not changed) | A caller can pass an internally inconsistent `Round` and get a wrong result | Decide whether `scoreMatch` should reject an inconsistent `Round` (`RuleError`) and test it |
| **Sprint-2 preview scaffold in `src/`** (RVW-039, DEC-011) | Unreferenced, untested React in `src/` until TASK-005 replaces it | Owned by TASK-005; delete if TASK-005 is descoped (DEC-011 review trigger) |
| **Player display names** (TASK-011, already in the backlog pool) | Deferred by design (DEC-009) | Already tracked as TASK-011 — nothing to add |

> **Backlog candidates for next sprint (for the orchestrator to add — not created here):**
> 1. An upkeep task for the **16 LOW findings** (`artefact_type: refactor`).
> 2. A task to **cross-check `Round.winner` against `Round.tricks` in `scoreMatch`** (decide + test).
> 3. **Player display names** — already exists as `TASK-011`; no new item needed.

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-001 | `property-based-testing` — statistical/property-based testing (the shuffle-uniformity χ² test) | Review/FIX introduced a χ² goodness-of-fit test (TST-004c) — a concept worth explaining |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| Preview-ahead the sprint-2 page during sprint 1; the scaffold then landed in `src/` unowned by a sprint-1 task | DEC-005, DEC-011, RVW-039, `plan-summary.md` scope changes | sprint-boundary | MEDIUM |
| `coherence.scope_changes` was empty despite three documented out-of-plan changes | RVW-039 | sprint-boundary | MEDIUM |
| DEC-009 alias rename arrived at PRODUCE closure and left `design.md` contracts drifting until FIX | DEC-008, DEC-009, RVW-027 | decision-timing | MEDIUM |
| DEC-004 and DEC-006 were "originally an inform-tier choice; the user promoted it to a Gate" — full re-derivation for a low-stakes choice | DEC-004, DEC-006 | gate-ergonomics | LOW |
| Integration branch found **10 commits behind `main`** (records on `main`, code on integration) | `status.yaml` workflow_observations (TASK-001), conversation | git-topology | MEDIUM |
| Properties/tests declared as "enforced" in `design.md`/DEC-001 and `test-strategy.md` with no test behind them | RVW-024, RVW-025, RVW-037 | claim-vs-evidence | HIGH |
| A Must NFR (REQ-102) reported `pass` with an unmeasurable metric (no coverage provider) | RVW-026 | claim-vs-evidence | HIGH |
| The `docs/`-in-`.dockerignore` failure was invisible to the local green suite | RVW-023 | claim-vs-evidence | HIGH |
| The evidence package (`test-reports/`) was captured only at DELIVER (Step 1.5), after REVIEW | RVW-050, TCP-001 | evidence-substrate | LOW |
| The protect-main guardrail's behaviour depends on the working directory / worktree (cwd-relative) | conversation (**reconstructed — P15 Moderate confidence; verify**) | guardrail-portability | LOW |
| Coach trend axes (`sprint_velocity`, `quality_trends`, `sustainability`) cannot run with a single sprint of history — each skip recorded | `status.yaml` workflow_observations, `config.yaml` coach axes | coach-history | LOW |
| P16 thresholds (pushback 3/5/8; root-cause 2/3/4) were never exercised (`consecutive_acceptances: 0`, `fix_attempts_on_current_symptom: 0`) | `status.yaml` counters | calibration | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — Sprint-boundary integrity** (preview-ahead + out-of-plan scope) | The deviation was recorded and visible (DEC-005) as a bounded, logic-free scaffold; DELIVER carried `release.md` "Known Issues" | Sprint-2 code inside sprint 1's diff; no owner/removal plan; `coherence.scope_changes` never written | Mechanical capture of out-of-plan scope changes; a required owner + removal plan when previewing ahead | PREVIEW/PRODUCE append `plan.yaml.coherence.scope_changes` automatically at each deviation; a preview-ahead requires an owning TASK + review trigger attached at the same Gate |
| **B — Decision timing during PRODUCE** | `/gse:produce` closure escalated the mid-produce design change; DEC-008/DEC-009 were recorded as full Gate decisions | A design contract changed mid-produce and dependent artefacts (`design.md` contract/data model) drifted until FIX | A design amendment does not auto-list the artefacts that depend on it | When a `design`-type Gate decision is taken during PRODUCE, auto-list its dependent artefacts (or route via `/gse:design --decision`) and reconcile before closure |
| **C — Gate ergonomics on small choices** | The P16 Inform-tier summary surfaced autonomous choices; the user retained control (promoted two) | Promoting a low-stakes inform-tier choice re-derives the full Gate (^ options + consequence horizons) for a cosmetic decision | A lightweight "promote to Gate" that reuses the inform rationale | Allow promoting an inform-tier decision to a Gate by reusing its recorded rationale (no full re-derivation); or present promoted choices as a batch |
| **D — Evidence substrate (claim-vs-evidence)** | REVIEW + devil's advocate surfaced the gap; FIX implemented the missing tests and the coverage provider | Declared tests absent; a Must metric reported `pass` unmeasured; the Docker build broke invisibly; aspirational present-tense docs | No check that declared TSTs exist; no block on an unmeasured numeric Must metric; the evidence campaign ran only at DELIVER | (1) assert every declared `TST-NNN` exists before DELIVER; (2) a numeric Must metric is measured or marked `not measured`; (3) run the evidence campaign before DELIVER, not during it; (4) an "Actual" status per TST |
| **E — Git topology & record-keeping divergence** | main stayed clean; the divergence was detected and fixed before DELIVER; a `gse-backup/` tag preceded the merge | The integration branch was 10 commits behind `main` — records on `main`, code on integration → merge-corruption risk | No preflight reconciles `main` ↔ the sprint integration branch before PRODUCE/DELIVER | Add an integration-freshness preflight (Step 0) to PRODUCE and DELIVER: report and reconcile `main` ↔ `gse/sprint-NN/integration` |
| **F — Guardrail portability (cwd/worktree-relative)** | `protect_main` held — no direct commits to `main`; worktree isolation worked | The hook's evaluation depends on the working directory/branch, which is not stated where the guardrail fires | Guardrails do not report the repo root + current branch they evaluated | Guardrails print the evaluated repo root + branch on every pass/warn; document worktree/cwd semantics next to `protect_main` |
| **G — Coach trend maturity (insufficient history)** | Every no-op was recorded as a `skip` observation (the empty case leaves a trace); CONFIGURATION coherent (`coach.enabled: true`, trend axes on) | Trend axes need ≥ 3 sprints; only 1 exists, so no trend is available | The ledger has no standard "insufficient history (n/3)" status | Emit a standard `trend deferred (1/3 sprints)` skip so `/gse:audit` can distinguish "not yet" from "never ran"; **do not synthesise a 1-sprint trend** |

### Closure Gate Outcome

- **Observations collected:** 12
- **Themes identified:** 7
- **Route chosen:** local export
- **References:**
  - `methodology-feedback.md`: produced
  - `compound-tickets-draft.yaml`: not produced
- **Reason options 2/3 were not offered:** `config.yaml → github.enabled: false` — per SKILL Step 2.3, only the local-export route is available. An upstream repository *does* resolve (`gse.json → https://github.com/nicolasguelfi/gensem`), so GitHub tickets can be proposed later via `/gse:integrate` Axe 2 if the user enables GitHub.

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **11 raw observations from sprint 1 across 3 axes** (`workflow_health` ×8, `process_deviation` ×2, `quality_trends` ×1) → 3 summary entries. The 3 sprint-0 entries remain raw.

**Trend axes — explicit skip, not a fabricated trend:** `sprint_velocity`, `quality_trends` and `sustainability` each require ≥ 3 sprints of history (design §5.17). Only **1** sprint exists, so no cross-sprint trend is asserted this sprint.

**Calibration note:** the P16 pushback thresholds (beginner 3 / intermediate 5 / expert 8) and the root-cause escalation thresholds (beginner 2 / intermediate 3 / expert 4) were **never triggered** in a single sprint (`consecutive_acceptances: 0`, `fix_attempts_on_current_symptom: 0`, `pushback_dismissed: 0`). This is **not falsifiable** with one sprint — recorded, **no recalibration** proposed.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-001 | `property-based-testing` | The χ² shuffle-uniformity test (TST-004c) added in FIX (RVW-029); the coverage provider / line-vs-branch distinction (RVW-026); declared-vs-achieved test levels (RVW-037) | `docs/learning/LRN-001-property-based-testing.md` |

### Competency Map Updates

_Populated in `profile.yaml → competency_map.topics` by the orchestrator (this delegation does not write `.gse/`); recorded here as suggestions._

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `property-based-testing` (distribution/χ² tests) | not covered | introduced — engaged with, understood the probe | TST-004c: 32 000 seeded shuffles + χ² (real ≈ 28, biased ≈ 1.3e5) |
| `coverage-measurement` (provider, line/branch/function) | not covered | introduced | RVW-026: `@vitest/coverage-v8`, `test:coverage`, 98.48 % lines vs 93.65 % branches |
| `test-level-taxonomy` (unit / integration / policy; declared vs achieved) | not covered | introduced | TST-017 integration + TST-018 policy added in FIX; the pyramid was unit-dominant (RVW-037) |
| `root-cause-discipline` (probe-before-patch) | not covered | practiced | FIX probes: `scoreRound(['alice']) → alice`; χ² before/after; red test before `play.ts` |

### Proactive LEARN Proposals

1. **Property-based & statistical testing** — you met a χ² goodness-of-fit test this sprint (the shuffle-uniformity check). *When* to reach for a distribution test instead of an example test, and how to choose the bucket/df/threshold. *(Preamble offered at the next activity start.)*
2. **What code coverage actually proves** — line vs branch vs function vs mutation; why REQ-102's "measure a Must NFR" mattered (RVW-026). *(Low pressure.)*
3. **Test levels: declared vs achieved** — unit / integration / policy, and why the sprint's pyramid was ~96 % unit despite a declared 75/10/10/5 (RVW-037). *(Low pressure.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — sprint-boundary integrity | Local export only (`github.enabled: false`) | GitHub enabled, or the theme recurs in sprint 2 |
| Theme D — evidence substrate | Local export only | GitHub enabled, or a claim-vs-evidence finding recurs |
| Theme E — git topology divergence | Local export only | GitHub enabled, or the divergence recurs |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 4 tasks (TASK-001, 002, 003, 010) |
| Complexity consumed | 4 / 4 points |
| Review findings resolved | 17 / 17 HIGH+MEDIUM (4 HIGH + 13 MEDIUM); 16 LOW open |
| Tests at close | 44 / 44 passing · `src/game` 98.48 % lines |
| Learning notes generated | 1 (LRN-001) |
| Methodology observations / themes | 12 / 7 |
| Health score at close | 8.5 / 10 |
| Health score delta | — (first sprint; no prior baseline) |

### Top 3 Takeaways

1. **Claim-vs-evidence was the sprint's dominant risk, not code correctness.** The engine was sound on the tested paths; the four HIGH findings were all *artefacts overstating what was verified* (declared-but-missing tests, an unmeasured Must metric, a build break hidden by a green local suite). The methodology's answer is mechanical checks before DELIVER, not more prose.
2. **The framework-free core + injected RNG + alias identity are now the project's reusable patterns** — they made the engine testable, deterministic and extensible, and they are the templates for sprint 2's UI and sprint 3's bot.
3. **The sprint's process friction is structural, not personal** — preview-ahead, a mid-produce design amendment, and a `main`↔integration divergence all point to missing *automatic* capture (scope changes, dependent artefacts, branch freshness). These become targeted methodology improvements in `methodology-feedback.md`.
