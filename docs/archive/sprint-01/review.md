---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/integration
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-001, TASK-002, TASK-003, TASK-010]
    implements: []
    tested_by: []
    decided_by: []
---

# Review — Sprint 1

- **Review execution:** isolated (5 perspectives, parallel sub-agents)
- **DA execution:** isolated (devil-advocate, fresh context)
- **Scope:** `main...gse/sprint-01/integration` — 19 files, +1358 (rules engine + docs)
- **Perspectives run:** code-reviewer (2a), security-auditor (2b), requirements-analyst (2c), architect (2d), test-strategist (2e IMPL) · ux-advocate skipped (no UI surface this sprint)
- **Regression scan:** `npm run test:run` → 7 files, **33/33 pass** (no `[REGRESSION]`; no prior-sprint baseline exists)

## Summary

| Severity | Count |
|---|---|
| HIGH | 4 |
| MEDIUM | 13 |
| LOW | 16 |
| **Total** | **33** |

The engine itself is **sound** — no functional defect on the tested paths; no hallucinated API; the renderer's raw-HTML-off posture holds (empirically probed). The integrity risk is a **gap between what the artefacts claim is verified and what actually is**: three tests are declared (and in one case *present-tense "enforced"*) but never written, one Must NFR's metric is unmeasurable yet reported `pass`, and one latent defect breaks the Docker build.

**Converging signals:** TST-018 missing flagged by **4 of 6** passes; TST-017 missing by **4**; design.md `human`/`bot` drift by **4**.

---

## HIGH

### RVW-023 [HIGH] — TST-019 makes the Docker build fail
- **perspective:** devil-advocate · **task:** TASK-010 / TASK-006
- **location:** `.dockerignore:10` (`docs`) vs `Dockerfile:33-34` (`COPY . .` then `RUN ${TEST_CMD} && ${BUILD_CMD}`) and `tests/docs/features.test.ts` (reads `docs/sprints/sprint-01/features.md`)
- **finding:** `docs` is in `.dockerignore`, so the build context has no `docs/`; stage 1 runs the test suite, TST-019's first assertion `existsSync(features.md)` fails → non-zero exit → `&&` aborts the build. Invisible to the local green suite (where `docs/` exists).
- **suggestion:** drop `docs` from `.dockerignore` (preferred — the doc is meant to be committed) **or** make TST-019 `skipIf` the doc set is absent, and add TASK-006's "image builds" AC as a pre-deliver check.
- **status:** fixed
- **fixed_by_commit:** 3595261

### RVW-024 [HIGH] — DEC-001 "enforced by a policy test" that does not exist (TST-018)
- **perspective:** architect + requirements-analyst + code-reviewer + test-strategist + devil-advocate · **task:** TASK-001/002/003
- **location:** `.gse/decisions.md` DEC-001; `design.md:59,105`; `test-strategy.md` TST-018
- **finding:** the sprint's single architectural Gate decision (framework-free `src/game/`) is documented as enforced by a policy test; **no such test exists** (`grep TST-018 tests/` → nothing). The property holds today by inspection, but nothing prevents drift in sprint 2. False-certainty pattern (P16).
- **suggestion:** implement TST-018 (~15-line static scan of `src/game/**` for `react`/`react-dom`/DOM globals) — and fold REQ-101's "no network" clause in (see RVW-034).
- **status:** fixed
- **fixed_by_commit:** d60f78d

### RVW-025 [HIGH] — TST-017 (integration) declared but missing; no engine composition exists
- **perspective:** requirements-analyst + test-strategist + code-reviewer + devil-advocate · **task:** TASK-003
- **location:** `test-strategy.md` TST-017 + Coverage Map; `tests/game/*` (no `TST-017`)
- **finding:** the strategy declares a full-match integration test and claims it covers REQ-001/002/003/005; it does not exist. `match.test.ts` explicitly treats trick resolution as out of scope, so a broken `resolveTrick` or a wrong leader hand-off cannot fail any test. The engine is a set of 9 unconnected helpers, not a composed engine.
- **suggestion:** add `playMatch`/`playRound` (or at least a TST-017 deal→trick→leader→score integration test); REQ-001 AC3 "played to the end" and REQ-005 AC3 are then genuinely covered.
- **status:** fixed
- **fixed_by_commit:** 94385eb

### RVW-026 [HIGH] — REQ-102's ≥60% coverage floor is unverifiable yet reported `pass`
- **perspective:** requirements-analyst + test-strategist + devil-advocate · **task:** TASK-001/002/003
- **location:** `reqs.md` REQ-102; `.gse/config.yaml` `testing.coverage.minimum: 60`; `backlog.yaml` `code_coverage: null` on every task
- **finding:** no coverage provider is installed (`@vitest/coverage-v8` absent), `vitest run --coverage` cannot run, yet `test_evidence.status: pass`. A Must NFR and a DELIVER Hard guardrail read green with no measurement behind them.
- **suggestion:** add `@vitest/coverage-v8` + a `test:coverage` script, record the real number; or mark the metric `not measured`. Do not leave `pass` with a null metric.
- **status:** fixed
- **fixed_by_commit:** 8187b95

## MEDIUM

### RVW-027 [MEDIUM] — design.md interface/data-model still says `human`/`bot` (DEC-009 amendment was partial)
- **perspective:** architect + requirements-analyst + code-reviewer + devil-advocate · **task:** TASK-001/002/003
- **location:** `design.md` Interface Contracts (line 68) and Data Model (`Deal` row) vs `src/game/types.ts`
- **finding:** the alias rename reached the prose but not the two contract lines sprint 2 will copy — a sprint-2 producer could legitimately write `deal.human`.
- **suggestion:** update the `Deal` contract + data-model row to `{ Player1, Player2, remaining }`; reconcile `roundFirstLeader`/`otherPlayer`/`removeCard`/`cardId`/`createRng` into the contract.
- **status:** fixed
- **fixed_by_commit:** 8f6882a

### RVW-028 [MEDIUM] — `DUEL` duplicated 3×; DEC-009's "add PlayerN with no signature change" is over-claimed
- **perspective:** architect + code-reviewer + devil-advocate · **task:** TASK-003
- **location:** `src/game/match.ts`, `src/game/scoring.ts`, `src/game/types.ts` (`otherPlayer`); `Deal` hardcodes two keys
- **finding:** the two-player assumption is baked into three places (duplicated `DUEL` + `otherPlayer` + `Deal`), so adding `Player3` is a signature change — contradicting DEC-009's rationale.
- **suggestion:** export a single `PLAYERS`/`DUEL` from `types.ts`; either generalise `Deal` to `Record<PlayerId, Card[]>` or narrow DEC-009's claim.
- **status:** fixed
- **fixed_by_commit:** b34de89

### RVW-029 [MEDIUM] — DES-002's promised shuffle-uniformity test is absent
- **perspective:** test-strategist · **task:** TASK-001
- **location:** `design.md` DES-002 ("A uniformity property test covers it under REQ-102") vs `tests/`
- **finding:** no distribution/bias test exists; a naive-modulo regression would still pass the current permutation checks.
- **suggestion:** add a bucket-distribution/χ² test over many seeded shuffles, or remove the claim.
- **status:** fixed
- **fixed_by_commit:** 93ddd58

### RVW-030 [MEDIUM] — `RuleError` boundary error-paths only partially tested
- **perspective:** test-strategist + devil-advocate · **task:** TASK-001/002/003
- **location:** `deck.ts` (round out of range, short deck), `trick.ts` (`removeCard` missing card), `scoring.ts` (unresolved trick)
- **finding:** the design's typed-boundary contract (RVW-011) is exercised only for `compareCards` identical pair + unknown alias; five throwing branches are untested. `scoreRound([won("alice")])` currently returns `"alice"` — an alias outside the duel.
- **suggestion:** add negative-path tests for each throw; consider rejecting unknown aliases in `scoreRound`/`scoreMatch`.
- **status:** fixed
- **fixed_by_commit:** d7e3091

### RVW-031 [MEDIUM] — `OQ-003` left `pending` after DESIGN completed (orphaned)
- **perspective:** requirements-analyst + devil-advocate · **task:** —
- **location:** `docs/intent.md` OQ-003 (`resolves_in: DESIGN`) vs `plan.yaml` (design completed)
- **finding:** DESIGN's Step-0 scan must resolve or explicitly defer `resolves_in: DESIGN` questions; the user *chose* to defer, but the entry still reads `pending` with no `resolved_in`/`answer`, so it is orphaned and cannot be re-consumed.
- **suggestion:** record the deferral on the entry (`resolved_in: DESIGN`, `answer: deferred to the LLM sprint …`) and/or re-tag `resolves_in` so a future DESIGN scan consumes it.
- **status:** fixed
- **fixed_by_commit:** 8f6882a

### RVW-032 [MEDIUM] — `reqs.md` reverse traceability unpopulated
- **perspective:** requirements-analyst · **task:** TASK-001/002/003/010
- **location:** `reqs.md` — every `tested_by (—)` and the Traceability Matrix Design/Tests columns
- **finding:** `design.md`/`test-strategy.md` link upward to the REQs, but the REQ document shows no downward links — one-directional traceability.
- **suggestion:** populate `tested_by` and the matrix columns at COMPOUND/alignment.
- **status:** fixed
- **fixed_by_commit:** 8f6882a

### RVW-033 [MEDIUM] — Scoring fixtures are internally invalid; `scoreMatch` trusts `Round.winner`
- **perspective:** devil-advocate · **task:** TASK-003
- **location:** `tests/game/scoring.test.ts` TST-010/010b
- **finding:** two fixtures label a round with a `winner` its own tricks contradict (a 1–1 round labelled a `Player1` win; a 2–1 round labelled `draw`) — the same object `scoreRound` would score differently. It also exposes that `scoreMatch` never cross-checks `Round.winner` against `Round.tricks`.
- **suggestion:** derive fixture winners via `scoreRound`; decide whether `scoreMatch` should reject an inconsistent `Round` (`RuleError`) and test it.
- **status:** fixed
- **fixed_by_commit:** c81bba0

### RVW-034 [MEDIUM] — REQ-101's timing tests cannot fail; the "no network" clause is untested
- **perspective:** test-strategist + code-reviewer + devil-advocate · **task:** TASK-001/002
- **location:** `tests/game/deck.test.ts` TST-015, `tests/game/trick.test.ts` TST-016
- **finding:** `< 100 ms` around a microsecond call is a tautology, and the substantive half of REQ-101 ("no network round-trip at any point") is asserted nowhere.
- **suggestion:** relabel the timing asserts as smoke ceilings; enforce the offline claim in the TST-018 policy scan (no `fetch`/`XMLHttpRequest`/`http` in `src/game/**`).
- **status:** fixed
- **fixed_by_commit:** 0360b3a

### RVW-035 [MEDIUM] — "fresh entropy-seeded RNG per match" asserted as fact, not implemented
- **perspective:** devil-advocate · **task:** TASK-001/002
- **location:** `src/game/rng.ts:1-2`, `design.md` DES-002 / RVW-010 resolution
- **finding:** the accepted security mitigation is written in the present tense, but no entropy entry point exists (`createRng(seed: number)` only) and there is no consumer yet; a future `createRng(1)` would make every match identical with no failing test.
- **suggestion:** add `createRngFromEntropy()` + a test that two calls differ, or reword to future tense and carry the requirement into TASK-004/005 acceptance criteria.
- **status:** fixed
- **fixed_by_commit:** 32b0f63

### RVW-036 [MEDIUM] — `features.md` headline count "29 tests green" is wrong
- **perspective:** code-reviewer + devil-advocate · **task:** TASK-010
- **location:** `docs/sprints/sprint-01/features.md:3` (+ `features.html`)
- **finding:** the suite has 33 tests (28 sprint + 5 pre-existing); "29" is the post-TASK-003 count carried into the doc. Nothing checks it, so it drifts each sprint.
- **suggestion:** remove the number or make it machine-checked (e.g. TST-019 against a vitest-reported count).
- **status:** fixed
- **fixed_by_commit:** 3ab4a8a

### RVW-037 [MEDIUM] — `test-strategy.md` states aspirational facts in the present tense
- **perspective:** test-strategist + devil-advocate · **task:** TASK-010
- **location:** `test-strategy.md:28` (CI "on every push"), `:171-177` (fixtures "to add in PRODUCE"), `:126` (TST-014 component), `:149` (TST-017 component "matching")
- **finding:** there is no CI config in the repo; the fixtures were never added; `matching` is not a module; the pyramid is presented as achieved when it is ~96% unit / 0% integration / 0% E2E.
- **suggestion:** add an "Actual (sprint 1)" status per TST; fix component names; note "no CI yet"; register the sub-test ids used in code but undeclared (TST-004b/005b/008b-c/009b/010b-c/014b).
- **status:** fixed
- **fixed_by_commit:** 8f6882a

### RVW-038 [MEDIUM] — `status.yaml` had a duplicate key (fixed) + stale freshness fields
- **perspective:** devil-advocate · **task:** —
- **location:** `.gse/status.yaml` (`workflow_observations` declared twice); `task_status_snapshot` (TASK-001..003 still `open`), `health` all zeros, `review_findings_open: 0`
- **finding:** a duplicated YAML mapping key violated state integrity; snapshot/health/review counters contradicted known state.
- **suggestion:** duplicate key **fixed this session**; snapshot + `review_findings_open` + health refreshed at this review's closure.
- **status:** fixed (duplicate key)

### RVW-039 [MEDIUM] — Sprint-2 UI scaffold landed on `main`, owned by no sprint-1 task, untested, with no removal plan
- **perspective:** devil-advocate · **task:** TASK-005 (sprint 2)
- **location:** `src/GamePreview.tsx`, `src/GamePreviewMain.tsx`, `preview.html` (on `main` and the sprint branch)
- **finding:** DEC-005 recorded the deviation correctly, but the scaffold is interactive React with view state, unreferenced by the app, untested, and has no owner/removal task — sprint-2 code inside sprint 1's diff. `plan.yaml.coherence.scope_changes` is empty despite three documented out-of-plan changes.
- **suggestion:** decide explicitly — relocate under `docs/sprints/sprint-01/preview/` (leaves `src/`) or keep with a TASK-005-linked gate; and record the scope changes in `coherence.scope_changes`.
- **status:** fixed
- **fixed_by_commit:** — (accepted as a documented deviation: DEC-011; scaffold kept as the TASK-005 PRODUCE base; scope_changes recorded in plan.yaml)

## LOW

- **RVW-040 [LOW]** `index.ts` `export *` widens the public surface beyond the contract (`otherPlayer`/`removeCard`/`cardId`/`RuleError` become API). *architect · TASK-002/003* — re-export the documented contract explicitly.
- **RVW-041 [LOW]** `dealRound(round: number)` drifted from the design's `1|2|3` (runtime guard present). *architect + code-reviewer* — restore the union or document `number` + `RuleError`.
- **RVW-042 [LOW]** `scoring.ts` `leaders()` doc-comment says "empty list when the tally is empty"; the code returns both duel players. *code-reviewer* — fix the comment.
- **RVW-043 [LOW]** `scoreRound`/`scoreMatch` accept mutable arrays while the rest of the module takes `readonly`. *code-reviewer* — widen to `readonly`.
- **RVW-044 [LOW]** `renderFeatures` is exported but unused; the HTML is never regenerated in-test, so MD↔HTML drift is unchecked. *code-reviewer* — assert `render(md) === html`.
- **RVW-045 [LOW]** Redundant non-null assertions (`!`) throughout (tsconfig strict but not `noUncheckedIndexedAccess`). *code-reviewer* — pick one policy.
- **RVW-046 [LOW]** `card()` test fixture duplicated across three test files. *code-reviewer* — extract `tests/game/fixtures.ts`.
- **RVW-047 [LOW]** Renderer does not validate the image `src` scheme (not exploitable today; trusted input, static page). *security-auditor* — reject non-relative paths / allowlist `.svg|.png`; optional CSP meta.
- **RVW-048 [LOW]** `shuffle()` does not range-check the injected `rng()` (no adversary; production RNG is in-range). *security-auditor* — clamp or assert at the boundary.
- **RVW-049 [LOW]** TST-014's strategy Component field says `trick.ts` but the test lives in `match.test.ts`. *test-strategist* — fix the field.
- **RVW-050 [LOW]** No `docs/sprints/sprint-01/test-reports/` evidence package captured. *test-strategist* — run `/gse:tests --evidence` before DELIVER.
- **RVW-051 [LOW]** TST-006 derives its expected suit ordering from the same `SUIT_RANK` constant the implementation uses; only the single `5♥`/`5♣` example pins it independently. *requirements-analyst* — hard-code the expected winner per pair.
- **RVW-052 [LOW]** REQ-001 AC3 "has played" is asserted at deal level only. *requirements-analyst* — covered by TST-017 (RVW-025) or reword AC3.
- **RVW-053 [LOW]** REQ-004 AC1 completeness: the doc omits the docs feature itself; TST-019 hard-codes its literal list and requires SVG-only (REQ-004 allows PNG). *requirements-analyst + devil-advocate* — derive the set from the sprint's REQs; accept `\.(svg|png)$`.
- **RVW-054 [LOW]** Round domain inconsistent: `dealRound` rejects round > 3, `roundFirstLeader` accepts any positive integer, `Round.number` is `1|2|3`. *devil-advocate* — pick one domain (or make it configurable per TASK-008).
- **RVW-055 [LOW]** Two rule-numbering schemes diverge: `project.md` "R4 = bot" vs `reqs.md` REQ-004 = docs, and the feature doc uses "R5". *devil-advocate* — add the R5 row to `project.md` or drop R-labels in favour of REQ ids.

---

## AI-INTEGRITY (devil's advocate)

The devil's-advocate pass found the four HIGH items above (RVW-023…026), eight of the MEDIUMs (RVW-027/028/030/031/033/034/035/036/037/038/039) and five LOWs. Notably: **no hallucinated library/API/flag**; installed versions are real and mutually consistent; the engine is correct on the tested paths. The integrity risk is **claim-vs-evidence**: tests declared-and-"enforced" that are absent, and a `pass` on a metric that cannot be measured.

_All 33 findings are non-blocking for the code's correctness but 17 (HIGH+MEDIUM) block DELIVER until resolved or explicitly accepted (see FIX)._
