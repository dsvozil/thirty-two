---
gse:
  type: compound
  sprint: 9
  branch: gse/sprint-09/integration
  traces:
    derives_from: [PLN-009, TASK-065, TASK-066, TASK-067, TASK-068, TASK-069, TASK-071, TASK-072, TASK-073, TASK-074, TASK-075, TASK-076, TASK-077, DEC-045, DEC-046, DEC-047, DEC-048, DEC-049, DEC-050, RVW-1000, RVW-1034, RVW-1035, RVW-1036]
  status: done
  created: "2026-12-12"
  updated: "2026-12-12"
---

# Capitalization — Sprint 9

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode).

> **Methodology feedback:** [methodology-feedback.md](methodology-feedback.md) — the observations below gathered into structured themes (local export only).

> **Step 5 (archival, executed this sprint).** Backlog compaction **ran**: the **72 delivered TASKs** (sprint 0→9) were moved to `.gse/backlog-archive.yaml`, leaving the **3 open pool items** (TASK-059/063/064) in `.gse/backlog.yaml` (2 213 → 3 items). Sprint-directory archival **ran**: `docs/sprints/sprint-01` … `sprint-07` were moved to `docs/archive/`, keeping `sprint-08`, `sprint-09` and the seeded `sprint-10` in `docs/sprints/`. Dashboard regenerated.

> **Methodology feedback routing (unattended).** Per SKILL Step 2.3, because `config.yaml → github.enabled: false` **and** `github.upstream_repo` is unset, only the **local export** route is available — **no GitHub ticket was proposed or submitted**. This run was unattended: the local export was written and the ticket route deliberately skipped; ticket submission can be done later via `/gse:integrate` Axe 2.

> _Sprint 9 (Full mode) delivered **v0.9.0** (tag `v0.9.0`, merge `f1bb7e8` + finalize `e04b67e`) — **12 TASKs** (TASK-065..069, 071..077), **20/20 complexity points against a budget of 4** (the 4-pt config budget far exceeded by explicit, repeated **ad-hoc user requests** — an ad-hoc work queue, DEC-047/049). **541/541 tests** (78 files); typecheck 0; build 0; check-docs 0; coverage ~96 %. The review found **8 HIGH · 21 MEDIUM · 13 LOW** (plus 1 INFO/falsified) across **6 isolated perspectives + a devil's advocate**. The headline: the devil's advocate **FALSIFIED the sprint's own "online parity" claim** — the online view suppressed the trick-result overlay at a round boundary — and found **two real bugs** (a **fail-open likes store write** and a **round-boundary sumup** reporting the wrong round). All HIGH+MEDIUM were resolved at FIX; the two DA bugs were **regression-tested RED-first**. The code is honest; the recurring theme is again the **measuring substrate** — this time a **structural** parity test that passed while parity was **behaviourally broken**._

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| **The devil's advocate was the ONLY perspective to catch the two real bugs** — the round-boundary overlay suppression (RVW-1034, a dup of the standard reviewers' RVW-1000) and the **fail-open likes store write** (RVW-1035) + the **round-boundary sumup** (RVW-1036) | Six standard perspectives passed the parity claim **because TST-130 was structural**; the DA falsified it behaviourally. A loud, honest review is the substrate's last line. | Yes — always run the DA pass; read a green suite as *consistency*, not *verification* |
| **Parity made STRUCTURAL at FIX** — a shared `BoardChrome.tsx` (header / progress / help / new-match) and a shared `phrases.ts` consumed by both the local and the online view | The online view no longer copy-pastes chrome or wording, so the parity class cannot silently re-drift (it recurs `boardChrome`-shaped, not copy-shaped). | Yes — "share the component/derivation, not the render" (the sprint-8 lesson, now executed) |
| **Rule logic moved back into the engine** — new selectors `trickStatus()`, `orderedSeats()`, `roundComplete()`, `displayedRound()` | Repairs the RVW-1011/1012 "rule re-derived in a view" class at the root; the overlay and the leaderboard now consume engine selectors. | Yes — lift the derivation into `src/game/` (REQ-007 AC6) |
| **Security hardening completed AND regression-tested** — the likes store is now **fail-closed** (memory commits only after a successful atomic persist → a bounded JSON **503**), `TRUST_PROXY` is an explicit env (default safe), `/data` is provisioned/chowned in the Dockerfile, and a pre-validation request bucket bounds the 400 flood | A public unauthenticated write endpoint shipped bounded; the two DA bugs became permanent regression tests. | Yes — fail-closed writes + explicit trust + a pre-validation bucket for any public write |
| **The DEC-049 trigger was honoured** — the full suite ran on the integration branch before DELIVER (510/510 at REVIEW → 541/541 at FIX) | The two suite-unverified tasks (076/077) entered REVIEW *labelled* `partially-verified`, and the suite was run at REVIEW/FIX — the honesty gap closed at the named trigger. | Yes — an honest `partially-verified` evidence label + the named trigger honoured |
| **Traceability closed** — the `tested_by` bullets **and** the Traceability Matrix rows synced (TST-126..131); TST-130 made behavioural; 076/077 tests backfilled | The 8th recurrence was repaired for both halves (bullets + matrix), and the two untested tasks gained acceptance tests. | Yes — sync both halves; make a parity test behavioural |
| **Quality held** — 541/541 tests (78 files), typecheck 0, build 0, check-docs 0, coverage ~96 % | The code stayed honest across a 5×-over-budget, ad-hoc sprint. | Partly — small independent tasks |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| **The sprint ran as an ad-hoc work queue: 12 tasks / 20 pts vs a 4-pt budget (5th consecutive over-budget)** — sprint 4/5/6/7/8/9 = 4/4/4/4 → 13 → 7 → 37 → 13 → 20 | The user kept adding tasks mid-sprint ("do 71,72,73,75", "76,77", …); the 4-pt constant has not described reality since sprint 4 | Re-anchor `budget_per_sprint` via `/gse:hug --update`, or declare over-budget the intended style (Axe 2 Theme A) |
| **A structural test passed while parity was broken (TST-130)** — the online-parity test asserted **role/name presence**, so RVW-1034/1037/1038 were invisible to it; only the DA's behavioural read caught them | "Parity is asserted per component (the same roles)" was read as *enough*; a presence assertion is not a behaviour assertion | Make every parity/regression test assert a **behaviour** (a value/state change), not a presence; add a review `custom_check` (Axe 2 Theme B) |
| **DEC-047/049 let four UI tasks + two tasks enter integration largely unverified** — TASK-071/072/073/075 shipped with tests deferred, TASK-076/077 committed **without running the suite** | Explicit user directives; the surfaces were "covered by existing tests" — but the *changed behaviour* was not | The named trigger (run the full suite before DELIVER) must stay honoured; keep the `partially-verified` label honest — both done here (Axe 2 Theme D) |
| **The likes DESIGN security pass missed the fail-closed write + `/data` provisioning** (2 REVIEW findings, RVW-1035/1020) | The design pass covered validation, rate-limit and trust-proxy but not the **write-failure path** or the container filesystem contract | Extend the security-design pass to enumerate *failure* paths and *deployment filesystem* assumptions (Axe 2 Theme G) |
| **The reverse-trace class recurred (8th)** — TASK-074's new TSTs (126..131) were linked to no REQ | The sync ran at FIX, not at PRODUCE; and the deterministic check reads `tested_by` bullets, not the Matrix rows | Extend the deterministic check to the **matrix rows**; sync at PRODUCE (Axe 2 Theme C) |
| **Rule-in-view recurred** — the overlay re-derived `tricks === bid` (RVW-1011) and the leaderboard re-implemented the engine tie-break (RVW-1012), two sprints after the scope-matched check (TST-034 extension) | The check names symbols; the new rules hid in **new** symbols (`trickStatus`, `sortByScore`) | Re-express the check as a **class** rule, not a symbol list (Axe 2 Theme E) |
| **`origin` was stale for the whole sprint** — DELIVER had to push **92 local commits** to `origin` before DEPLOY | Push-every-branch-at-sprint-end (DEC-016) backfilled a sprint that only lived locally | Push at least once mid-sprint / at each creator-activity close (Axe 2 Theme H) |
| **OQ-009 was marked "resolved (partial)" — a non-enum status** (RVW-1017) | Free-text resolution state in a schema-bound field (P15 state integrity) | Keep the OQ `pending` with a note, or raise a TASK — corrected at FIX (Axe 2 Theme J) |

### Patterns Discovered

1. **Behavioural parity, not structural parity** — asserting that the online view *mounts the same roles/names* is a **presence** check; parity means the same *behaviour* (the same overlay at the same moment, the same live-region text, the same focus/inert discipline). TST-130 (presence) passed while RVW-1034 (behaviour) was broken. Apply to every parity/regression test.
2. **Fail-closed writes** — commit the in-memory value **only after** a successful atomic persist, and bound the failure to the API's error shape (a JSON **503**, never an HTML 500). `addLike()` did the reverse (`push` then unwrapped `persist()`), so a write failure left memory ahead of disk (RVW-1035).
3. **Resolve the DISPLAYED entity at a boundary, not the cursor** — at `roundOver`/`matchOver` the session cursor `round` has already advanced, so `history.find(r => r.number === session.round)` found nothing; `displayedRound()` resolves the **last history entry** (the round being shown) instead (RVW-1036). Apply when a cursor and a view diverge at a transition.
4. **One comparator, one home** — the leaderboard's ordering (`orderedSeats()`) and the hit/over/under status (`trickStatus()`) belong in `src/game/`; a view that re-derives either drifts (RVW-1011/1012).
5. **Shared chrome + shared phrases = structural parity** — `BoardChrome.tsx` + `phrases.ts` make the online and local views share the *bytes*, not just the *shape*; the durable anti-drift mechanism (RVW-1007/1013).
6. **A public write endpoint's failure paths are part of its design** — fail-closed store, a bounded JSON error, an explicit trust proxy, and a provisioned container volume are all "design", not "deploy".

### Best Practices Confirmed

1. **The devil's advocate as a falsifier** — it *falsified* the parity claim (RVW-1034) and the standard reviewers' own RVW-1001 leaderboard suspicion (RVW-1043: the two are equal — a false positive discharged), and *found* two real bugs the six standard perspectives missed.
2. **Regression-test a falsified bug RED-first** — both DA bugs (round-boundary sumup; fail-open store) were fixed with a failing regression test first.
3. **An attended FIX with a Gate per group** — the user chose the fix scope group by group (parity · both DA bugs · trace sync · amend three REQs · backfill 076/077 · rule-in-view → engine · all three security · MEDIUMs + LOWs); eight focused groups instead of one blanket approval.
4. **Rule logic in the engine, not the view** — `trickStatus`/`orderedSeats`/`roundComplete`/`displayedRound` (REQ-007 AC6), which is what closes the class.
5. **Honest evidence labels** — the DEC-049 tasks carried `test_evidence.status: partially-verified` with "NO test suite run" until REVIEW ran it; no green was claimed where none was run (P15).
6. **No new dependency held** — the shared chrome/phrases, the engine selectors, the likes store and the rate-limit helper all landed with zero new packages (DEC-018).

### Lessons Learned (Review + Process-Deviation Scan)

_Deviations from `review.md` findings and `plan-summary.md → ## Scope Changes / ## Coherence`, with the corrective action. **Bold marks lessons that RECURRED.**_

| Deviation | Methodology expected | What happened | Corrective action |
|-----------|----------------------|---------------|-------------------|
| **Over-budget (5th consecutive)** — 20 vs 4 (DEC-047/049) | The sprint budget is a Hard guardrail | The user added 11 ad-hoc tasks during the sprint; 20/4 accepted | Re-anchor `budget_per_sprint`, or declare over-budget the intended style (Axe 2 Theme A) |
| **A structural parity test passed while parity was broken** (RVW-1034) | A test asserts what its name says (P16, truth-in-measurement) | TST-130 asserted roles/names; the online overlay was suppressed at a round boundary | Make parity tests **behavioural**; add a review `custom_check`. Follow-up → Axe 2 Theme B |
| **The reverse-trace class recurred (8th)** (RVW-1004) | Every changed/added REQ's `tested_by` + Matrix row is synced before DELIVER | TST-126..131 linked to no REQ; the bullets were synced at FIX but the Matrix rows lagged | Extend the deterministic check to the **Matrix rows**; sync at PRODUCE. Follow-up → Axe 2 Theme C |
| **Test-evidence integrity** (DEC-047/049; RVW-1005) | A committed task is verified; "suite green" = verified | Four UI tasks deferred their tests; two committed **without running the suite**; the one consolidation test was structural | Honour the named trigger (run the suite before DELIVER); keep `partially-verified` honest. Follow-up → Axe 2 Theme D |
| **Rule-in-view recurred** (RVW-1011/1012) | The UI holds **no rule** (REQ-007 AC6) | The overlay re-derived `tricks===bid`; the leaderboard re-implemented the tie-break — in **new** symbols the check never named | Re-express the policy check as a **class** rule. Follow-up → Axe 2 Theme E |
| **Parity drift recurred (2nd sprint)** (RVW-1000/1007..1010/1013) | Online = local (REQ-016 AC6) | The local view changed; the online view did not follow (the copy drifted) | Make parity **structural** (shared chrome + phrases) — done at FIX. Follow-up → Axe 2 Theme F |
| **Security-by-design scope gap** (RVW-1020/1035) | The security design pass covers the endpoint's failure paths + the deployment filesystem | The likes design pass missed the fail-open write and the unprovisioned `/data` — both HIGH/MED at REVIEW | Enumerate failure paths + deployment assumptions in the pass. Follow-up → Axe 2 Theme G |
| **Stale `origin`** — 92 commits pushed at DELIVER | Push every branch at sprint end (DEC-016) | The sprint lived locally until DELIVER; the pre-DEPLOY push was a 92-commit backfill | Push at least once mid-sprint. Follow-up → Axe 2 Theme H |
| **OQ-009 non-enum status** (RVW-1017) | State fields accept only documented values (P15) | `status: "resolved (partial)"` on a `pending`-or-`resolved` field | Keep OQ-009 `pending` with a note — corrected at FIX. Follow-up → Axe 2 Theme J |
| **The DA was the only catch (positive)** | The DA exists to falsify the agent's own claim | It falsified the parity claim and found 2 real bugs | Keep the DA pass. Follow-up → Axe 2 Theme I |
| **Attended FIX after unattended chaining (positive/neutral)** | `decision_involvement: collaborative` → Gate on high-risk steps | The user directed "do fix phase attended" and Gated each group | Expected; the mid-sprint switch was not anticipated — note it |

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| **Accepted/deferred sprint-9 LOWs** (RVW-1024 `readLikes()` unused production seam; RVW-1026 LikesDialog double round-trip + untyped error cast; RVW-1032 deprecated `clip: rect(0 0 0 0)`; RVW-1033 TST-123 redundant static case) | A handful of small, accepted quality debts with no owning task | **TASK-078** (pool, `artefact_type: refactor`, 1 pt) |
| **Parity tests may still be structural, not behavioural** (RVW-1034; TST-130 was made behavioural at FIX, but the class is broader) | A presence assertion can pass while the same behaviour is broken — the sprint's headline defect | **TASK-079** (pool, `artefact_type: refactor`, 2 pts): audit the online-parity/UI tests so each asserts a behaviour |
| **The online GET read-route rate-limit gap** (RVW-955, pre-existing) | A bounded DoS surface (SSE/poll GETs unthrottled) | Carried — **TASK-063** (pool) |
| **No real two-client browser check** (OQ-009 browser half) | A live two-human parity/flow defect remains human-caught | **TASK-064** adjacency / a future Playwright promotion (OQ-009 pending) |
| **The visual-style decision** (felt surface, RVW-949) | The delivered page is plain white vs the green-felt mockup | Carried — **TASK-064** (pool) |

> **Pool-bound follow-ups:** the two refactor TASKs **TASK-078** (sprint-9 LOW residue) and **TASK-079** (behavioural parity audit) were **added to the pool** this sprint. TASK-059 (demo design), TASK-063 (read-route rate limit) and TASK-064 (felt restyle) remain open in the pool.

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| LRN-011 | `structural-vs-behavioural-evidence` — a test that asserts **presence** (roles/names) is not a test that asserts **behaviour**; a green "parity" test passed while parity was broken (RVW-1034), and only the devil's advocate's behavioural read caught it | RVW-1034 (the DA falsification) + RVW-1035/1036; builds on LRN-004 (truth-in-measurement) and LRN-010 (scope-matched checks) |

_LRN-004 (`truth-in-measurement`), LRN-005 (`ui-domain-seam`), LRN-006 (`measurement-substrate`), LRN-008 (`review-substrate`), LRN-009 (`verify-the-integration`) and LRN-010 (`scope-matched-checks`) remain live conventions; sprint 9 **reinforces** them (the measurement substrate recurred as a *structural* assertion; the ui-domain-seam recurred as a view re-deriving a rule; the review substrate held — the DA falsified a claim and caught the bugs)._

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint. Full structured entries in [methodology-feedback.md](methodology-feedback.md)._

### Observations Gathered

| Observation | Source | Theme | Severity |
|-------------|--------|-------|----------|
| Over-budget (5th consecutive) — 20 pts vs a 4-pt budget; an ad-hoc work queue | plan-summary §Scope Changes / §Outcome; DEC-047/049 | budget calibration (**5th**) | HIGH |
| A **structural** parity test (TST-130) passed while parity was **behaviourally** broken; only the DA caught it | RVW-1034; review.md AI-Integrity | structural-vs-behavioural evidence | HIGH |
| The reverse-trace class recurred (**8th**) — TST-126..131 linked to no REQ; the Matrix half unchecked | RVW-1004; review.md | measurement substrate (recurrence) | MEDIUM |
| Test-evidence integrity — DEC-047 (tests deferred) + DEC-049 (committed without running the suite) | RVW-1005/1006; DEC-047/049 | test-evidence integrity (recurrence) | MEDIUM |
| Rule-in-view recurred in **new** symbols (overlay `tricks===bid`; leaderboard tie-break) | RVW-1011/1012; REQ-007 AC6 | enforcement scope ≠ invariant scope | MEDIUM |
| Parity wiring drift recurred (2nd sprint) — the online view didn't follow a local change | RVW-1000/1007..1013; REQ-016 AC6 | parity drift | MEDIUM |
| The likes DESIGN security pass missed the fail-closed write + `/data` provisioning | RVW-1020/1035; design.md Security Notes | security-by-design scope | MEDIUM |
| `origin` stale — 92 commits pushed at DELIVER | conversation; git log | git push cadence | LOW |
| OQ-009 marked "resolved (partial)" — a non-enum status | RVW-1017; reqs.md | state schema integrity | LOW |
| The user directed an **attended** FIX (Gate per group) after otherwise-unattended chaining | conversation; review.md §Fix resolution | decision involvement | LOW |
| The DA was the only perspective to catch the two real bugs (positive) | RVW-1034/1035/1036 | review substrate (positive) | LOW |
| Rules moved back to the engine + parity made structural at FIX (positive) | RVW-1011/1012 fixed; shared `BoardChrome`/`phrases.ts` | enforcement/parity repair (positive) | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **A — budget calibration (5th consecutive)** | The over-scope is recorded honestly (DEC-047/049); scope changes are logged | 20/4 accepted; `budget_per_sprint: 4` is 5-for-5 wrong since sprint 4; an ad-hoc work queue has no braked path | No re-anchoring; the budget gate is a one-question default | Re-anchor `budget_per_sprint` via `/gse:hug --update`; when scope > 2× budget, require a mandated partial-delivery plan |
| **B — structural vs behavioural evidence (NEW; the headline)** | The DA falsified the claim; TST-130 was made behavioural at FIX | A presence assertion (roles/names) is treated as verification; "suite green" read as "parity verified" | No guidance that a parity/regression test must assert a *behaviour* | Add a review `custom_check`: "every parity/regression claim asserts a behaviour, not a presence" |
| **C — measurement substrate (8th recurrence)** | The FIX synced both halves (bullets + matrix); TST-130 made behavioural | The sync runs at FIX, not PRODUCE; the deterministic check reads bullets, not the Matrix | The Matrix rows are the unchecked half | Extend the DEC-020 / `project-audit.py` check to the Matrix rows |
| **D — test-evidence integrity (recurrence)** | `partially-verified` labels were honest; the named trigger (run the suite before DELIVER) was honoured | DEC-047 deferred tests; DEC-049 committed without running the suite; the single consolidation test was structural | No distinction between "compiles" and "verified" surfaced to the user in real time | Surface the evidence gap at the Gate (an explicit "this task is unverified" note) when tests are omitted |
| **E — enforcement scope ≠ invariant scope (recurrence)** | The FIX moved the rules to the engine; the DA's RVW-1043 discharged a false positive | The policy scan names symbols; the new rules hid in `trickStatus`/`sortByScore` | The check is symbol-based, not class-based | Re-express the "no rule in the view" check as a class rule (any scoring/ordering/comparison derivation outside `src/game/`) |
| **F — parity drift (2nd recurrence)** | Parity is now **structural** (shared `BoardChrome`/`phrases.ts`) | The local view changed, the online copy did not follow | Parity was "reuse the components", not "share the derivation/bytes" | Adopt "share the component AND the phrase/derivation" as the parity rule (sprint-8 Theme B, now executed) |
| **G — security-by-design scope gap** | The pass caught the trust-proxy HIGH; FIX made all three security items regression-tested | The pass missed the fail-open write and the unprovisioned `/data` | Failure paths + deployment filesystem assumptions are outside the pass's scope | Extend the design security pass to enumerate failure paths + deployment assumptions |
| **H — git push cadence** | Push-every-branch-at-sprint-end (DEC-016) preserved everything | `origin` was stale; a 92-commit backfill before DEPLOY | Push cadence is sprint-end only | Push at least once mid-sprint / at creator-activity close |
| **I — review substrate (POSITIVE)** | The DA falsified a claim, found 2 bugs, and discharged a false positive; the attended FIX Gated per group | — (mechanisms worked) | — | Keep the DA pass and the attended-FIX option |
| **J — state schema integrity** | The non-enum status was corrected at FIX | `status: "resolved (partial)"` violated the pending/resolved enum | No schema validation on Open Question resolution fields | Keep OQs `pending` with a note; validate resolution fields |

### Calibration Falsifiability Review

_Confronted with the `## Outcome Metrics` of the last ≤ 3 `plan-summary.md` archives. **Sprint 7's plan-summary carries no metrics section** (pre-metrics format), so the review rests on **sprints 8 and 9** (the rule needs ≥ 2 archives — met, just)._

| Calibration constant | Method's expectation | Observed (sprint 8 / sprint 9) | Verdict |
|----------------------|----------------------|--------------------------------|---------|
| **Sprint complexity budget** (`budget_per_sprint: 4`) | A sprint lands within its budget; the `complexity_budget` health dim compares to it | Delivered/planned: sprint 8 **13/4**; sprint 9 **20/4** (and sprints 5/6/7 = 13/7/37 vs 4) | **CONTRADICTION** — the 4-pt constant has not described reality since sprint 4 (5 consecutive sprints). The health dimension is scored against a fiction. |
| **P16 pushback thresholds** (intermediate = 5) | An acceptance streak approaching 5 triggers a pushback prompt | `consecutive_acceptances_at_close` = **0** (sprint 8 and 9); `pushback_dismissed_at_close` = **0** | **Inert, but not a defect** — the user's `decision_involvement: collaborative` means they Gate/modify almost every artefact, so the counter never accumulates. The `engagement_pattern` axis is the meaningful signal, not the threshold. |
| **Root-cause escalation thresholds** (intermediate = 3) | ≥ 3 unresolved patch attempts escalate to the DA in focused-review mode | `fix_attempts_on_current_symptom` = **0** (sprint 8 and 9) | **No contradiction** — no stuck-symptom loop occurred. |
| **Velocity ≥ 60 % of budget** (a health heuristic) | Velocity should not sit below 60 % of budget for 3 sprints | Velocity is **above** budget every sprint (13/4, 20/4) | **Opposite of the failure mode** — the risk is chronic *over*-commit, not under-velocity (folded into Theme A). |
| **Rework proportional to findings** (an implicit assumption) | High findings density ⇒ more review/fix rounds and DA escalations | `findings_per_point` 2.8 (sprint 8) / 2.1 (sprint 9); `review_rounds` = 1, `fix_rounds` = 1, `da_escalations` = 1 in both | **No contradiction** — one review + one fix round absorbed all findings; the DA ran once and was decisive. |

**Net:** the only hard contradiction is the **complexity-budget constant (Theme A)**. The pushback threshold is inert *by profile* (collaborative), which the methodology should note rather than treat as satisfied.

### Closure Gate Outcome

- **Observations collected:** 12
- **Themes identified:** 10
- **Route chosen:** **local export only**
- **References:**
  - `methodology-feedback.md`: **produced**
  - `compound-tickets-draft.yaml`: **not produced**
- **Reason tickets were not offered:** `config.yaml → github.enabled: false` **and** `github.upstream_repo` is unset (the `gse.json → repository` fallback resolves, but GitHub is disabled) — per SKILL Step 2.3, only the local-export route is available. **Nothing was submitted; no GitHub ticket was proposed** (this run was unattended — the ticket route can be run later via `/gse:integrate` Axe 2).

**Workflow ledger:** the sprint-9 raw workflow observations were **not written by the coach this sprint** (no coach `workflow_observations[]` entries carry `sprint: 9`); the raw entries already in `status.yaml` cover sprints 0–8. No new raw entries were condensed. (See the Step 2.7 note below.)

> **Step 2.7 note.** `.gse/status.yaml → workflow_observations[]` contains no entries with `sprint: 9` (and none with `summarized != true` for this sprint), so the raw-entry condensation had **zero** entries to group — the substep is a no-op this sprint (per SKILL Step 2.7.1: "If the filter returns zero entries … skip"). The cross-sprint ledger's latest condensed entries are the sprint-8 set.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-011 | `structural-vs-behavioural-evidence` — a presence assertion (roles/names) is not a behaviour assertion; a green "parity" test passed while parity was broken | RVW-1034 (the DA falsification) + RVW-1035/1036 | `docs/learning/LRN-011-structural-vs-behavioural-evidence.md` |

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `structural-vs-behavioural-evidence` (a presence check ≠ a behaviour check) | — (new) | **introduced** — TST-130 asserted roles/names and passed while parity was behaviourally broken; only the DA's behavioural read caught it | RVW-1034; LRN-011 |
| `truth-in-measurement` (name ↔ measurement) | reinforced (sprints 6–8) | **reinforced** — a "parity" test measured presence, not behaviour; a fail-open write and a wrong-round sumup hid behind a green suite | RVW-1034/1035/1036 |
| `root-cause-discipline` (read → symptom → hypothesis → patch) | practiced (sprint 1) | **practiced** — the two DA bugs were fixed RED-first with a failing regression test before the fix | RVW-1035/1036 fix resolution |
| `scope-matched-checks` (an invariant is only as strong as the check's scope) | introduced (sprint 8) | **reinforced** — rule-in-view recurred in *new* symbols (`trickStatus`, `sortByScore`) the check never named | RVW-1011/1012; LRN-010 |

_Profile `dimensions` unchanged (intermediate · collaborative · en · web); only the `competency_map` gained one topic entry (per the "do not rewrite the profile substantially" guidance)._

### Proactive LEARN Proposals

1. **A presence check is not a behaviour check** — the online "parity" test asserted the right roles and names, yet the online player never saw the last trick of a round; it took a devil's advocate reading the *behaviour* to prove the claim false. *Why* an assertion must name the state change it verifies. *(Preamble offered at the next activity start; note LRN-011.)*
2. **Fail closed, then bound the error** — the likes store `push`ed before persisting, so a disk failure left memory ahead of disk and returned an HTML 500 instead of a JSON error. *Why* a write's failure path is part of its design. *(Low pressure; RVW-1035.)*
3. **Share the chrome, not just the components** — the online view reused the local components but copy-pasted the header/progress/wording; a shared `BoardChrome` + `phrases.ts` is what makes parity structural. *(Low pressure; RVW-1007/1013.)*
4. **Resolve the entity you are showing, not the cursor** — at a round boundary the session cursor had advanced, so the sumup reported an empty round; `displayedRound()` reads the last history entry. *(Low pressure; RVW-1036.)*

## Integration Outcomes

*Populated by `/gse:integrate` (runs after COMPOUND).*

### Axe 1 (project) — applied

| Change | Target |
|--------|--------|
| 5 new review `custom_checks` (behaviour-not-presence; Matrix-half reverse trace; no-rule-in-view as a **class** rule; security pass enumerates failure paths + deployment filesystem; push cadence) | `.gse/config.yaml → review.custom_checks` |
| 2 refactor TASKs already added to the pool (TASK-078 sprint-9 LOW residue; TASK-079 behavioural-parity audit) | `.gse/backlog.yaml` (pool) |

### Axe 2 (methodology) — skipped

| Item | Reason |
|------|--------|
| All 10 themes (A–J) | `config.yaml → github.enabled: false` **and** `github.upstream_repo` unset → local-export route only. No `.gse/compound-tickets-draft.yaml` was produced (already absent). **Nothing submitted.** |

### Axe 3 (competencies) — applied

| Change | Target |
|--------|--------|
| LRN-011 (`structural-vs-behavioural-evidence`) — written by COMPOUND | `docs/learning/LRN-011-structural-vs-behavioural-evidence.md` |
| `competency_map`: +1 topic (structural-vs-behavioural-evidence); 3 reinforced | `.gse/profile.yaml` |

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| (none — local export only; nothing submitted) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Theme A — budget calibration (5th consecutive over-budget) | Local export only; a user-comfort choice (`/gse:hug --update`) | GitHub enabled, or a 6th over-budget sprint |
| Theme B — structural-vs-behavioural evidence | Local export only; the fix is a `custom_check` (Axe 1) + TASK-079 | GitHub enabled, or the class recurs |
| Theme C — matrix-half unchecked (8th reverse-trace) | Local export only | GitHub enabled, or it recurs |
| Theme D — test-evidence integrity | Local export only; the trigger is honoured | GitHub enabled, or tests are omitted without the label |
| Theme E — class-based enforcement check | Local export only | GitHub enabled, or rule-in-view recurs |
| Theme F — parity drift | Local export only; made structural at FIX | GitHub enabled, or it recurs |
| Theme G — security-design scope gap | Local export only; extend the pass | GitHub enabled, or a failure path slips again |
| Theme H — git push cadence | Local export only; low impact | GitHub enabled, or origin goes stale again |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | **12 TASKs** (TASK-065..069, 071..077) |
| Complexity consumed | 20 / 20 points (**budget 4 — an ad-hoc over-budget work queue, DEC-047/049**) |
| Review findings resolved | **8 HIGH · 21 MEDIUM · 13 LOW · 1 INFO/falsified (43)**; all HIGH+MEDIUM resolved at FIX; the 2 DA bugs regression-tested; LOWs fixed or accepted |
| Tests at close | **541 / 541 passing** (78 files); typecheck 0; build 0; check-docs 0; coverage ~96 % |
| Decisions | DEC-045..050 (6) — the persistent likes store, the bounded public endpoint, the DEC-047/049 test-omission directives, the lean leaderboard (REQ-013 AC3 superseded / REQ-014 AC1 amended), the pane-in-every-round (REQ-007 AC10/AC11) |
| Learning notes generated | 1 (LRN-011) |
| Methodology observations / themes | 12 / 10 |
| Workflow-ledger condensation | 0 raw → 0 summary entries (no sprint-9 coach entries) |
| Health score at close | see `status.yaml → health` (updated after compound) |

### Top 3 Takeaways

1. **A green "parity" test did not mean parity.** TST-130 asserted that the online view mounts the same roles/names; it passed while the online player **never saw the last trick of a round** (RVW-1034) and while the online board had no chrome, no live-region bid/result and no inert/focus discipline. The **devil's advocate was the only perspective** that read the *behaviour* and falsified the sprint's own claim — and it also found the **fail-open likes store write** (RVW-1035) and a **round-boundary sumup** bug (RVW-1036). The lesson (LRN-011): **a presence assertion is not a behaviour assertion.**
2. **Parity, and the rules, are structural now — but only after the fact.** FIX lifted the rules back into the engine (`trickStatus`/`orderedSeats`/`roundComplete`/`displayedRound`) and gave the two views a shared `BoardChrome` + `phrases.ts`. That is the durable fix; the sprint's cost was that the drift shipped into integration first because the check was structural and the review was the only net.
3. **The measuring substrate recurs — this time as *what kind of evidence a green suite is*.** The 8th reverse-trace recurrence, the DEC-047/049 unverified UI, the non-enum OQ status, and the **5th consecutive over-budget** sprint all belong to the same family: the methodology's *claims* outran its *enforcement*. The code stayed honest (541/541, 0 open HIGH/MED after FIX); the substrate is where the work remains — and the ad-hoc work queue suggests the budget constant itself needs re-anchoring.
