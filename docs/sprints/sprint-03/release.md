---
gse:
  type: release
  sprint: 3
  version: "0.3.0"
  tag: v0.3.0
  commit: "87aa486"
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    implements: [TASK-005, TASK-017]
    derives_from: [PLN-003]
---

# Release — Sprint 3 (v0.3.0)

## Overview

Sprint 3 delivers the **playable match page** — the game's first (and only) user interface. A full
three-round duel against the rule-based bot is now playable in the browser: your hand, turn-by-turn play
(the leader plays, the bot answers), the trick reveal, the running scoreboard, and the final result.
All rule logic stays in the pure, framework-free engine (`src/game/`), extended with an **interactive
session state machine** (`session.ts`); the React page is a view-only layer. The page meets a
**WCAG 2.1 AA** accessibility target (keyboard-operable, contrast-checked, the bot's hand hidden). A
sprint-3 **feature document** ships alongside it. Delivered to `main` via a `--no-ff` sprint merge; tagged
**v0.3.0**.

## What's New

**Features**
- **Playable match page** (TASK-005, REQ-007) — `src/play/*`: the hand, sequential turn play, the trick reveal (`role="status"`), a running scoreboard (`<table>`), the final result, and `New match`. The bot's face-down hand exposes only its **count** (no card id in the DOM).
- **Interactive match session** (TASK-005, DES-005) — `src/game/session.ts`: a pure, framework-free state machine (`startMatch` / `playerPlay` / `botStep`) plus selectors (`actingSide`, `isLeading`, `tricksWon`); the page re-derives no rule (REQ-007 AC5, import-graph policy test).
- **Accessibility — WCAG 2.1 AA** (TASK-005, REQ-103) — keyboard operability, a selection/focus pair distinguished by shape, a single `role="status"` live region, an error `role="alert"`, and a declared colour-token module (`src/theme.ts`) with contrast ≥ 4.5:1 text / 3:1 non-text.
- **Sprint 3 feature document** (TASK-017, REQ-004) — `features.md` + rendered `features.html` + an SVG per feature; the shared TST-019 doc-contract test extended in place (DEC-015).

**Improvements** (from the review/fix pass, RVW-107…119)
- The "leading" predicate and the live trick tally moved **out of the view** into `session.ts` — the UI renders values, not derived rules.
- The contrast unit test now covers the **composed/rendered** pairs, not only declared hex.
- Two **unfalsifiable tests** were made falsifiable (TST-031's bot fixture; TST-037 relabelled honestly).
- `src/play/**` is now **measured** (coverage floor 60 %).
- Keyboard **focus is moved explicitly** after a play; `aria-pressed` is set only on a deliberate selection.

**Bug Fixes**
- The feature doc's test count corrected (the "artefacts lag the code" class); the component diagram's `MatchPage` → `PlayPage`; the reverse links of REQ-007/REQ-103 synced.

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **109 / 109 passing** · `TCP-003` + `TCP-004` |
| Coverage | `src/game` **98.13 %** lines · `src/play` **97.5 %** lines (floor 60 %) |
| Review findings | 29 — 0 HIGH open · 12 MEDIUM fixed · 1 LOW fixed · 16 LOW open (non-blocking) |
| Regression | none (sprint 1+2 engine/bot tests still green; the retired `App.test.tsx` is by design — DES-007) |
| Health score | 9.3 / 10 (see `status.yaml → health`) |

## Known Issues

- **16 LOW findings open** (RVW-120…135) — doc-consistency and minor-reuse items (AC2 notation, REQ-102's coverage figure, an unused export, `style.css` starter residue, no round indicator, the `index.html` title, `New match` without confirmation, magic numbers). Non-blocking; batched for a later cleanup.
- **The focus ring (TST-039) is a documented manual check** — a browser observation, not automated (jsdom computes no CSS; DEC-018 declined axe-core). One human confirmation before it can be called verified.
- **`AUD-001`** — REQ-102 (carried from sprint 1) has no dedicated TST link; tracked by **TASK-016**.
- **Deploy** (Dockerfile + course server) is deferred to a later sprint — **TASK-006**; recorded in `docs/ideas.md`.
- **The bot's leading rule is shallow** and **bot difficulty** (played-card memory) is deferred — **TASK-015**.
- **The LLM opponent** (TASK-009) is the last sprint; it must run a dedicated key-handling security review (RVW-098 / OQ-003).

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine only — pure functions with tests | 4/4 tasks · v0.1.0 |
| 2 | Bot heuristic — a rule-based opponent (R4) | 2/2 tasks · v0.2.0 |
| 3 | Playable page — the duel in the browser + accessibility | 2/2 tasks · v0.3.0 |
