---
gse:
  type: review
  sprint: 7
  branch: gse/sprint-07/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008, TASK-009, TASK-011, TASK-012, TASK-013, TASK-015, TASK-016, TASK-018, TASK-024, TASK-031, TASK-032, TASK-033, TASK-034, TASK-035, TASK-036, TASK-040, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046]
    implements: [REQ-001, REQ-005, REQ-006, REQ-009, REQ-014, REQ-016, REQ-018, REQ-019, REQ-020, REQ-102, REQ-105, REQ-107]
    tested_by: []
    decided_by: [DEC-034, DEC-035]
---

# Review — Sprint 7 (the final sprint)

**Review execution: isolated** (3 perspectives) · diff `50070d4..a3e9af5` (the whole remaining backlog).
Perspectives: code-reviewer · security-auditor · devil-advocate (P16).

## Summary

| | |
|---|---|
| Findings (deduplicated) | **6 HIGH · 10 MEDIUM · 6 LOW** — **0 rejected** (no false charge this time) |
| Security | the LLM **key handling is clean** (memory-only, header-only, unrendered, unlogged, unproxied; the prompt leaks nothing hidden; the fallback fails closed) — the HIGH is a **composition** defect, not a key defect |
| Verdict | **HIGH+MEDIUM → `fixing`**; the doc/state HIGHs resolved by the orchestrator; the code HIGH/MEDIUMs to `/gse:fix` |

**Both recurring classes were re-broken — and the DA answered its own meta-question.** The reverse-trace recurred a **7th** time (RVW-842/846), and the new `check-docs.mjs` guard is **inert on the real data** (RVW-841) — the truth-in-measurement class on the *review substrate* again. The DA also showed the stated "286 green" was **flaky-red** (RVW-840).

## HIGH

- **RVW-800 / RVW-820 [HIGH]** — **the shipped CSP blocks the LLM call.** `server/app.ts` sets `connect-src 'self'`; `src/game/llm.ts` fetches `api.openai.com` **directly from the browser** (REQ-019). The CSP refuses it → the adapter silently falls back to the rule-based bot → **REQ-019 AC2 (Must) is unmet in the deployed artefact**, while the suite is green (jsdom enforces no CSP). *Two correct changes (TASK-031 CSP × TASK-009 LLM) that don't compose.* → allow the pinned provider origin in `connect-src` + a serve-time test. *(code · security)*
- **RVW-840 / RVW-804 [HIGH]** — **the test suite is flaky** under parallel load (TST-074/080/046 time out at 5 s; different test each run) → the "286 green" evidence does not reproduce. → raise `testTimeout` / cap workers. *(DA · code)*
- **RVW-841 [HIGH]** — **`tools/check-docs.mjs` passes vacuously**: the sprint-7 TSTs were **bare H3 headings with no `**Validates:**` bullet**, so the reverse-trace check reads nothing. → give every TST a `**Validates:**` bullet (done) + make the checker read the heading / run for real. *(DA)*
- **RVW-842 / RVW-846 [HIGH/MED]** — the **sprint-7 REQs' `tested_by (—)`** and the carried sprint-6 REQs (the "sync" commit didn't reach the carried file). → **synced** (orchestrator, this FIX). *(DA)*
- **RVW-843 [HIGH]** — the **backlog state was never advanced** (all 20 tasks still `planned`). → reconciled to `fixing` + **DEC-035** (the parallel-stream process). *(DA)*

## MEDIUM

- **RVW-821 [MED]** — the rate limiters key on `req.ip` with **no `trust proxy`** → behind Coolify/Traefik every user shares one bucket → one client can lock everyone out. *(security)*
- **RVW-801 / RVW-806 [MED]** — the **help + the pause-menu still say "3 rounds"** after the pyramid change. → derive from the session; REQ-009 amended. *(code)*
- **RVW-802 [MED]** — `botUnseen` is documented as the single home of the difficulty→unseen rule but is bypassed, and `botDecisionView` ignores `advanced`. *(code)*
- **RVW-803 [MED]** — the **checker is never run for real** (no `check-docs` script; only the self-test). *(code)*
- **RVW-805 [MED]** — the mobile test proves **structure, not "no horizontal scroll"** (jsdom computes no layout). *(code)*
- **RVW-844 [MED]** — plan/status said the sprint was at REQS / 0 pts. → reconciled. *(DA)*
- **RVW-845 [MED]** — **TASK-024 is not fully resolved** (the HIGH + the enforce-by-test part unproven). → **kept open**; the UI half is done. *(DA)*
- **RVW-847 [MED]** — the **blind round 1** session contract looked self-contradictory (see the neighbour's hand, play from your own) — the code review **verified it sound** (the view swaps only while bidding; the own hand is restored for play), but a UI-level round-1 test is owed. *(DA · code)*
- **RVW-848 [MED]** — the sprint-7 TST specs were one-line stubs. → **expanded** to `**Validates:**` + a sketch (orchestrator). *(DA)*
- **RVW-822 [MED→LOW]** — the SSE seat token in the URL query string (proxy logs); browser-side mitigated. *(security)*

## LOW

- **RVW-807** — `session.deck` is now vestigial (per-round reshuffle). · **RVW-808** — the `firstLeader` rng guard (the `shuffle` guard wasn't mirrored). · **RVW-809** — REQ-105/design don't name the second `src/` network module (`src/game/llm.ts`). · **RVW-849** — the budget note said 28 while the value was 35 (fixed). · **RVW-850** — the `advanced`-bot empty-unseen edge. · **RVW-805/LOW** — the mobile AC1 not automatable in jsdom.

## AI Integrity Findings (P16)

`[AI-INTEGRITY]`: **RVW-840/841/842/843/846** (HIGH), **RVW-844/845/847/848** (MEDIUM), **RVW-849/850** (LOW).

**The meta-answer (the DA):** both recurring classes were re-broken — the **reverse-trace** (7th) and **truth-in-measurement** (the flaky "286 green"; the inert checker; the unrecorded state). The new **review-substrate** guard (LRN-008) exists as a **real** tool but **does not guard** the current data. **No false charge this sprint** (unlike sprint 6's "phantom" HIGH) — every finding was evidence-backed or explicitly confidence-tagged.

**Verified sound:** the **pyramid math** (`M=min(8,⌊32/players⌋)`, `1..M,M..1`, peak twice, no round >32), the **blind swap** (opponent's hand, session layer), **display names** (view-only), the **ModalDialog merge** (no feature dropped), **`scoreMatch`** cross-check, and the **LLM key handling** (clean).

## Next step

`/gse:fix` — the code HIGH/MEDIUMs (RVW-800/820 CSP egress · 801/806 round copy · 802 botUnseen · 803 the checker · 804/840 the flake · 847 the blind-round UI · 850 the advanced edge · 807/808) → **DELIVER v0.7.0** → **deploy + verify** → **COMPOUND/INTEGRATE**. Open questions → Sprint 8.
