---
gse:
  type: review
  sprint: 4
  branch: gse/sprint-04/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-020, TASK-021, TASK-022, TASK-023]
    implements: [REQ-008, REQ-009, REQ-103, REQ-104, REQ-105]
    tested_by: []
    decided_by: []
---

# Review — Sprint 4

**Review execution: isolated** · **DA execution: isolated**
Diff under review: `bba5860..da00ba9` (33 files, +1418/−228) · checkout `.worktrees/sprint-04-feat-help-screen`
Perspectives (6, isolated + fresh context): code-reviewer · security-auditor · requirements-analyst · architect · test-strategist `[IMPL]` · ux-advocate — plus the devil's advocate (P16).

## Summary

| | |
|---|---|
| Findings | **27** — **HIGH 1 · MEDIUM 9 · LOW 17** |
| One standard finding **rejected** | the ux-advocate's "the help's tie-break example is unreachable" — **disproved by simulation** (see *Withdrawn*) |
| Security | the **API strip is complete and the serving layer path-safe by construction**; 2 LOW hardening/consistency items |
| Tasks reviewed | TASK-023 · TASK-022 · TASK-020 · TASK-021 (all `test_evidence: pass`, verified by the DA) |
| Verdict | **HIGH + MEDIUM open → all four TASKs → `fixing`** (`/gse:fix` before DELIVER) |

## HIGH

### RVW-159 [HIGH] [AI-INTEGRITY] — the reverse-trace links are empty for the four approved REQs (4th recurrence)
- **perspectives:** requirements-analyst · devil-advocate
- **location:** `docs/sprints/sprint-04/reqs.md:185,204,268,283` (`tested_by (—)`) + matrix cells `:302,303,307,308`; `:253,306` (REQ-103 omits TST-053/054/055 + DES-010/012)
- **finding:** REQ-008/009/104/105 are `approved`, delivered and tested, yet their `tested_by` bullets and Traceability-Matrix Design/Tests cells are empty. This is the RVW-068/107/108 lesson recurring for the **4th** sprint — and REQ-104/105 are **Must**, which the DELIVER REQ→TST coverage gate reads.
- **suggestion:** sync each REQ's `tested_by` + matrix row (REQ-008 → `DES-010, DES-012` / `TST-046..049, 053, 058`; REQ-009 → `DES-010, DES-012` / `TST-050..053`; REQ-103 → add `TST-053/054/055` + `DES-010, DES-012`; REQ-104 → `TST-056`; REQ-105 → `DES-011` / `TST-057, TST-060`), and update the stale note at `:310`.
- **task:** TASK-022
- **note:** per P15 this is a *previously-"Verified" fix* (RVW-108) that regressed.

## MEDIUM

### RVW-160 [MEDIUM] — REQ-103's links omit the new sprint-4 tests
- **perspective:** requirements-analyst · **location:** `reqs.md:253,306` · **finding:** REQ-103 was widened to all screens but still reads `tested_by (TST-036..040)` / `Design: DES-006, DES-008, DES-009` — omitting **TST-053/054/055** and DES-010/012. · **suggestion:** extend both. · **task:** TASK-022

### RVW-161 [MEDIUM] — focus-return is broken on the menu → help → back → resume path
- **perspectives:** code-reviewer · ux-advocate · devil-advocate · **location:** `src/App.tsx:70-79` (`handleHelp` overwrites the single `openerRef`; `handleBackToMenu` never restores it) · **finding:** after a help visit, the close effect targets the unmounted "How to play" button (`isConnected` false) → focus falls to `<body>`. The RVW-154 guarantee holds only on the simple open→Resume path (which is what TST-054 covers). · **suggestion:** keep the gameplay opener across the cycle (per-overlay refs) and add a menu→help→back→close test. · **task:** TASK-020

### RVW-162 [MEDIUM] — the header's `New match` still discards a live match silently
- **perspectives:** ux-advocate · devil-advocate · **location:** `src/play/PlayPage.tsx:209-215` vs the confirmed `Menu.tsx:83-108` · **finding:** two `New match` controls, two semantics; the prominent header one loses the game on a single click — undermining the RVW-149 fix, and contradicting REQ-008 AC6 ("never silently"). · **suggestion:** route the header button through the same confirmation (or remove it). · **task:** TASK-020

### RVW-163 [MEDIUM] — the help dialog opens focused on its last control; the rules are not surfaced
- **perspectives:** ux-advocate · devil-advocate · **location:** `src/play/HelpScreen.tsx:37-39` · **finding:** focus lands on "Back to menu" (the bottom-most element) so an AT user hears "Back to menu, button" before any rule text. · **suggestion:** focus the dialog container (`tabIndex={-1}`) or its heading. · **task:** TASK-021

### RVW-164 [MEDIUM] — TST-053 is named "keyboard" but activates controls by click
- **perspectives:** test-strategist `[IMPL]` · devil-advocate · **location:** `tests/play/menu.test.tsx:160-180` · **finding:** the strategy's When says "activates with Enter/Space" but the test calls `fireEvent.click` — the exact **RVW-112/TST-037** pattern (truth-in-measurement, LRN-004): it cannot fail if the key wiring breaks. · **suggestion:** relabel honestly + move the key check to the TST-039 manual list, or add a real keydown activation. · **task:** TASK-020

### RVW-165 [MEDIUM] — the help overlay's keyboard handler is never executed (REQ-103 "all screens")
- **perspectives:** test-strategist `[IMPL]` · devil-advocate · **location:** `src/play/HelpScreen.tsx:41-47` (69 % lines, 0 % branch) · **finding:** no key event is ever dispatched on the help dialog, so its `Esc`→back and Tab-trap are dead in the suite; REQ-103's "all screens" claim rests on a `focus()`+click. · **suggestion:** add Esc-close + Tab-wrap tests for the help (or factor the shell and test once). · **task:** TASK-021

### RVW-166 [MEDIUM] — "Match in progress — Round 3 of 3 · the match is over"
- **perspectives:** code-reviewer · ux-advocate · devil-advocate · **location:** `src/play/Menu.tsx:79-81` + `PlayPage.tsx:79-83` · **finding:** the "Match in progress" prefix is unconditional, so at matchOver the context line contradicts itself. · **suggestion:** branch the copy on the phase. · **task:** TASK-020

### RVW-167 [MEDIUM] — the design's carried Interface Contracts are stale
- **perspectives:** architect · devil-advocate · **location:** `docs/sprints/sprint-04/design.md:157-167` (the *pre-PREVIEW* `<Menu onStart onHelp />`; "a non-/api GET → index.html") + `:123-143` · **finding:** the contract block still describes the entry-menu shape and the pre-hardening fallback — contradicting DES-010/011 and the delivered code (OQ-004 claimed the overview was reconciled; this block was missed). · **suggestion:** reconcile the block with the delivered signatures + the hardened fallback. · **task:** TASK-022

### RVW-168 [MEDIUM] — nothing executes the reverse-trace check before DELIVER
- **perspective:** devil-advocate · **location:** `reqs.md:265`, `TCP-005/006` notes · **finding:** the check DEC-020 promised is a `config.yaml → review.custom_checks` line (prose, run at most at DELIVER) with **no test** asserting `tested_by`/matrix rows are non-empty — four recurrences prove prose does not bite. · **suggestion:** add a deterministic test that fails when an `approved` REQ has `tested_by (—)` or a blank matrix row, run in REVIEW. · **task:** TASK-022

## LOW

- **RVW-169 [LOW]** — normalised `/api/*` paths bypass the 404 guarantee: `GET /api%2Fitems`, `//api/items`, `/./api/items`, `/%61pi/items` → **200 index.html** (the RVW-146 soft-404 class); decode/normalise before the guard + add tests. *(security-auditor, devil-advocate)* — task TASK-022
- **RVW-170 [LOW]** — the custom `/api` 404 omits `X-Content-Type-Options: nosniff`, contradicting the code's own comment. *(security-auditor)* — task TASK-022
- **RVW-171 [LOW]** — the Quality Coverage Matrix's **Security** row is stale (`—`), though REQ-105 *is* the security NFR. *(requirements-analyst)* — task TASK-022
- **RVW-172 [LOW]** — **TST-059** is declared in the strategy but no test names it (implicit via the widened TST-034); assert the overlay sources are in the scanned set. *(requirements-analyst, test-strategist)* — task TASK-022
- **RVW-173 [LOW]** — the modal shell (scrim + `role=dialog` + heading id + keydown) is **duplicated** across `Menu`/`HelpScreen` despite `overlay.ts`'s claim. *(code-reviewer)* — task TASK-020
- **RVW-174 [LOW]** — `Menu` hardcodes "of 3" instead of the engine's `ROUNDS`. *(code-reviewer)* — task TASK-020
- **RVW-175 [LOW]** — the New-match confirmation defaults focus to the **destructive** action and `Esc` dismisses the whole menu (not the confirm). *(code-reviewer, ux-advocate)* — task TASK-020
- **RVW-176 [LOW]** — `Table`'s `empty` style re-sets a colour `cardFace` already provides (leftover). *(code-reviewer)* — task TASK-022
- **RVW-177 [LOW]** — focus is lost after **Start match** from the on-load menu (no opener set). *(ux-advocate)* — task TASK-020
- **RVW-178 [LOW]** — the help never states that an **equal-tricks round is drawn**, so "equal rounds" appears from nowhere. *(ux-advocate)* — task TASK-021
- **RVW-179 [LOW]** — TST-047's "same match" is not falsified by its fixture (a re-deal from the same constant renders identically); only TST-058's call-count guards Resume. *(test-strategist `[IMPL]`)* — task TASK-020
- **RVW-180 [LOW]** — the New-match **Cancel** branch is untested (`Menu.tsx:96` uncovered). *(test-strategist `[IMPL]`)* — task TASK-020
- **RVW-181 [LOW]** — the bot-delay test proves *a timer exists*, not the delay value (advance `delay-1` then `1`). *(test-strategist `[IMPL]`)* — task TASK-022
- **RVW-182 [LOW]** — TST-055's "COMPOSED" block re-reads the declared pairs (only the scrim is composited); rename or add a real composed pair. *(test-strategist `[IMPL]`)* — task TASK-020
- **RVW-183 [LOW]** — DES-012's "no new scan" wording (TST-055 *is* new) and the "no router" **mis-cited to DEC-018** (it is DEC-023). *(architect)* — task TASK-022
- **RVW-184 [LOW]** — TASK-022's **1-point** estimate is far under its real weight (an attack-surface removal + a server rewrite + 9 LOWs). *(devil-advocate)* — task TASK-022
- **RVW-185 [LOW]** — the TASK→REQ **forward** links are empty (`TASK-020/021/023 traces.implements: []`), so the trace is one-directional only. *(devil-advocate)* — task TASK-022

## Withdrawn / corrected finding

**The ux-advocate's "the help teaches an unreachable tie-break example" — REJECTED by evidence.**
Over **300 000 matches** on the real engine (seeded RNG), when the rounds tie 1–1 the tricks split **3–3 (25 067) · 4–2 (12 634) · 2–4 (12 486)** — so a **1–1-rounds / 4–2-tricks** match is reachable (12 634 times) and the engine's match tie-break is **decisive in ~50 %** of rounds-tied matches, **not dead code**. The help copy is **correct**; the conflict was settled by simulation, not argument (P16 — the devil's advocate prevented "fixing" a correct artefact).

## AI Integrity Findings (P16)

`[AI-INTEGRITY]`: **RVW-159** (HIGH — the recurrence), **RVW-161/162/163/164/165/166/167/168** (MEDIUM), **RVW-169/184/185** (LOW), plus the **rejected** finding above.

**Verified sound by the DA (on record):** 138/138 tests, `typecheck` 0, `build` 0 — re-run independently; overall coverage **97.53 % lines**; `server/app.ts` is **static-only** (no API route, no db, no `express.json()`); the `inert` background is present; the overlay **preserves the match** (`matchKey` bumped only on a confirmed New match); the four tasks' **`test_evidence` is real** (the TCP numbers match independent runs); the Menu New-match **confirmation + Cancel→Resume** works. **No CRITICAL** (no *Verified-but-wrong* escalation applied — RVW-159 regressed a *process* fix, not a stated fact).

## Next step

`/gse:fix` — the urgent set: **RVW-159 → RVW-161 → RVW-162 → RVW-164 → RVW-165 → RVW-168 → RVW-167 → RVW-166 → RVW-163**. LOWs may be batched or accepted. All four TASKs are `fixing`.
