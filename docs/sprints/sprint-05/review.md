---
gse:
  type: review
  sprint: 5
  branch: gse/sprint-05/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027, TASK-029, TASK-030]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-103]
    tested_by: []
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
---

# Review — Sprint 5

**Review execution: isolated** · **DA execution: isolated**
Diff under review: `6b71b33..894328d` (integration tip; 7 tasks). Checkout `.worktrees/sprint-05-integration`.
Perspectives (7, isolated + fresh context): code-reviewer · security-auditor · requirements-analyst · architect · test-strategist `[IMPL]` · ux-advocate — plus the devil's advocate (P16), which also ran `project-audit.py`.

## Summary

| | |
|---|---|
| Findings (perspective ids, deduplicated) | **2 HIGH · 11 MEDIUM · ~22 LOW** |
| Security | **no new attack surface**; 2 LOW advisories on **unchanged** files (CSP, non-root) → backlog |
| Verdict | **2 HIGH + 11 MEDIUM open → all 7 TASKs → `fixing`** (`/gse:fix` before DELIVER) |
| Tasks reviewed | TASK-019, TASK-025, TASK-007, TASK-026, TASK-027, TASK-029, TASK-030 — all `test_evidence: pass`, re-verified by the DA (181/181, typecheck 0, build 0, 96 %) |

**Two root causes** produce the HIGHs and several MEDIUMs (perspectives converge):
- **H1 — the reverse-trace recurrence (5th).** The **sprint-4 four** (REQ-008/009/104/105) were synced at REQS, but the **sprint-5 changed/added REQs** were never synced at TESTS: REQ-010…015 have empty `tested_by`/matrix cells; REQ-001/002/005/006/007/009/102 miss their new TSTs; REQ-009 still cites the superseded TST-050/051. → *requirements RVW-540 · devil RVW-621.*
- **H2 — declared-but-missing tests.** `test-strategy.md` declares **TST-068, TST-071, TST-076, TST-077** with **no implementing test** (and TST-076's *behaviour* — bidding-step focus — is also absent in code). The suite's declared coverage exceeds the real one. → *requirements RVW-542 · test RVW-580/581/582/583 · devil RVW-620.*

## HIGH

### RVW-540 / RVW-621 [HIGH] [AI-INTEGRITY] — the reverse-trace links are unsynced for the sprint-5 REQs (5th recurrence)
- **perspectives:** requirements-analyst · devil-advocate
- **location:** `reqs.md` — `tested_by` bullets (REQ-001/002/005/006/007/009/102) + Traceability-Matrix tests/design cells (REQ-010…015 empty)
- **finding:** DESIGN/TESTS ran but the reverse links were not synced. DELIVER's DEC-020 preflight blocks on this; the deterministic audit does not catch changed/draft REQs (why it recurs).
- **suggestion:** sync every changed/added REQ's `tested_by` bullet **and** matrix cells with the sprint-5 TST-/DES- ids (REQ-001→061/062; REQ-002→063; REQ-005→064; REQ-006→068/069; REQ-007→072/073/077; REQ-008→071/078; REQ-009→**075** (drop TST-050/051); REQ-010→065/066; REQ-011→067; REQ-012→070; REQ-013→073; REQ-014→074; REQ-015→069/071; REQ-102→add 065/066/067/070). Record a deterministic test that fails on an empty `tested_by` for a current-sprint REQ.

### RVW-542 / RVW-580 / RVW-581 / RVW-582 / RVW-583 / RVW-620 [HIGH] [AI-INTEGRITY] — four declared TSTs are unimplemented; TST-076's behaviour is also missing
- **perspectives:** requirements-analyst · test-strategist `[IMPL]` · devil-advocate · code-reviewer
- **location:** `test-strategy.md` TST-068/071/076/077 vs `tests/`
- **finding:** no `tests/` file references TST-068/071/076/077. TST-068 (bot vs ≥2 played cards — `strongestPlayed` unit-untested), TST-071 (the bidding-difficulty selector exists in `Menu.tsx` but is untested), TST-077 (the policy scan's denylist was **not** widened to `legalBids`/`scoreRound`), TST-076 (bidding-step focus). **`BiddingStep` has no focus-into/trap/Esc** — the behaviour TST-076 names is absent (RVW-406's promise). REQ-006/007/103/015 are `must`/`should`.
- **suggestion:** implement the four TSTs and add the bidding-step focus/`Esc` semantics (reuse `trapTab`); OR retire the ids + narrow the strategy wording. Implemented-by: TST-068 (bot≥2 / `strongestPlayed`), TST-071 (menu difficulty group default + reaches `startMatch`), TST-076 (focus in/trap/Esc no-op), TST-077 (widen the denylist + rank/Bid-arithmetic check).

## MEDIUM

- **RVW-560 / RVW-625 [MED]** — the carried **Interface Contracts drift**: `scoreMatch(roundScores)` in `design.md` vs the delivered `scoreMatch(rounds)`; `validateBid` gained `isLast`; `BidInput`/`MatchSession` gained fields. *(architect · devil)* → fix `design.md`.
- **RVW-562 [MED]** — a **type-level module cycle** `bidding.ts ↔ session.ts` (erased at runtime); the session-scoped `legalBids(session)` overload should live in `session.ts`/`selectors.ts`. *(architect)*
- **RVW-501 / RVW-564 [MED]** — **rule logic leaked into the view**: `PlayPage` re-derives `humanBidsLast` + calls `equalisingBid(...)` instead of reading an engine selector (REQ-007 AC6). *(code · architect)*
- **RVW-502 / RVW-582 / RVW-601 [MED]** — the **bidding step never receives focus** and has no trap; TST-076 absent. *(code · test · ux)*
- **RVW-500 / RVW-623 [MED]** — **`playMatch` produces a degenerate always-`draw`, zero-points `MatchResult`** and its comment claims a fallback that doesn't occur; it remains on the public index. *(code · devil)*
- **RVW-600 / RVW-622 [MED]** — **help is not reachable from the bidding step** (RVW-400's part (c)). *(ux · devil)*
- **RVW-602 / RVW-508 [MED]** — the **bidding-difficulty options lost their consequence hints** ("Expected"/"Simple" bare). *(ux · code)*
- **RVW-541 [MED]** — **REQ-015 has no implementing TASK** (TASK-007's `implements` omits it) and its AC1 is untested. *(requirements)* → fix TASK-007 `implements` + TST-071.
- **RVW-543 [MED]** — TST-077's claimed policy extension does not exist → fold into H2. *(requirements)*
- **RVW-544 [MED]** — **TST-073 over-claims** REQ-007 AC7 (bot-hand hiding asserted nowhere) and proves "the table clears" from a fixture, not a live transition. *(requirements)*
- **RVW-624 / AUD-003 [MED]** — `plan.yaml` `workflow.completed` vs `status.yaml` `activity_history` are out of step (the atomicity the methodology requires). *(devil, via `project-audit.py`)*

## LOW

- **RVW-520 / RVW-521** — no CSP on the static host; the container runs as root — **pre-existing, unchanged files** → backlog. *(security)*
- **RVW-561** — additive signature drift on `validateBid`/`BidInput`/`MatchSession`. *(architect)*
- **RVW-563 / RVW-545** — the design Inform-tier line + **REQ-013 AC3** still say "collapsed"/bare `+`; delivered = a labelled disclosure + History visible. *(architect · requirements)*
- **RVW-565** — the engine↛bot seam test omits `bidding.ts`. *(architect)*
- **RVW-503** — `scoring.leaders` no longer seeds all seats (latent). *(code)*
- **RVW-504** — count-based `isLast` is only correct while the human is pending. *(code)*
- **RVW-505** — dead `disabled` clause in the menu player-count selector. *(code)*
- **RVW-506 / RVW-603** — the **Result marker is provisional mid-round but reads as final**. *(code · ux)*
- **RVW-507** — near-duplicate `turnText`/`menuTurnText`. *(code)*
- **RVW-546** — REQ-007/102 bullet↔matrix notation disagree. *(requirements)*
- **RVW-547 / RVW-584** — TST-017 is live but the strategy "retires" it (its REQ-003 assertions only). *(requirements · test)*
- **RVW-548** — REQ-009 cites superseded TST-050/051. *(requirements)* → part of H1.
- **RVW-585** — TST-078 implemented but not defined in the strategy. *(test)*
- **RVW-604** — the header **New match still discards silently** (pre-existing; the menu's is confirmed). *(ux)*
- **RVW-626** — a stale budget comment in `plan.yaml` ("total (11)"). *(devil)*
- **RVW-627** — scope grew after the over-budget Gate (TASK-029/030) — recorded, not silent. *(devil)*
- **AUD-001 / AUD-002** — TASK-015/016 test-evidence (pre-existing pool items). *(audit)*
- **AUD-004 / AUD-005 / AUD-006** — "must REQ without TST" for REQ-103/104/105 — likely **parser-scope false positives** (TST-037/038/040, TST-056, TST-057/060 validate them in earlier sprints); triage before DELIVER. *(audit)*

## AI Integrity Findings (P16)

`[AI-INTEGRITY]`: **RVW-540/621** (HIGH), **RVW-542/620** (HIGH), **RVW-500/623**, **RVW-501/564**, **RVW-502**, **RVW-600/622** (MEDIUM), **RVW-506/603**, **RVW-626/627** (LOW), plus the **AUD-** set.

**Verified sound by the DA (on record):** 181/181 tests, typecheck 0, build 0, coverage 96.25 % — re-run independently. The deck model (rank 7..14) is genuinely implemented; the bidding order + no-total-hits (incl. r=1) hold; the **points transition is complete** (no residual `roundsWon`/round-count path); **no surviving two-player assumption** in the engine; the **RVW-159 four** (REQ-008/009/104/105) reverse links *are* synced; TST-073/074/075 are honest (no truth-in-measurement recurrence); and the PLAN over-commit was flagged (DEC-026), not silently accepted. **No CRITICAL.**

## Next step

`/gse:fix` — the urgent set: **RVW-540/621** (sync traces) → **RVW-542/620** (implement TST-068/071/076/077 + the bidding focus) → **RVW-500/623** (playMatch) → **RVW-501/564** (view leak) → **RVW-560/562/625** (design contracts + module cycle) → **RVW-600/622** (help from bidding) → **RVW-602/508** (difficulty hints) → **RVW-541** (REQ-015 task) → **RVW-544/545** (TST-073/REQ-013 wording) → **RVW-624** (plan/status). LOWs batched; the pre-existing security advisories + header New-match → TASK-024/the backlog.

## Fix resolution (FIX, 2026-12-11)

Branch `gse/sprint-05/fix/review-findings` (`5755068` + `97ffaf7`), merged into integration (`7e9305b`). **194 tests** (from 181), typecheck 0, build 0, coverage 96.56 %.

**Code (isolated fix agent):**
- **RVW-542/580/581/582/583/620** — implemented **TST-068** (bot vs ≥2 played cards + `strongestPlayed`), **TST-071** (the difficulty selector reaches `startMatch`), **TST-076** (`BiddingStep` focus-in + Tab trap + Esc no-op), **TST-077** (denylist widened to `legalBids`/`scoreRound`/… + a rank/Bid-arithmetic scan).
- **RVW-501/564** — new `biddingContext(session)` selector; the view renders it (no rule re-derivation).
- **RVW-562** — `bidding.ts` is now a pure leaf; the session overload moved to `src/game/selectors.ts` (cycle gone).
- **RVW-500/623** — `playMatch` documented honestly (no bids → points `{}`, decided by the trick tie-break) + an assertion pinning it.
- **RVW-600/622** — a "How to play" control in the bidding step. **RVW-602/508** — the difficulty consequence hints restored.
- **RVW-503/504/505/506/507/565** — LOW cleanups.

**Docs / state (orchestrator):**
- **RVW-540/621 (H1)** — every sprint-5 REQ's `tested_by` bullet + matrix cell synced; REQ-009's TST-050/051 → TST-075.
- **RVW-560/561/563/625** — design contracts + the Inform-tier wording. **RVW-541** — TASK-007 `implements` REQ-015. **RVW-545/546/547** — REQ-013 AC3, the notation, the TST-017 retirement note. **RVW-585** — TST-078 defined + TASK-030 traced. **RVW-624** — plan/status reconciled. **RVW-626/627** — the budget comment + scope note.
- **RVW-520/521** — the two pre-existing security advisories → **TASK-031/032**. **RVW-604** — the header New-match → TASK-024.

**Format correction (noted):** the TST headings in every `test-strategy.md` were normalized from `#### TST-` (H4) to `### TST-` (H3) — the template's canonical heading — because the project's own `project-audit.py` traceability check parses only H3 (`^#{1,3}` with exactly 3). The change is purely heading-level (no content, scope, budget or traceability-data change); it makes the DET-020 check see the TST links. Residual audit after the fix: **1 MEDIUM (REQ-102, a meta-NFR with no single validating TST) + 3 LOW (TST-009/010/011 point at the retired REQ-003)** → **TASK-033** (backlog).
