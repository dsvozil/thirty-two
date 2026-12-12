---
gse:
  type: review
  sprint: 2
  branch: gse/sprint-02/integration
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-004, TASK-014]
    implements: []
    tested_by: []
    decided_by: []
---

# Review — Sprint 2

- **Review execution:** isolated (5 perspectives, parallel sub-agents)
- **DA execution:** isolated (devil-advocate, fresh context)
- **Scope:** `main...gse/sprint-02/integration` — 8 files (the bot + tests + sprint-2 docs)
- **Perspectives:** code-reviewer (2a), security-auditor (2b), requirements-analyst (2c), architect (2d), test-strategist (2e IMPL) · ux-advocate skipped (no UI)
- **Regression scan:** `npm run test:run` → 10 files, **59/59 pass** — no `[REGRESSION]`

## Summary

| Severity | Count |
|---|---|
| HIGH | 0 |
| MEDIUM | 9 |
| LOW | 9 |
| **Total** | **18** |

**The bot rule is correct** — every reviewer agreed `decideCard` implements REQ-006 faithfully (AC1–AC6), and the security pass **verified AC3** (no slot for the opponent's hand). Two structural themes recur: the delivered work is fine but the **artefacts around it overstate or lag it** (REQ-006's own trace fields, the carried design overview), and two **test-quality** gaps let real defects through (TST-025 is tautological; the strict-inequality boundary is untestable in play).

---

## MEDIUM

### RVW-068 [MEDIUM] — REQ-006's own trace fields are unsynced
- **perspective:** requirements-analyst + architect + devil-advocate · **task:** TASK-004
- **location:** `docs/sprints/sprint-02/reqs.md` — REQ-006 `tested_by (—)` and its Traceability-Matrix row (Design/Tests empty)
- **finding:** `design.md`, DES-004 and TST-020…029 all link *to* REQ-006, but REQ-006 links to nothing back — the sole visible hole in the matrix; DELIVER's REQ→TST gate reads it.
- **suggestion:** set `tested_by (TST-020..029)` and fill the matrix row (Design `DES-004`, Tests `TST-020..029`).
- **status:** fixed · **commit:** aa6b501

### RVW-069 [MEDIUM] — TST-025's "invariance" is tautological; REQ-006 AC3(b) has no real evidence
- **perspective:** test-strategist + code-reviewer + devil-advocate · **task:** TASK-004
- **location:** `tests/game/bot.test.ts` TST-025 (`fromA`/`fromB` from identical args; `opponentHandA/B` never reach `decideCard`)
- **finding:** the assertion compares a call to itself, so it holds for *any* implementation; the non-cheating half of AC3 rests only on the `BotInput` type + an arity check.
- **suggestion:** assert the contract at the type level (or vary a hidden input via a cast) and label what the runtime check actually proves.
- **status:** fixed · **commit:** 4a6bb33

### RVW-070 [MEDIUM] — `lowestOf` duplicates `play.ts`'s `lowestCard`; the policy↔rules seam is unenforced
- **perspective:** code-reviewer + architect + devil-advocate · **task:** TASK-004
- **location:** `src/game/bot.ts` `lowestOf` vs `src/game/play.ts` `lowestCard`; `src/game/index.ts` `export * from "./bot"`
- **finding:** the same `compareCards` ordering is implemented twice (drift risk under DEC-003); and the bot policy is re-exported from the engine's public surface with no test preventing a core file importing `./bot` (the one-way dependency is a comment, not a property).
- **suggestion:** reuse `lowestCard` (or hoist a shared `minCard`); add a policy test that core files never import `./bot`, or record a DEC that the module owns the baseline policy.
- **status:** fixed · **commit:** 5e89453 · bd4b869

### RVW-071 [MEDIUM] — `meanValue([])` returns a silent `0`, against the engine's `RuleError` convention
- **perspective:** code-reviewer + test-strategist + architect + requirements-analyst + devil-advocate · **task:** TASK-004
- **location:** `src/game/bot.ts` `meanValue` (`if (cards.length === 0) return 0;`) — the module's one uncovered line; REQ-006 AC5
- **finding:** every sibling throws `RuleError` on invalid input (RVW-011); a plausible-but-wrong `0` masks the boundary, and AC5's "the average is always defined" is asserted only by hand-wave.
- **suggestion:** throw `RuleError` on empty (or document the fallback intentionally) + test it; make AC5 testable.
- **status:** fixed · **commit:** 5e89453

### RVW-072 [MEDIUM] — The carried design overview/diagram still draw a bot boundary the code no longer has
- **perspective:** architect + devil-advocate · **task:** TASK-004
- **location:** `docs/sprints/sprint-02/design.md` §Architecture Overview + §Component Diagram (`BOT --> RE`) vs `bot.ts` living inside `src/game/`
- **finding:** the overview says "Sprint 1 delivers one component … imported later by … the bot", and the diagram draws Bot as a *separate* component importing the engine — but `index.ts` re-exports `./bot`, so it is a peer *inside* the module. The labels were patched (DEC-012); the description was not.
- **suggestion:** amend the overview + diagram + the `index.ts` header to the delivered layout.
- **status:** fixed · **commit:** aa6b501

### RVW-073 [MEDIUM] — The strict-inequality boundary is unfalsifiable in play; a `>`→`>=` mutation passes the suite
- **perspective:** test-strategist + devil-advocate · **task:** TASK-004
- **location:** `tests/game/bot.test.ts` TST-022/023 (fractional means); `src/game/bot.ts`
- **finding:** exhaustive check — **no dealable hand** (sizes 1/2/3) has an integer unseen mean, so the strict/equal distinction is unobservable in play and untested; a `>=` mutation survives everything.
- **suggestion:** add a boundary test on a crafted non-dealable hand whose mean is exactly a held value; or confirm with the user whether "strictly" was intended (see RVW-074).
- **status:** fixed · **commit:** 4a6bb33 (user kept "strictly")

### RVW-074 [MEDIUM] — The leading rule is a near-no-op (Gate-tier behavioural question)
- **perspective:** devil-advocate · **task:** TASK-004
- **location:** `src/game/bot.ts` (leading branch); `docs/sprints/sprint-02/features.md`, `preview.md`
- **finding:** the unseen mean is **always ≈ 4.1–4.9** for every dealable hand, so "value strictly beats the mean" collapses to *"lead a 5+ if you have one, else lowest"*; and **round 1 holds one card**, so the rule has literally zero effect there. The docs present it as a considered heuristic without disclosing this.
- **suggestion:** disclose the behaviour in the feature doc; and re-open REQ-006 AC2 with the user (behavioural → Gate) to confirm the intended leading strategy.
- **status:** fixed · **commit:** b30f897 (user kept the rule; disclosed)

### RVW-075 [MEDIUM] — The bot decision has no NFR metric although REQ-006 AC6 leans on REQ-101
- **perspective:** requirements-analyst · **task:** TASK-004
- **location:** `docs/sprints/sprint-02/reqs.md` REQ-101 Metric; Quality Coverage Matrix → Performance
- **finding:** AC6 cites REQ-101's 100 ms intent, but REQ-101 measures only deal/trick — the per-decision responsiveness has no NFR home.
- **suggestion:** extend REQ-101's metric to include the bot decision, or make AC6 self-contained.
- **status:** fixed · **commit:** aa6b501

### RVW-076 [MEDIUM] — No acceptance criterion backs the match-integration behaviour TST-028 validates
- **perspective:** requirements-analyst · **task:** TASK-004
- **location:** `docs/sprints/sprint-02/reqs.md` REQ-006 ACs vs `tests/game/bot.test.ts` TST-028
- **finding:** TST-028 drives a full match with the bot as `Player2`'s policy, but no AC pins that integration (the six ACs are all about `decideCard` in isolation).
- **suggestion:** add an integration AC, or fold the expectation into AC3.
- **status:** fixed · **commit:** aa6b501 (AC7 added)

## LOW

- **RVW-077 [LOW]** `BotInput.hand` is `Card[]` (mutable) while `unseen` is `readonly` and every other engine function takes `readonly` — make it `readonly`. *code + architect*
- **RVW-078 [LOW]** `const lowest = lowestOf(hand)!` hides an invariant behind a non-null assertion; disappears if RVW-070 is taken. *code-reviewer*
- **RVW-079 [LOW]** `expect(decideCard.length).toBe(1)` is a brittle proxy for "no opponent-hand slot". *code-reviewer*
- **RVW-080 [LOW]** TST-027 is a smoke ceiling, not a performance baseline — label it. *test-strategist*
- **RVW-081 [LOW]** TST-028 re-evaluates `decideCard` on the recorded input (determinism re-checked). *test-strategist*
- **RVW-082 [LOW]** TST-018's network pattern `\bhttp\b` misses **`https`**; TST-029 uses `https?` — share one constant. *security-auditor + code-reviewer*
- **RVW-083 [LOW]** the `src/game/**` scan is flat, not recursive (a future sub-folder escapes silently). *security-auditor + devil-advocate*
- **RVW-084 [LOW]** the `unseen` set is composed only in a test helper — no production caller/interface guarantees it. *devil-advocate*
- **RVW-085 [LOW]** `.gse/decisions.md` divergence: DEC-015 was uncommitted on `main` (fixed at this closure). *devil-advocate*

---

## AI-INTEGRITY (devil's advocate)

Fresh-context verification that **passed**: the preview's arithmetic (128/29 ≈ 4.41 → `6♥`) is **correct**; no interpretation creep in the code vs REQ-006; the engine's comparison order matches REQ-002. Findings that survived: the leading rule's shallowness (RVW-074), the unfalsifiable strict boundary (RVW-073), the tautological AC3(b) test (RVW-069), and the silent `0` (RVW-071). Notably the DA found **no HIGH** — the delivered code is honest; the drift is in the artefacts and two tests.

_2 MEDIUMs (RVW-073, RVW-074) touch REQ-006 semantics and warrant a user decision, not a silent FIX choice._
