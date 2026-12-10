---
id: LRN-005
artefact_type: learning
title: "The UI/domain seam — keeping a view derivational-free"
topic: ui-domain-seam
sprint: 3
status: done
mode: contextual
trigger: contextual
related_activity: /gse:design
author: agent
created: "2026-12-10"
traces:
  triggered_by: [TASK-005]
  derives_from: [REQ-007, DES-005, DEC-017, DEC-001, RVW-113, RVW-119]
---

# The UI/Domain Seam — A View That Derives Nothing

> A short note from sprint 3, the first UI sprint. It explains the one architectural choice
> the user made a Gate — putting the interactive match into a **pure session module** — and
> why the review then found the boundary was leaking one small predicate at a time.

## Key Concepts

**Where does interactive state live?** The engine (`src/game/`) already shipped
`playRound`/`playMatch` — functions that play a whole round or match to completion. But an
interactive page must **step** the match: the human plays, the bot answers, a round rolls up.
Sprint 3's REQ-007 AC5 says *no rule logic in the UI*, so the stepping had to live somewhere
in `src/game/`.

**The seam (DES-005/DEC-017).** The choice — a Gate the user took — was a new **pure,
framework-free** module `src/game/session.ts`, a state machine (`startMatch` / `playerPlay` /
`botStep`) built on the existing engine functions. The React page becomes a **view-only**
layer that dispatches intents and renders the returned `MatchSession`. The dependency flows
**one way**: UI → session → engine. The value: the interactive path is unit-testable without
a DOM, the DEC-001 boundary is **structural** (the import-graph policy test, TST-034, can
assert it), and the bot can later be swapped (the LLM opponent, TASK-009) by touching only
the session's policy seam.

**Why a view must derive nothing (RVW-113).** The review found the boundary leaking: the
`isLeading` predicate ("is a new trick being led?") was **re-derived in the view** and the
live trick tally (`tricksWonBy`) was **recomputed** in the UI — so AC5's "view state only"
was not literally true, and the policy test (a 3-name denylist) could not see it. The fix
moved the rule logic **back** into the session as exported selectors — `isLeading`, `tricksWon`
(and `actingSide`, `lastResolvedTrick`) — so the view consumes **values** and derives nothing.
RVW-119 then found `actingSide` was absent from the declared interface contract: the
"artefacts lag the code" family, in the seam itself.

**The deeper lesson.** A "pure layered architecture" is not achieved by intention; it holds
only where a **test** can see a violation. A denylist of three forbidden names is a weak
fitness function — a positive **allowlist** ("the play page may import game behaviour only
from `../game`"), or an AST check, is stronger (RVW-113's suggestion).

## How This Applies to Your Project

- **Project anchors:** `src/game/session.ts` (`startMatch`/`playerPlay`/`botStep` +
  selectors `actingSide`/`isLeading`/`tricksWon`/`lastResolvedTrick`); `src/play/` (the
  view); DES-005/DEC-017; the import-graph policy test TST-034; the DEC-001 framework-free
  boundary test TST-018.
- **Reusable shape:** keep a **state machine in the pure core**, let the view be a function of
  it. This is the same instinct as DEC-001 (rules out of React), extended one level up — the
  *interactive orchestration*, not just the rules, lives in the core.
- **When you build the next screen** (the menu/help views, TASK-020/021): the same seam
  applies — new UI state goes into a pure module if it is game logic; a positive import
  allowlist is the fitness function to reach for.

## Quick Reference Card

| Concept | Summary |
|---------|---------|
| The seam | A pure `session.ts` state machine between the view and the engine (UI → session → engine) |
| View-only | The React page dispatches intents and renders values; it **derives** no rule |
| Structural boundary | Enforced by an import-graph policy test (TST-034), not by review |
| The leak (RVW-113) | The view re-derived `isLeading` and recomputed the trick tally — rule logic in the UI |
| The fix | Export selectors (`actingSide`/`isLeading`/`tricksWon`) from the session; the view consumes them |
| Weak vs strong fitness | A 3-name denylist is weak; a positive `../game` allowlist or an AST check is strong |
| Project anchors | `src/game/session.ts`; DES-005/DEC-017; TST-034; RVW-113/RVW-119 |
| When to reach for it | Any UI that steps through a domain state machine |
