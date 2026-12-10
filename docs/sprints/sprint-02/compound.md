---
gse:
  type: compound
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [RVW-068, RVW-069, RVW-070, RVW-071, RVW-072, RVW-073, RVW-074, RVW-085, DEC-012, DEC-013, DEC-014, DEC-015]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Capitalization — Sprint 2

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> _Sprint 2 (Full mode) delivered the **bot opponent** to `main` under tag `v0.2.0` — 2/2 tasks, 4/4 complexity points, 62 tests, `src/game` line coverage 98.69 %. Review found 18 findings (**0 HIGH** / 9 MEDIUM / 9 LOW); FIX closed all 9 MEDIUM + 6 LOW; 3 LOW remain (RVW-080/081/084, non-blocking). DEC-012…015 recorded. The dominant, recurring theme: **the code is honest, but the artefacts around it lag or overstate it.**_

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **The bot rule is correct on every criterion** — all 6 review perspectives agreed `decideCard` implements REQ-006 (AC1–AC6) faithfully; the devil's advocate found **no HIGH** | A correct, honest implementation; the sprint's success is uncontested | Yes |
| **Deliberate reuse over duplication** — `lowestOf` was hoisted to a single shared helper (`trick.ts`), reused by `play.ts` and `bot.ts` (RVW-070) | The `compareCards` ordering rule no longer lives in two places (drift risk under DEC-003 closed) | Yes — one shared primitive, not two copies |
| **Boundary-error convention enforced** — `meanValue([])` now throws the engine's `RuleError` instead of a silent `0` (RVW-071) | One consistent failure mode across the module; the module's last uncovered line became a tested contract | Yes — the boundary-error convention (RVW-011) |
| **The policy seam is a *property*, not a comment** — a policy test asserts core files never import `./bot` (RVW-070) | The one-way `UI → engine → (bot is a peer)` dependency can no longer drift silently | Yes — architecture as a fitness function |
| **Tests made falsifiable** — `TST-025` rewritten from a tautology to a real contract assertion (RVW-069); a boundary test pins the strict `>` inequality (RVW-073) | The remaining defect class (a test that cannot fail) was caught and closed | Yes |
| **Public-information design** — the bot is handed the *unseen set*, never the opponent's hand; non-cheating is enforced by the **input shape** (DEC-013, AC3) | Cheating is structurally impossible, not merely tested-for | Yes |
| **Recurring doc task generalised cleanly** — one doc-contract test now owns all sprint instances via a `SPRINTS` table (DEC-015); the doc's "59 tests green" was verified against the real run before commit | The sprint-1 count-drift lesson (RVW-036) was **applied** — no number drift this sprint | Yes |
| **Advisor input → a real scope decision** — advisor ticket #1 was declined with a documented reorder (DEC-012); recorded as a `coherence.scope_changes` row | An external observation changed the plan for the better, and the change is traceable | Yes — the advisor-ticket intake |
| **Delivery hygiene** — `--no-ff` sprint merge, tag `v0.2.0`, branches + worktrees pruned, `release.md` + `plan-summary.md` + `TCP-002` evidence | Reproducible release with an evidence trail | Yes — every DELIVER |
| **Budget held at 4/4** with no `budget_pressure` / `velocity_risk` / `significant_scope_drift` alert | Planning matched execution for a second sprint | Yes |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **REQ-006's own trace fields were unsynced** (RVW-068, MEDIUM) | The REQ was written before its design/tests existed; nothing filled the reverse links (`tested_by`, matrix row) when they arrived | A pre-DELIVER check that every active REQ's `tested_by` and matrix row are populated (the reverse of the sprint-1 declared-TST check) |
| **The carried design overview still drew a bot boundary the code no longer had** (RVW-072, MEDIUM) | DEC-012 patched only the diagram *labels*, not the Architecture Overview prose — a **partial** amendment of a carried artefact | On any carried-artefact amendment, reconcile **all** dependent sections before closure (the sprint-1 "partial design amendment" lesson RECURRED) |
| **`TST-025` was tautological — a cheating bot passed it** (RVW-069, MEDIUM) | The assertion compared a call to itself; it held for any implementation | When a requirement is "cannot read X"/"never calls Y", assert the *contract* and make the wrong version fail (see LRN-002) |
| **The strict-inequality boundary was unfalsifiable in play; a `>`→`>=` mutant survived** (RVW-073, MEDIUM) | No dealable hand has an integer unseen mean, so the strict/equal distinction is unobservable — and untested | Add a boundary test on a crafted non-dealable hand whose mean is exactly a held value (done) |
| **The leading rule is a near-no-op and the docs did not say so** (RVW-074, MEDIUM) | The unseen mean is always ≈ 4.1–4.9, so "strictly beats the mean" collapses to "lead a 5+ if you hold one"; round 1 (one card) ignores it entirely | Disclose the behaviour in the feature doc (done — `features.md`); treat "is this the intended strategy?" as a behavioural Gate |
| **No NFR metric backed the bot decision; AC6 leaned on REQ-101 but REQ-101 measured only deal/trick** (RVW-075, MEDIUM) | The bot was added in sprint 2; REQ-101 was written in sprint 1 | Extend REQ-101's metric to include the bot decision (done) |
| **No acceptance criterion pinned the match-integration behaviour TST-028 validates** (RVW-076, MEDIUM) | The six ACs were all about `decideCard` in isolation | Add an integration AC (AC7, done) |
| **Health-score divergence between artefacts** — `plan-summary.md` recorded **8.3 / 10**, `status.yaml` holds **8.8 / 10** | The plan-summary was written at DELIVER Step 9.1 from a pre-recompute health; `status.yaml` recomputed later | Single source: either recompute health before the plan-summary is written, or have the summary cite the recomputed value |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Hoist the shared primitive, do not copy it** — when two modules need the same ordering (lowest card), extract one helper (`trick.ts`) and import it in both (RVW-070). Apply whenever a rule/constant is about to be implemented twice.
2. **Express an architecture rule as a *test*, not a comment** — the "engine core never imports the bot policy" one-way dependency is asserted by a policy test, so a violating import turns the suite red (RVW-070). Apply to every declared dependency direction.
3. **Enforce an invariant through the *input shape*** — the bot receives the unseen *set*, never the opponent's hand, so reading private state is not expressible (DEC-013/AC3). Apply when a "must not see X" requirement exists: make X unpassable.
4. **Make the test falsifiable (cheap mutation testing)** — predict the mutation the assertion must catch (`>→>=`, a cheating call) and confirm it fails (RVW-069/073). Apply to every security/invariant/boundary test. *(See `LRN-002`.)*
5. **One boundary-error convention across a module** — invalid input at the boundary throws a typed `RuleError`; never a plausible value (`0`, `-1`, empty) (RVW-071, §RVW-011). Apply to every pure function with a domain.
6. **Generalise a recurring doc-contract test *in place*** — a `SPRINTS` table lets one test own all per-sprint doc instances, instead of a sibling file per sprint (DEC-015). Apply to any recurring generated artefact.

### Best Practices Confirmed

1. **atdd for code tasks tracing a REQ** — `TASK-004` shipped its acceptance test first (`gse(sprint-02/test)` then `gse(sprint-02/feat)`); the failing test was shown.
2. **Multi-perspective review with converging-signal counts** — 6 passes (5 standard + devil's advocate); findings flagged by several passes ranked higher (RVW-070 was 3-pass, RVW-071 was 5-pass).
3. **Root-cause + evidence commit trailers, with a before/after evidence test per fix** — every sprint-2 FIX fix is proven by a test that fails before and passes after (P16).
4. **Gate decisions with consequence horizons + an excluded alternative** — DEC-012 (reorder) and DEC-013 (pure bot) each state Now/3-months/1-year and name the credible alternative not taken.
5. **Test-campaign evidence before delivery** — `TCP-002` recorded 10 files / 62 tests / coverage at delivery (CMP-002).
6. **`main` is sacred** — no direct commits; the sprint merged by `--no-ff`; branches and worktrees pruned after delivery.
7. **Apply the prior sprint's lesson** — the sprint-1 count-drift fix (verify a doc's test count against a real run) was carried into DEC-015's producer choices.

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` process findings and `plan-summary.md → ## Scope changes`, with the corrective action for future sprints. **Bold marks lessons that RECURRED from sprint 1** — a recurrence is itself a lesson (the sprint-1 corrective action was not yet implemented)._

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **Artefacts lag or overstate the code — REQ-006's own reverse traces** (RVW-068) | A REQ links to its design and tests | `design.md`/DES-004 and TST-020…029 all linked *to* REQ-006, but REQ-006 linked to nothing back | **RECURRENCE of sprint 1's traceability-unsynced lesson (RVW-027/RVW-032).** Add a pre-DELIVER check for *reverse* REQ links (`tested_by` + matrix row populated) before DELIVER reads them |
| **Artefacts lag the code — the carried design overview** (RVW-072) | A carried overview is updated in place when the code changes | DEC-012 patched only the diagram *labels*; the Architecture Overview prose still described the bot as a separate future component | **RECURRENCE of sprint 1's partial-design-amendment lesson (RVW-027).** When amending a carried artefact, reconcile **every** dependent section, then re-read the whole section before closure |
| **A tautological test passed a cheating bot** (RVW-069) | A test observes the behaviour it names | `TST-025` compared a call to itself — true for any implementation | Make the test falsifiable: assert the contract and confirm a wrong version fails (LRN-002) |
| **An unfalsifiable boundary let a `>=` mutant survive** (RVW-073) | A boundary requirement has a test that can fail | No dealable hand has an integer unseen mean → the strict/equal distinction was unobservable and untested | Add a boundary test on a crafted non-dealable hand (done); elsewhere, ask "what mutation would this test miss?" |
| **Two behavioural findings needed a user Gate inside FIX** (RVW-073, RVW-074) | Behavioural/semantic changes are a user decision, not a silent fix | FIX stopped and routed both to the user (who kept "strictly" and kept the leading rule) — but **no DEC- was recorded for either Gate** | Classify FIX findings (technical vs behavioural) explicitly; record every in-FIX behavioural Gate as a DEC- (see Axe 2 Theme B) |
| **Record-only-on-main ↔ integration divergence — THIRD occurrence** (RVW-085) | The sprint integration branch is the single code line; records and code live together | DEC-015 in `.gse/decisions.md` was committed on `main` while the fix work sat on the integration branch (sprint 1: the integration branch was 10 commits behind `main`) | **RECURRENCE (3rd).** Build the integration-freshness preflight proposed in sprint 1 (Axe 2 Theme A) — reconcile `main` ↔ `gse/sprint-NN/integration` before PRODUCE and DELIVER |
| **Advisor ticket #1 declined + sprint reorder** (DEC-012, methodology-deviation) | Sprints follow the card's slicing | The card placed the page (TASK-005) before the bot, but the page needs the bot to be testable; the user declined the ticket and swapped the order | Keep the card's Sprint slicing and the plan in sync — note the divergence in `plan-summary → ## Risks` (done) and update the card when next edited |
| **No NFR home for the bot decision; no AC for match integration** (RVW-075/076) | Every Must behaviour has a metric or an acceptance criterion | AC6 leaned on REQ-101, which measured only deal/trick; TST-028 validated an integration no AC pinned | When a new module is added, extend the relevant NFR's metric and add an integration AC in the same REQS pass |
| **Health-score divergence 8.3 (plan-summary) vs 8.8 (status.yaml)** | One health value across artefacts | The plan-summary captured a pre-recompute score; `status.yaml` recomputed to 8.8 | Recompute health before writing the plan-summary, or cite the recomputed value in it |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **3 open LOW findings** — RVW-080 (TST-027 is a smoke ceiling, not a baseline — label it), RVW-081 (TST-028 re-evaluates `decideCard` on the recorded input), RVW-084 (the `unseen` set is composed only in a test helper — no production caller/interface guarantees it) | Cosmetic/upkeep; none blocks delivery | Batch as a low-priority upkeep task, or fold into the task that next touches each file (see backlog candidates below) |
| **The leading rule is shallow** (RVW-074, disclosed in `features.md`) | The "beat the unseen average" rule reduces to "lead a 5+ if you hold one"; round 1 ignores it entirely. A **gameplay** limitation, not a defect | Confirm the strategy is intended (user kept it); a richer rule belongs with the difficulty work (**TASK-015**) |
| **`scoreMatch` trusts `Round.winner` without cross-checking `Round.tricks`** (sprint-1 RVW-033, carried) | A caller can pass an internally inconsistent `Round` and get a wrong result | Already tracked as **TASK-013** — decide + test |
| **Sprint-3 concern: the `unseen` set has no production caller** (RVW-084) | When the play page (TASK-005) composes the bot's input, it must build `unseen` correctly; today only a test helper does | The sprint-3 PRODUCE that wires the bot must own `unseen` composition and test it |
| **Stale coverage figure carried in REQ-102's trace** (98.48 %, the sprint-1 close; sprint-2 close is 98.69 %) | A trace cites an out-of-date number — the sprint's own "artefacts lag" theme, inside the traceability layer | Refresh at the next `/gse:reqs` (flagged in `alignment.md`) |
| **Bot difficulty / played-card memory** (TASK-015, already in the backlog pool) | Deferred by design (DEC-013, REQ-006 Definitions) | Already tracked as **TASK-015** — nothing to add |

> **Backlog candidates for next sprint (for the orchestrator to add — NOT created here):**
> 1. An upkeep task for the **3 open LOW findings** (RVW-080/081/084; `artefact_type: refactor`) — note RVW-084 is best owned by the sprint-3 play-page PRODUCE instead, since it is the `unseen`-composition concern.
> 2. A task (or audit rule) to **reconcile the health score** written into `plan-summary.md` with `status.yaml` at DELIVER (`artefact_type: config`).
> 3. A task to **refresh REQ-102's coverage trace** to the sprint-3 close figure at the next `/gse:reqs` (`artefact_type: requirement`).
> 4. **Bot difficulty (TASK-015)** and **`scoreMatch` cross-check (TASK-013)** — already exist; no new item needed.

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-002 | `mutation-testing` — proving a test can fail (tautological vs unfalsifiable tests; the cheap manual version) | FIX demonstrated it twice: `TST-025` (tautological) rewritten and the `>` boundary test added (RVW-069/073) |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint._

### Observations Gathered

| Observation | Source (RVW-/DEC-/activity/conversation) | Theme | Severity |
|-------------|------------------------------------------|-------|----------|
| `.gse/decisions.md` DEC-015 was committed on `main` while the code sat on the integration branch — the **third** record/code topology divergence | RVW-085; `status.yaml` workflow_observations (`/gse:produce` TASK-001, sprint 1); conversation | git-topology | MEDIUM |
| Two FIX findings (RVW-073, RVW-074) were **behavioural**, required a user Gate inside FIX, and were answered — but **no DEC- was recorded** | `review.md` (closing note); DEC-012…015 show no entry for either | fix-scope / decision-journal | MEDIUM |
| **Artefacts lag/overstate the code**: REQ-006's reverse traces (RVW-068) and the carried design overview (RVW-072) | RVW-068, RVW-072; `alignment.md` | artefact-drift | MEDIUM |
| **A tautological test and an unfalsifiable boundary** let two real defects through (a cheating bot; a `>=` mutant) | RVW-069, RVW-073; `review.md` | test-falsifiability | MEDIUM |
| The sprint-1 mechanical checks **held**: no declared-but-missing test, the coverage floor was measured — but the "artefact overstates" class re-emerged in traces/overview | sprint-1 Theme D vs sprint-2 RVW-068/072/073 | claim-vs-evidence (recurrence, weaker) | MEDIUM |
| Advisor ticket #1 declined + sprint reorder (bot before page) worked well and was recorded as a scope change | DEC-012; `plan-summary.md → ## Scope changes` | external-review intake | LOW (positive) |
| The card's Sprint slicing diverged from the plan after DEC-012 | `plan-summary.md → ## Risks` | scope-tracking | LOW |
| The coach recorded raw `workflow_observations` at **every** sprint-2 activity closure (the contract was honoured, not skipped) | `status.yaml` workflow_observations (sprint 2) | coach-ledger | LOW (positive) |
| The coach's `quality_trends` axis now has **2 sprints** of history — enough to see a *direction* but not a formal trend | `status.yaml` workflow_observations (sprint 1 + 2) | coach-history (2/3) | LOW |
| P16 thresholds (pushback 3/5/8; root-cause 2/3/4) still untriggered (`consecutive_acceptances: 0`) | `status.yaml` counters | calibration | LOW |
| PREVIEW ran as a **feature walkthrough** (no UI) rather than a skipped or preview-ahead activity | `status.yaml` workflow_observations (`/gse:preview` sprint 2); `preview.md` | activity-adaptation | LOW (positive) |
| Health score divergence: `plan-summary.md` says 8.3, `status.yaml` says 8.8 | `plan-summary.md → ## Outcome Metrics` vs `status.yaml → health` | metric-consistency | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — Git topology / record-keeping divergence (RECURRING, 3rd occurrence)** | The divergence was caught and fixed at closure; `main` stayed clean; a `gse-backup/` tag preceded the merge | Records (DEC-015) committed on `main` while code lived on the integration branch — the same failure as sprint 1's "10 commits behind" | The integration-freshness preflight proposed in sprint 1 (Theme E) was **never implemented** | Implement the preflight now: `main` ↔ `gse/sprint-NN/integration` reconciliation as a Step 0 of PRODUCE **and** DELIVER, reporting HEAD distance and offering to reconcile before any commit/merge |
| **B — FIX scope: behavioural findings & unjournaled Gates** | FIX correctly recognised two findings as **behavioural** (RVW-073 "strict or equal?", RVW-074 "intended leading rule?") and routed them to the user instead of choosing silently; the user's answers were applied | FIX had to stop mid-activity to run a Gate; the two Gate decisions left **no DEC- entry**, so the decisions are invisible in the journal | No rule that classifies FIX findings (technical vs behavioural/semantic) and routes the behavioural ones to a Gate; no automatic DEC- for in-FIX Gate decisions | FIX Step 0 classifies findings by kind; behavioural/semantic ones are presented as a Gate **early**, and every in-FIX Gate writes a DEC- (auto-journal) |
| **C — Artefact drift / claim-vs-evidence (recurring, weaker)** | The sprint-1 mechanical checks **held**: no declared-but-missing test, the coverage floor measured; REVIEW + devil's advocate caught the drift again | The residue moved: REQ-006's **reverse traces** empty and the **carried design overview** lagging (a *partial* amendment) | No check that a REQ's `tested_by`/matrix row is populated, and no reconciliation gate on a carried artefact after an amendment | Extend the pre-DELIVER check set with (1) *reverse REQ-link populated* and (2) *carried-overview matches the code* after any amendment |
| **D — Test falsifiability** | FIX made the tests falsifiable and proven (TST-025 rewritten; the boundary test added) | Two tests could not fail — a tautology and an unobservable boundary — and let real defects through | No review step that asks "what mutation would this test miss?" — falsifiability is checked ad hoc | REVIEW's test-strategist pass asks a standard falsifiability question per invariant/boundary test (or adds a lightweight mutation spot-check on the changed module) |
| **E — External review intake (advisor ticket)** | Advisor ticket #1 surfaced a real dependency-ordering gap; the decline + reorder was recorded as DEC-012 with a `coherence.scope_changes` row; the sprint delivered cleanly | The card's Sprint slicing then diverged from the plan (a small documentation lag) | No standard "advisor input" intake at PLAN time | Document the advisor-ticket intake as a PLAN-time practice: capture the ticket, decide (accept/decline), and record the decision as a DEC- + a scope-change row (as was done here) |
| **F — Coach trend maturity (2/3 sprints) & ledger** | The coach contract was honoured — raw observations at every closure; no skip-only sprint. `quality_trends` now spans 2 sprints | Trend axes formally need ≥ 3 sprints, so no cross-sprint trend can be asserted yet | The "trend deferred (n/3)" status proposed in sprint 1 was not implemented; there is no provisional-direction note | Emit a standard `trend deferred (2/3 sprints)` status **plus** a one-line provisional direction (this sprint: HIGH findings 4 → 0; drift moved from build/coverage to artefacts/tests); do not synthesise a formal trend |

### Closure Gate Outcome

- **Observations collected:** 12
- **Themes identified:** 6
- **Route chosen:** local export
- **References:**
  - `methodology-feedback.md`: produced
  - `compound-tickets-draft.yaml`: not produced
- **Reason options 2/3 were not offered:** `config.yaml → github.enabled: false` — per SKILL Step 2.3, only the local-export route is available. An upstream repository *does* resolve (`gse.json → https://github.com/nicolasguelfi/gensem`), so GitHub tickets can be proposed later via `/gse:integrate` Axe 2 if the user enables GitHub.

### Coach Ledger Note (Step 2.7)

The SKILL Step 2.7 condenses the current sprint's raw `workflow_observations[]` into summarized entries. This delegation was scoped to `docs/` only (`do not touch .gse/`), so the ledger write is **left to the orchestrator**. Signal to condense: **9 raw observations from sprint 2 across 2 axes** (`workflow_health` ×8, `quality_trends` ×1) → 2 summary entries. The sprint-0 raw entries and the sprint-1 entries remain as-is.

**Coach note — skip vs trend (honest):** unlike sprint 1 (where every axis recorded a pure `skip`), sprint 2 has **real raw observations recorded at every activity closure** — the coach contract is being honoured, not skipped. But the **trend** axes still cannot run: `sprint_velocity`, `quality_trends` and `sustainability` each need **≥ 3 sprints** (design §5.17) and only **2** exist. So the honest status is **`trend deferred (2/3)`**, not a trend. What 2 sprints *do* enable is a **provisional direction** on `quality_trends`: HIGH findings fell **4 → 0**, and the defect class **moved** from build/coverage/declared-tests (sprint 1) to artefacts/traces/overview + two non-falsifiable tests (sprint 2). `sprint_velocity` is stable (4/4 points both sprints). This direction is recorded, **no trend is asserted**, and no threshold is recalibrated (the P16 counters remain at 0 — still not falsifiable).

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-002 | `mutation-testing` — proving a test can fail (tautological vs unfalsifiable tests; mutation score; the manual "predict the mutation" version) | FIX: `TST-025` was tautological (RVW-069) and the `>` boundary was unfalsifiable (RVW-073) — both fixed by making the wrong version fail | `docs/learning/LRN-002-mutation-testing.md` |

### Competency Map Updates

_Populated in `profile.yaml → competency_map.topics` by the orchestrator (this delegation does not write `.gse/`); recorded here as suggestions._

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `mutation-testing` (can the test fail?) | not covered | introduced — saw the tautology and the surviving `>=` mutant, and the two fixes | RVW-069 (tautological TST-025 rewritten); RVW-073 (boundary test kills the `>=` mutant) |
| `architecture-fitness-functions` (policy tests as enforced rules) | mentioned | practiced — the seam policy test makes "core never imports the bot" a red-test property | RVW-070: `src/game/**` core files must not import `./bot` |
| `input-shape-enforcement` (make an invariant inexpressible) | not covered | introduced — non-cheating is enforced by the `BotInput` shape, not by convention | DEC-013 / AC3: the bot is handed the *unseen set*, never the opponent's hand |
| `root-cause-discipline` (probe-before-patch) | practiced (sprint 1) | reinforced — each sprint-2 fix proven by a before/after evidence test | FIX commits `5e89453`/`4a6bb33`/`bd4b869`/`b30f897`/`aa6b501` |
| `evidence-substrate` (declared-vs-measured) | introduced (sprint 1) | reinforced — the sprint-1 checks held (no declared-missing test; coverage measured) | `TCP-002`: 62 tests, 98.69 % lines |

### Proactive LEARN Proposals

1. **Mutation testing — proving a test can fail** — you met it twice this sprint (a tautological `TST-025` and an unobservable `>` boundary). *When* to reach for a mutation-oriented assertion and how the manual version replaces a heavyweight tool. *(Preamble offered at the next activity start; note file `LRN-002` already written.)*
2. **Architecture fitness functions** — why "core never imports the bot" became a *test* instead of a comment (RVW-070), and how to choose which architectural rules deserve an automatic check. *(Low pressure.)*
3. **Behavioural vs technical findings** — when a review finding is a *decision* for you rather than a silent fix (RVW-073/074), and why the journal should record it. *(Low pressure.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none yet) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — git topology / integration freshness (RECURRING 3×) | Local export only (`github.enabled: false`) | GitHub enabled, or a **fourth** recurrence |
| Theme B — FIX behavioural findings / unjournaled Gates | Local export only | GitHub enabled, or a behavioural finding again needs an in-FIX Gate |
| Theme C — artefact drift / reverse REQ traces | Local export only | GitHub enabled, or a third recurrence of the trace-lag class |
| Theme F — coach trend maturity (2/3) | Local export only; not actionable until 3 sprints exist | **Sprint 3 close** — the first sprint at which the trend axes can formally run |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 2 tasks (TASK-004, TASK-014) |
| Complexity consumed | 4 / 4 points |
| Review findings resolved | 15 / 18 (0 HIGH, 9 MEDIUM fixed, 6 LOW fixed); 3 LOW open (non-blocking) |
| Tests at close | 62 / 62 passing · `src/game` 98.69 % lines |
| Decisions | DEC-012…015 (Gate: 012/013; Inform: 014/015) |
| Learning notes generated | 1 (LRN-002) |
| Methodology observations / themes | 12 / 6 |
| Health score at close | 8.8 / 10 (`status.yaml`) — note `plan-summary.md` says 8.3 (see Technical Debt) |
| Health score delta | +0.3 vs sprint 1 (8.5) |

### Top 3 Takeaways

1. **The code is honest; the artefacts around it are the risk.** Every reviewer agreed the bot is correct and the devil's advocate found **no HIGH** — the 9 MEDIUMs split into *artefact drift* (REQ-006's reverse traces, the carried design overview) and *two tests that could not fail*. The methodology's answer is again **mechanical checks**, not more prose — and specifically the **reverse** of sprint 1's check (populate the REQ's own links, and reconcile the *whole* carried section).
2. **Sprint-1's corrective actions were NOT all applied — the recurrence is the lesson.** Traceability-unsynced (RVW-027 → RVW-068) and partial-design-amendment (RVW-027 → RVW-072) came back unchanged, and the `main`↔integration divergence returned a **third** time. The themes were *recorded* but not *implemented*; the improvement must now be engineered (the integration-freshness preflight, the reverse-link check).
3. **The reusable engineering patterns matured**: hoist the shared primitive, express architecture rules as tests, enforce invariants through the input shape, and (new this sprint) make every test falsifiable — the last gave `LRN-002` and the sprint's clearest lesson.
