---
gse:
  type: review
  sprint: 3
  branch: gse/sprint-03/integration
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-005, TASK-017]
    implements: [REQ-007, REQ-103, REQ-004]
    tested_by: []
    decided_by: []
---

# Review — Sprint 3

**Review execution: isolated** · **DA execution: isolated**
Diff under review: `3c0a93c..908f223` (25 files, +1633/−221) · checkout `.worktrees/sprint-03-docs-feature-doc`
Perspectives (6, isolated + fresh context): code-reviewer · security-auditor · requirements-analyst · architect · test-strategist `[IMPL]` · ux-advocate — plus the devil's advocate (P16).

## Summary

| | |
|---|---|
| Findings | **29** — **HIGH 1 · MEDIUM 12 · LOW 16** |
| Security | **0** (bot-hand DOM contract, error path, boundary, no new dep, no secrets — all clean) |
| Tasks reviewed | TASK-005 (play page), TASK-017 (feature doc) |
| Test evidence | TCP-003 (90/90 @ `e6de675`), TCP-004 (94/94) — all green |
| Verdict | **HIGH + MEDIUM findings open → TASK-005 and TASK-017 → `fixing`** (`/gse:fix` before DELIVER) |

**The headline is not a code defect — it is a recurrence.** The code is honest (94 tests, `src/game` 98.03 %, no new dependency, AC6 holds). The **artefacts around it** repeatedly lag the code, and this sprint repeated the pattern a **third time** while its own `reqs.md:235` *and* the sprint-2 compound already named the fix (RVW-107).

## HIGH

### RVW-107 [HIGH] [AI-INTEGRITY] — the recurring corrective actions were recorded (again) and not implemented (again)
- **perspective:** devil-advocate (corroborated by requirements-analyst, test-strategist)
- **location:** `docs/sprints/sprint-03/reqs.md:163,212,230,233,235`; `docs/sprints/sprint-02/compound.md:78-79`
- **finding:** the sprint-2 compound promised a "pre-DELIVER check for reverse REQ links" and a full carried-artefact amendment; `reqs.md:235` of *this* sprint repeats the reminder — yet REQ-007/REQ-103 shipped with empty `tested_by` + matrix cells, and the design `MatchSession` contract shipped stale. The recorded lesson is being treated as if it were the implemented one.
- **suggestion:** engineer the check, don't re-record it: a deterministic step (hook or `/gse:deliver` preflight) asserting every active REQ's `tested_by` + matrix row are non-empty and every carried design section matches the code. Then sync `reqs.md` now.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 8288fcc (reverse-link sync, on the fix branch) + 8a549ec (DEC-020 — the check is now EXECUTED at `/gse:deliver`, not merely recorded)

## MEDIUM

### RVW-108 [MEDIUM] — REQ-007 / REQ-103 reverse links are unsynced
- **perspectives:** requirements-analyst, test-strategist
- **location:** `docs/sprints/sprint-03/reqs.md:163,212` (`tested_by`), `:230,233` (matrix)
- **finding:** both new Must REQs read `tested_by (—)` with empty Design/Tests cells although DES-005..009 and TST-030..045 shipped.
- **suggestion:** REQ-007 → Design `DES-005, DES-007, DES-008`, Tests `TST-030..035, 034, 045`; REQ-103 → Design `DES-006, DES-008, DES-009`, Tests `TST-036..040`. Update both bullets and both matrix rows.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 8288fcc

### RVW-109 [MEDIUM] — REQ-103 "all page text ≥ 4.5:1" is not met (placeholder glyph + disabled-opacity text)
- **perspectives:** requirements-analyst, code-reviewer, ux-advocate, devil-advocate
- **location:** `src/play/Table.tsx:27` (placeholder `#8a8a8a` on white/table ≈ 3.45/3.14:1); `src/play/PlayerHand.tsx:54` (`opacity .5` → label ≈ 3.36:1); `tests/theme.test.ts:31-43`
- **finding:** two rendered text pairs fall below the REQ's own 4.5:1; TST-038 verifies *declared* hex pairs only, so neither is caught.
- **suggestion:** render the placeholder in `colors.text` (or `aria-hidden`), and dim the surface not the label (or raise the label colour); extend TST-038 to the composed/rendered pairs.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** e75929a

### RVW-110 [MEDIUM] — focus visibility (a Must, WCAG 2.4.7) has no recorded evidence; the REQ cites a declined tool
- **perspectives:** requirements-analyst, devil-advocate
- **location:** `docs/sprints/sprint-03/test-strategy.md:148-152`; `reqs.md:209-210`; `src/play/PlayerHand.tsx:5,56`; `src/theme.ts:20`
- **finding:** TST-039 is manual with **no recorded outcome**; `reqs.md` still says focus is "asserted by an axe-core pass" while DEC-018 *declined* axe-core (not installed); and `colors.focusRing` is applied to the **selection** cue, not the focus ring, so TST-038 verifies the wrong element.
- **suggestion:** reconcile REQ-103 with DEC-018 (manual-only); record the manual checklist outcome as sprint evidence; rename/apply the token correctly.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** e75929a
- **note:** the code/doc reconciliation is fixed (REQ-103 / DES-009 aligned to DEC-018; the misnamed token renamed to `selectionRing`). The **manual browser check** (TST-039: a visible focus ring) remains a **human action** — no automated evidence is claimed (honest per P15).

### RVW-111 [MEDIUM] — TST-031's bot-move assertion cannot fail (tautological fixture)
- **perspectives:** test-strategist `[IMPL]`, devil-advocate
- **location:** `tests/play/play-page.test.tsx:72-85,145-163`
- **finding:** the round-1 fixture deals the bot exactly **one** card, so every implementation returns it; the assertion cannot kill the mutation it claims (the LRN-002 / falsifiability lesson recurring).
- **suggestion:** give the bot ≥ 2 cards and pin the specific choice (e.g. a round-2 fixture where `decideCard` must answer the lowest beating card); assert that card appears and the other does not.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 5776515

### RVW-112 [MEDIUM] — TST-037 "keyboard activation" only dispatches a click
- **perspectives:** test-strategist `[IMPL]`, devil-advocate
- **location:** `tests/play/play-page.test.tsx:226-237`
- **finding:** `fireEvent.click` cannot distinguish a keyboard-operable control; REQ-103's keyboard *operability* is not actually proven (jsdom runs no default actions).
- **suggestion:** add `@testing-library/user-event` and drive `keyboard('{Enter}')`/`{Space}`, or relabel TST-037 honestly and move the real key check into the TST-039 manual list.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** d5bf38f

### RVW-113 [MEDIUM] — rule logic in the view: the "leading" predicate is re-derived and `tricksWonBy` recomputes scoring (AC5 weaker than asserted)
- **perspectives:** architect, code-reviewer, devil-advocate
- **location:** `src/play/PlayPage.tsx:80,108-116`; `src/game/session.ts:153,174`; `tests/play/policy.test.ts:38`
- **finding:** the "is a new trick being led?" predicate is duplicated (session ×2, view ×1) and `tricksWonBy` recomputes the tally `scoreMatch` owns — so AC5's "view state only" is not literally true, and TST-034 (a 3-name regex denylist) cannot see it.
- **suggestion:** expose `isLeading(session)` + a live trick tally from the session and consume them; strengthen TST-034 (positive `../game` allowlist or an AST check) rather than a name denylist.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 374ebdb

### RVW-114 [MEDIUM] — untested observable branches; `src/play/**` has no coverage measurement
- **perspective:** test-strategist `[IMPL]`
- **location:** `src/play/PlayPage.tsx:76-117`; `vitest.config.ts`
- **finding:** "the bot takes the trick", "You win"/"the bot wins", the non-lead turn texts and the in-progress tally have no assertions; and the coverage config scopes to `src/game/**`, so the strategy's "UI covered by component tests" is unmeasured.
- **suggestion:** add the missing fixtures (bot-won trick; decided match; turn variants) + an `<App/>` smoke render; extend `coverage.include` to `src/play` with a modest floor.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 6ee4f16

### RVW-115 [MEDIUM] — keyboard focus is lost after every card played
- **perspective:** ux-advocate
- **location:** `src/play/PlayerHand.tsx:44-60` + `src/play/PlayPage.tsx:145-148`
- **finding:** the played button unmounts (and the rest disable), so focus returns to `<body>`; the next Tab starts at `New match`. A keyboard player re-enters the hand every turn.
- **suggestion:** after a play, move focus explicitly (first remaining card, or the status region with `tabIndex={-1}`), conditionally so focus is never stolen while disabled.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 3e5efed

### RVW-116 [MEDIUM] — merely focusing a card sets `aria-pressed="true"`
- **perspective:** ux-advocate
- **location:** `src/play/PlayerHand.tsx:48-50`
- **finding:** `selectedId` is written by focus, so tabbing announces "toggle button, pressed" though nothing is chosen (the implementation form of the carried RVW-016).
- **suggestion:** set `aria-pressed` only on a deliberate selection, or drop it and let the focus ring be the sole "where am I" cue.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** e25a8ab

### RVW-117 [MEDIUM] — the feature doc states a false test count ("90 tests")
- **perspectives:** code-reviewer, devil-advocate
- **location:** `docs/sprints/sprint-03/features.md:3,50`; `features.html:32,47`
- **finding:** both the Markdown and the rendered HTML say "90 tests" while the suite runs **94**; TST-019 checks structure, not numbers (the sprint-1 count-drift lesson recurring).
- **suggestion:** correct to 94 (or drop the number from prose) and regenerate the HTML; add the count assertion to the doc-contract test.
- **task:** TASK-017
- **status:** fixed
- **fixed_by_commit:** 804e173

### RVW-118 [MEDIUM] — carried component diagram names `MatchPage`; the code is `PlayPage`
- **perspective:** architect
- **location:** `docs/sprints/sprint-03/design.md` (Architecture Overview + Mermaid/ASCII diagrams)
- **finding:** the overview describes a component that does not exist; readers tracing the diagram find no `MatchPage`.
- **suggestion:** rename the node to `PlayPage (src/play/)` in both diagrams.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 2fbc482

### RVW-119 [MEDIUM] — `actingSide` is load-bearing but absent from the declared interface contracts
- **perspective:** architect
- **location:** `docs/sprints/sprint-03/design.md` (Sprint-3 Interface Contracts) vs `src/game/session.ts:87-98`
- **finding:** the selector the UI reads for "whose turn" is not in the contract block.
- **suggestion:** add `actingSide` (with its `null`-at-matchOver semantics) to the interface block.
- **task:** TASK-005
- **status:** fixed
- **fixed_by_commit:** 2fbc482

## LOW

- **RVW-120 [LOW]** — REQ-007 AC2's `^\d+[HDSC]` pattern does not match the rendered suit-symbol form; TST-031 widens it silently. *(requirements-analyst, devil-advocate)* — reconcile AC2's wording with DES-008.
- **RVW-121 [LOW]** — REQ-102's coverage evidence is stale (98.48 % vs 98.03 %). *(requirements-analyst)* — refresh at DELIVER.
- **RVW-122 [LOW]** — the error-path tests carry no TST- id (untraced to the strategy). *(test-strategist `[IMPL]`)* — allocate TST-046 or annotate as RVW-097/104 regression tests.
- **RVW-123 [LOW]** — the card-face style object is duplicated across `BotHand`/`Table`/`PlayerHand`. *(code-reviewer)* — extract one shared `cardFace`.
- **RVW-124 [LOW]** — unused exports `suitSymbol` (`labels.ts:9`) and `ThemeColors` (`theme.ts:26`). *(code-reviewer)* — drop or use them.
- **RVW-125 [LOW]** — `colors.background` is declared and tested but never applied to the page. *(code-reviewer, devil-advocate)* — apply or document it.
- **RVW-126 [LOW]** — a redundant hand-membership check duplicates `removeCard`'s own guard (`session.ts:170-172`). *(code-reviewer)* — rely on `removeCard` or share an `assertInHand`.
- **RVW-127 [LOW]** — TST-044 is seed-dependent; `playerPlay`'s out-of-phase throw (`session.ts:137`) is never executed. *(code-reviewer, devil-advocate)* — force both directions.
- **RVW-128 [LOW]** — the sprint-1 `style.css` still ships: a dead `[role="alert"]` colour and a duplicated layout cap. *(architect, code-reviewer, ux-advocate)* — remove the starter residue.
- **RVW-129 [LOW]** — no round indicator: the approved "Round x of 3" line is not rendered. *(ux-advocate)* — add it to the status region.
- **RVW-130 [LOW]** — `index.html` document title is still "miniproject". *(ux-advocate)* — set "Thirty-Two — card duel".
- **RVW-131 [LOW]** — `New match` discards a match in progress with no confirmation (carried RVW-018; the 44 px target is now fixed). *(ux-advocate)* — delay-confirm mid-match, or close RVW-018 as accepted.
- **RVW-132 [LOW]** — the atomic status region re-announces the previous trick's result on every turn change. *(ux-advocate)* — `aria-atomic="false"` and/or clear the stale result line.
- **RVW-133 [LOW]** — magic numbers with no rationale/test: `botMoveDelayMs = 350`, `opacity .5`. *(devil-advocate)* — name/justify and cover the delay path.
- **RVW-134 [LOW]** — `session.ts:50-56` cites a non-existent "produce report (DES-005 contract extension)" — dangling provenance. *(devil-advocate)* — point at design.md (now amended) or drop the reference.
- **RVW-135 [LOW]** — minor reuse nits: `nextLeader` not used for the phase transition; a throwaway `MatchState` for `firstLeader`. *(code-reviewer)* — tidy at leisure.

## AI Integrity Findings (devil's advocate, P16)

`[AI-INTEGRITY]`: **RVW-107** (HIGH — the recurrence), **RVW-109/111/112/113** (MEDIUM — verification claims that don't measure what they name, or tests that cannot fail), **RVW-120/125/127/133/134**.

**Verified sound by the DA (on record):** "94 tests pass" and "`src/game` 98.03 % lines" are **accurate** (from `coverage-summary.json`, 200/204 lines); **no new dependency** (package.json/lock untouched; all installed versions resolve — no hallucinated API); a **single `role=status`** region; **AC6 holds end-to-end**; the **drawn-match fixture** is internally consistent and reachable; **public-information fairness** (REQ-006 AC3) holds; the Gate-tier DECs carry proper 3-horizon + excluded-alternative blocks. **No CRITICAL** (no false-*certainty* escalation applied — the flagged claims were unlabelled prose, not P15-tagged assertions).

## Next step

`/gse:fix` — the urgent set is **RVW-107 → RVW-110 → RVW-111 → RVW-113 → RVW-108 → RVW-117** (the recurrence fix, the accessibility truth-in-measurement, the two unfalsifiable tests, the AC5 boundary, the reverse links, the doc count). LOWs may be batched or accepted. TASK-005 and TASK-017 are `fixing`.
