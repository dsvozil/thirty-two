---
gse:
  type: compound
  sprint: 8
  branch: gse/sprint-08/integration
  traces:
    derives_from: [PLN-008, TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060, TASK-061, TASK-062, DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042, DEC-043, DEC-044, RVW-924, RVW-926, RVW-929]
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 8 (the UX-polish sprint)

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> **Methodology feedback:** [methodology-feedback.md](methodology-feedback.md) — the observations below gathered into structured themes (local export only).

> **Step 5 (archival).** **Backlog compaction is deferred** (OQ-010 accepted-deferred) — no delivered TASK is moved to `backlog-archive.yaml`. Sprint-directory archival is **proposed but not executed** here: of the 8 completed sprints in `docs/sprints/`, only `sprint-07` and `sprint-08` are the 2 most recent, so **sprints 01–06 are candidates for `docs/archive/`** (left to the orchestrator). Dashboard regeneration is the orchestrator's Finalize step.

> _Sprint 8 (Full mode) delivered **v0.8.0** (tag `v0.8.0`, merge `7e124bb`) — **10 TASKs** (TASK-052..058, 060, 061, 062), **13/13 complexity points against a budget of 4** (an explicit over-budget override, DEC-036). **409/409 tests**, typecheck 0, build 0, coverage ~96 %. The review found **36 findings (0 HIGH · 19 MEDIUM · 16 LOW · 1 INFO)** across **6 isolated perspectives + a devil's advocate** (which also ran `project-audit.py`). The **security claim was VERIFIED** (the scoped, never-persisted online blind reveal holds — DEC-041/DEC-044), but the DA **FALSIFIED one claim** — a rule re-derived in a view (RVW-924). The code is honest; the recurring theme is the **measuring substrate** (a policy scan blind to the rule class it enforces; artefact lag)._

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **Preview + review caught gaps before and after code** — the UX preview pass (3 HIGH / 4 MED / 3 LOW, all fixed) and the review's 19 MEDIUMs (18 fixed, 1 false positive) | The fourth sprint running where a UI/UX pass caught a **user-blocking gap before PRODUCE**; the review caught the parity/drift class after. | Yes — preview-then-review on any UI sprint |
| **The design-time security pass pre-empted two HIGH composition findings at the cheapest slot** — the extended blind reveal composed badly with the online hidden-state invariant, and a rule change silently opened an LLM egress (RVW-909/910 → **DEC-041/DEC-042**) | Both were fixed in **design**, not discovered at REVIEW — exactly where a new rule × existing invariant collision is cheapest to catch. | Yes — a security pass on every rule/invariant change |
| **The security claim held** — the scoped `blindReveal` is sent only in a blind bidding window, never persisted, and no second serialisation path exists; TST-082 was reconciled to it (DEC-044) | A high-risk security change (a sanctioned hand-crossing path) shipped **verified**, not merely asserted. | Yes — scope the exception explicitly + reconcile the prior test |
| **0 HIGH findings** and **409/409 tests** (typecheck 0, build 0): the cleanest sprint of the last four | The code stayed stable and honest across a mid-sprint scope creep. | Partly — small, independent tasks |
| **Shared selectors lifted out of the views** — `finishedTricks`, `roundScored`, `isBidding`, `bidVsMax`, `beatsCurrentTrick`, `roundBonus`, `sortByValueDescending` … | Moves rule logic back where it belongs (`src/game/`), directly repairing the RVW-924/925 class found at review. | Yes — lift, don't copy, when two views need the same derivation |
| **The seat-identity invariant is single-sourced and recorded "for ever"** (DES-026) — colour + `(Pn)` tag from the same seat index | One mapping, tested (TST-105); the two can no longer diverge by construction. | Yes — one index → all seat attributes |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **Rule logic re-derived in a view (RVW-924)** — `BotHand` recomputed `hit = bid !== null && tricks === bid` (REQ-011's scoring rule) while the engine already published `RoundResult.outcome` | The "no rule in the view" policy scan (TST-034) greps only `compareCards`/`resolveTrick`/`decideCard` — **the check's scope ≠ the invariant's scope**, so it never saw the scoring-rule class | Extend the policy scan to the scoring/outcome class; pass `outcome` into the view (pool + Axe 2 Theme B) |
| **Online-parity drift (RVW-926/927)** — the online view copy-pasted the local `projection`→props assembly (`finishedTricks`/`roundScored`/`botSeats`/`tintFor`) and re-implemented `isBidding`; the first-render guard was lost online | Parity by **sharing components** was chosen (DES-027) but the **assembly** was still duplicated; a copy drifts | Lift the assembly into `src/game` selectors and consume them in both views (done at FIX; the pattern is the durable fix) |
| **The five layout/visibility MEDIUMs (RVW-938..942) were invisible to the suite** — the overlay capped at 360 px vs the 600 px mockup, the missing `.pname` phone rule, no colour swatch, the badge shown only on the human's turn, the board not inert under the overlay | **jsdom computes no layout** — the TASK-047/049 precedent; only the UX review (a human-substrate step) caught them | A real-browser / served-build check (OQ-009) and a visibility assertion per layout item (Axe 2 Theme A) |
| **Artefact lag at REVIEW (RVW-929..935)** — the Traceability Matrix + Quality Coverage Matrix were stale, `design.md` omitted TASK-060/061/062, and the projector contract still said "never the opponent's cards" | Artefacts were edited at PRODUCE but not re-synced after the three mid-sprint additions | Run the design-overview-freshness + declared-vs-implemented checks **before** REVIEW, not at DELIVER (Axe 2 Theme C) |
| **The over-budget norm recurred a 4th consecutive sprint** — 13 vs 4 (DEC-036), after 4/4/4/4 → 13 → 7 → 37 | `budget_per_sprint: 4` still describes nothing since sprint 4; the coach flagged it again | Re-anchor `budget_per_sprint` via `/gse:hug --update` (Axe 2 Theme E) |
| **The ATDD letter broke twice** — two committed acceptance-test files received **type-only** edits inside a feature commit (RVW-952/960) | A type fix was folded into the feat commit after RED | Keep the RED commit type-clean; a type-only edit is still a test edit (Axe 2 Theme D) |

### Patterns Discovered

1. **Single-sourced identity** — derive **colour, tag and name from one seat index** (DES-026); the invariant is then structural, not a review promise. Apply to any set of attributes that must not diverge.
2. **Parity by sharing the selector, not by copying the render** — lifting `finishedTricks`/`roundScored`/`isBidding` into `src/game` is what makes "online = local" hold; sharing only the *components* is not enough (the assembly drifts).
3. **An overlay as the presentation primitive** — the trick-result overlay reuses the menu/help modal shell (DEC-023/DEC-039); the board is preserved and no router exists. Apply to every transient in-match surface.
4. **One index → all attributes** — the seat tag `(Pn)` and its tint come from the same index, so the colour↔name pairing cannot be hard-coded wrongly anywhere.
5. **Scope-matched enforcement** — an invariant is only as strong as the checker's **scope**: a scan that names three symbols cannot enforce a rule expressed in a fourth (Axe 2 Theme B). Apply to every policy test.

### Best Practices Confirmed

1. **A design-time security pass on a rule change** — the 2 HIGH collisions (blind reveal × hidden state; rule × LLM egress) were caught before code (RVW-909/910, DEC-041/042).
2. **The devil's advocate as a falsifier, not a rubber stamp** — it *disproved* a plausible claim ("the view holds no rule", RVW-924) and *confirmed* the security claim; both directions are the job.
3. **A point-by-point preview review** — the user shaped the UI with 7 modifications (M1..M7) and added TASK-060 before a line of code (the second sprint running a UX pass changed scope — cheaper than post-code rework).
4. **Gate decisions carry consequence horizons + an excluded alternative** — DEC-036..044 all name the alternative set aside and why.
5. **Reconcile, don't overwrite, a prior test** — TST-082 (sprint-6 "the opponent's hand never crosses the wire") was **reconciled** to the new scoped rule rather than deleted (DEC-044) — the invariant's history stays legible.
6. **No new dependency held** — the overlay, the selectors, the splitter and the parity reuse landed with zero new packages (DEC-018).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` findings and `plan-summary.md → ## Coherence summary`, with the corrective action. **Bold marks lessons that RECURRED.**_

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **Rule logic re-derived in a view (RVW-924) — RECURRENCE of the `ui-domain-seam` class (LRN-005)** | The UI holds **no rule**; the predicate lives in `src/game/` (REQ-007 AC6) | `BotHand` recomputed the hit/miss rule; the policy scan (TST-034) named only 3 symbols and was **blind** to it | Extend the policy scan's scope to the scoring class; pass `outcome` through. Follow-up → pool + Axe 2 Theme B |
| **Online-parity drift — NEW** (RVW-925/926/927) | Online = local (REQ-016 AC6); parity is structural | The online view **copied** the assembly and re-implemented `isBidding`; a copy drifts and lost the first-render guard | Lift the assembly into shared selectors (done); treat "share the selector" as the parity mechanism, not "share the component" |
| **jsdom-blind layout shipped — RECURRENCE** (RVW-938..942; TASK-047/049 precedent) | A test asserts what its name says | Five layout/visibility defects were green and caught only by the UX review | Real-browser check (OQ-009) + visibility assertion per layout item. Follow-up → Axe 2 Theme A |
| **The reverse-trace class recurred (8th) — RECURRENCE** (RVW-932) | Every changed REQ's `tested_by` + matrix row is synced before DELIVER | The Traceability Matrix lagged the `tested_by` bullets; the DEC-020 check reads bullets, so the **matrix** drifted silently | Extend the deterministic check to the **matrix rows** too, or correct the note to bullets-only. Follow-up → pool |
| **The artefact-lag family recurred — RECURRENCE** (RVW-929..935) | The six overview sections + matrices are updated in place | `design.md` lagged TASK-060/061/062; the projector contract was stale | Run freshness checks **before** REVIEW. Follow-up → Axe 2 Theme C |
| **The over-budget norm recurred (4th consecutive)** — 13 vs 4 (DEC-036) | The sprint budget is a Hard guardrail | Overridden again on the first ask; `budget_per_sprint: 4` is 4-for-4 wrong since sprint 4 | Re-anchor `budget_per_sprint` (Axe 2 Theme E) |
| **The ATDD letter broke twice** (RVW-952/960) | A committed acceptance test is the RED step; the feat commit follows | Two test files received type-only edits inside a feat commit | Keep the RED commit type-clean; record honestly (done). Follow-up → Axe 2 Theme D |
| **`RVW-937` — no sprint-7 test-report baseline** | Cross-sprint pass/fail diffs read committed evidence | Sprint 7 committed no `test-reports/`, so the regression scan could not be computed | Commit a baseline per campaign. Follow-up → Axe 2 Theme D |
| **`RVW-936` was a FALSE POSITIVE** — the review's grep for TST-097/098/099 was incomplete | A finding is evidence-backed (P16) | The TSTs **were** present (12 occurrences); the review's own check missed them | Good — the fix pass discharged it honestly (0 findings worked around). Keep the "grep the whole test tree" discipline |
| **The design-time security pass pre-empted 2 HIGH (positive)** | A rule/invariant change gets a security pass | The blind-reveal × hidden-state and rule × LLM-egress collisions were fixed in design | Keep the pass on every rule change. Follow-up → Axe 2 Theme F |
| **OQ-010 accepted-deferred** — the backlog is NOT compacted this sprint | Keep the active backlog ~200 lines | `backlog.yaml` stays ~1 800 lines; **no move of delivered TASKs to `backlog-archive.yaml`** (user decision, DEC / OQ-010) | A future sprint either executes the compaction or retires TASK-018. **Recorded here so the deferral is deliberate, not silent** |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **The policy scan's scope is narrower than its invariant** (RVW-924; the scoring class uncaught) | The "no rule in the view" guarantee is only as strong as the symbol list it greps | Extend TST-034 to the scoring/outcome class (Axe 2 Theme B) |
| **No real-browser / served-build check** (RVW-938..942; OQ-009) | Every jsdom-blind layout defect ships unless a human looks | A served-build smoke + a real-browser check (Axe 2 Theme A) |
| **The online assembly is still hand-rolled per view** (RVW-926) | The two views can drift again | Lift the remaining assembly into `src/game` selectors (started at FIX) |
| **No sprint-7 test-report baseline** (RVW-937) | Cross-sprint regression diffs are uncomputable | Commit a `test-reports/` baseline per campaign |
| **The Traceability Matrix is unchecked** (RVW-932) | The 8th reverse-trace variant drifts silently | Extend the deterministic check to matrix rows |
| **The backlog is not compacted** (OQ-010 accepted-deferred) | `backlog.yaml` ~1 800 lines | Execute the compaction or retire TASK-018 |
| **Read-path rate-limit gap** (RVW-955, pre-existing sprint-6) | A bounded DoS surface (SSE/poll GETs unthrottled) | Accepted; TASK-040 lineage — pool |
| **The visual style is undecided** (RVW-949) | The delivered page is plain white vs the green-felt mockup | A user decision; cosmetic restyle → pool |

> **Pool-bound follow-ups (for the orchestrator — NOT created here):** (1) extend the TST-034 policy scan to the scoring class; (2) a served-build smoke / real-browser check (OQ-009); (3) lift the online assembly into shared selectors; (4) commit a test-report baseline per campaign; (5) extend the DEC-020 check to matrix rows; (6) the backlog compaction (OQ-010) or retire TASK-018; (7) the visual-style decision (RVW-949).

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-010 | `scope-matched-checks` — an invariant is only as strong as the **scope** of the check that enforces it; a policy scan that names 3 symbols cannot catch a rule expressed in a 4th (the "view holds no rule" claim was FALSIFIED because the scan was blind to the scoring class) | RVW-924 (the DA falsification) + the online-parity drift (RVW-926); builds on LRN-005/LRN-006/LRN-008 |

_LRN-005 (`ui-domain-seam`), LRN-006 (`measurement-substrate`), LRN-008 (`review-substrate`) and LRN-009 (`verify-the-integration`) remain live conventions; sprint 8 **reinforces** them (the seam recurred as a *view*; the measurement substrate recurred as a *check-scope* gap; the review-substrate honesty held — the DA falsified a claim and discharged a false positive)._

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint. Full structured entries in [methodology-feedback.md](methodology-feedback.md)._

### Observations Gathered

| Observation | Source | Theme | Severity |
|-------------|--------|-------|----------|
| Rule re-derived in a view — `BotHand` recomputed the hit/miss rule | RVW-924; REQ-007 AC6 | invariant-enforcement scope | MEDIUM |
| Online view re-implemented `isBidding` + copy-pasted the assembly | RVW-925/926/927; REQ-016 AC6 | invariant-enforcement scope / parity drift | MEDIUM |
| The policy scan (TST-034) greps only 3 symbols — blind to the scoring class | review.md DA note; LRN-006/008 | invariant-enforcement scope (**checker-scope gap**) | HIGH |
| 5 layout/visibility defects were jsdom-blind, caught only by the UX review | RVW-938..942; OQ-009 | jsdom-blind layout (**4th sprint**) | MEDIUM |
| Preview review changed scope — TASK-060 +1 pt, DES-026 invariant | coach obs; plan-summary | preview-shapes-scope (positive) | LOW |
| Design-time security pass pre-empted 2 HIGH (rule × invariant/egress) | RVW-909/910; DEC-041/042 | security-by-design (positive) | LOW |
| Artefact lag: matrices + design overview + projector contract | RVW-929..935 | artefact lag (**recurrence**) | MEDIUM |
| ATDD letter: two type-only test edits after RED | RVW-952/960 | test-evidence integrity | LOW |
| No sprint-7 test-report baseline for the regression scan | RVW-937 | test-evidence integrity | MEDIUM |
| Over-budget 4th consecutive sprint — 13 vs 4; `budget_per_sprint` un-reanchored | DEC-036; coach | budget guardrail (**4th**) | HIGH |
| TST-082 reconciled to the scoped blind reveal (not deleted) | DEC-044; RVW-951 | security-test reconciliation (positive) | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — jsdom-blind layout (RECURRENCE)** | The UX review is a real substrate and caught all 5 | 5 layout/visibility defects shipped green; only a human caught them | No real-browser / served-build check (OQ-009 carried since sprint 7) | Promote the real-browser check to a first-class deliverable; require a visibility assertion per layout item |
| **B — enforcement scope ≠ invariant scope (RECURRENCE of the measurement family)** | The FIX lifted the logic back to `src/game/`; the DA falsified the claim | The policy scan named 3 symbols; the scoring rule hid in a 4th; parity was duplicated | The invariant is enforced by a partial scan; parity-by-sharing omitted the assembly | Extend the policy scan to the rule class; make "share the selector, not the render" the parity rule |
| **C — artefact lag (RECURRENCE)** | The review caught it; fixed at FIX on `main` | Matrices + design overview + projector contract lagged the 3 mid-sprint additions | Freshness checks run at DELIVER, not before REVIEW | Run design-overview + declared-vs-implemented checks before REVIEW |
| **D — test-evidence integrity (RECURRENCE)** | The suite grew 302→409; the DA re-ran it (owned `RVW-961`) | Two ATDD type-only edits; no sprint-7 baseline | A committed per-campaign baseline; a type-clean RED step | Commit a baseline; keep RED type-clean; the DA re-runs the suite |
| **E — budget guardrail (4th consecutive)** | The over-scope is recorded honestly (DEC-036) | 13/4 accepted on the first ask; `budget_per_sprint: 4` meaningless since sprint 4 | No re-anchoring, no escalating brake | Re-anchor `budget_per_sprint` via `/gse:hug --update` |
| **F — security by design + honest review (POSITIVE)** | The design-time security pass caught 2 HIGH; the DA falsified one claim and a false positive was discharged | — (mechanisms worked) | — | Keep the pass; keep the DA falsification capability |

### Closure Gate Outcome

- **Observations collected:** 11
- **Themes identified:** 6
- **Route chosen:** **local export only**
- **References:**
  - `methodology-feedback.md`: **produced**
  - `compound-tickets-draft.yaml`: **not produced**
- **Reason tickets were not offered:** `config.yaml → github.enabled: false` **and** `github.upstream_repo` is unset (the `gse.json → repository` fallback resolves, but GitHub is disabled) — per SKILL Step 2.3, only the local-export route is available. **Nothing was submitted; no GitHub tickets were proposed.**

**Workflow ledger:** 9 raw observations from 5 axes condensed into 5 summary entries for cross-sprint trend analysis.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-010 | `scope-matched-checks` — an invariant is only as strong as the scope of the check that enforces it | RVW-924 (DA falsification) + RVW-926 (parity drift) | `docs/learning/LRN-010-scope-matched-checks.md` |

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `invariant-enforcement-scope` (the check's scope must match the invariant's) | — (new) | **introduced** — a policy scan that names 3 symbols let the scoring-rule class through; the DA falsified the "no rule in the view" claim | RVW-924; LRN-010 |
| `ui-domain-seam` (no rule in the view) | reinforced (sprint 3) | **reinforced** — the seam recurred as a *view* re-deriving a rule; the FIX moved it back to `src/game/` | RVW-924/925 |
| `truth-in-measurement` (name ↔ measurement) | extended (sprints 6/7) | **reinforced** — a green suite cannot see layout (jsdom), nor a class the scan never names | RVW-938..942; RVW-924 |

### Proactive LEARN Proposals

1. **A check is only as strong as its scope** — the "no rule in the view" invariant was enforced by a scan that named three functions; the scoring rule that hid in a fourth function slipped through, and it took a devil's advocate to prove it. *Why* an invariant's enforcer must name the **class** it forbids, not a symbol list. *(Preamble offered at the next activity start; note LRN-010.)*
2. **Share the selector, not the render** — the online view copied the local projection→props assembly; sharing *components* is not parity — sharing the *derivation* is. *(Low pressure; RVW-926.)*
3. **What jsdom cannot see, a human must** — five layout/visibility defects were green because jsdom computes no layout; the real gate was the UX review. *(Low pressure; RVW-938..942; OQ-009.)*

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none — local export only; nothing submitted) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — jsdom-blind layout (no real-browser check) | Local export only (`github.enabled: false`) | GitHub enabled; OQ-009 resolved |
| Theme B — the policy-scan scope gap | Local export only; the fix is in the pool | GitHub enabled, or the class recurs |
| Theme C — artefact lag | Local export only | GitHub enabled, or it recurs |
| Theme D — test-evidence integrity | Local export only | GitHub enabled, or it recurs |
| Theme E — budget guardrail (4th consecutive) | Local export only; a user-comfort choice (`/gse:hug --update`) | GitHub enabled, or a 5th over-budget sprint |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | **10 TASKs** (TASK-052..058, 060, 061, 062) |
| Complexity consumed | 13 / 13 points (**budget 4 — an over-budget override, DEC-036**) |
| Review findings resolved | **0 HIGH · 19 MEDIUM · 16 LOW · 1 INFO (36)**; 18 MEDIUM fixed, 1 false positive discharged; LOWs fixed or accepted |
| Tests at close | **409 / 409 passing** (62 files); typecheck 0; build 0; coverage ~96 % |
| Decisions | DEC-036..044 (9) — the over-budget override, the LLM/CORS and DB/TTL resolutions, the overlay, the online-view parity, the scoped blind reveal, the LLM prompt mask, the reverse-trace acceptance, the TST-082 reconciliation |
| Learning notes generated | 1 (LRN-010) |
| Methodology observations / themes | 11 / 6 |
| Workflow-ledger condensation | 9 raw → 5 summary entries (5 axes) |
| Health score at close | 8.7 / 10 (see `status.yaml → health`) |

### Top 3 Takeaways

1. **The security change held; the claim about the view did not.** The scoped, never-persisted online blind reveal (DEC-041/DEC-044) was **verified** — the sanctioned hand-crossing path is windowed and audited. But the devil's advocate **falsified** "the view holds no rule": `BotHand` re-derived REQ-011's hit/miss scoring (RVW-924), and the policy scan meant to prevent exactly that named only three symbols — **the check's scope was narrower than its invariant.**
2. **Parity is sharing the derivation, not the render.** The online view reused the local *components* (DES-027) but **copied the assembly** and re-implemented `isBidding` — so it drifted (RVW-925/926/927). Lifting `finishedTricks`/`roundScored`/`isBidding` into `src/game` is the durable fix; "share the component" is necessary but not sufficient.
3. **The measuring substrate remains the recurring weakness — this time its *scope*.** The 8th reverse-trace variant (the matrix, unchecked), the ATDD letter twice, the missing sprint-7 baseline, and the 4th consecutive over-budget sprint all recur; and the headline defect is one more variant of the family: *does the check enforce the whole invariant, or only the symbols it happens to name?* The code stayed honest (409/409, 0 HIGH); the substrate is where the work remains.

## Submitted Issues

None — `config.yaml → github.enabled: false` and `github.upstream_repo` unset; methodology feedback routed to the local export (`methodology-feedback.md`) only, per INTEGRATE Axe 2's precondition.
