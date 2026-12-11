---
gse:
  type: release
  sprint: 4
  version: "0.4.0"
  tag: v0.4.0
  commit: "edc2004"
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    implements: [TASK-020, TASK-021, TASK-022, TASK-023]
    derives_from: [PLN-004]
---

# Release — Sprint 4 (v0.4.0)

## Overview

Sprint 4 is a **release-hygiene & discoverability** sprint. It adds a **menu and a help screen** as an
**overlay** over the play page (a *pause* menu — the board is preserved and resumes when the overlay
closes), **strips the unauthenticated starter API** (the express server remains as a static-only host),
**restores `npm run typecheck`** (broken on v0.3.0) and makes it a **DELIVER gate**, and clears nine
sprint-3 LOW findings. Delivered to `main` via a `--no-ff` sprint merge; tagged **v0.4.0**.

> ⚠️ **Delivered with 10 review findings open** (1 HIGH, 9 MEDIUM) — an explicit, recorded override
> (**DEC-025**): the fix was postponed to a rules-settled sprint because a future rules change (a common
> deck / prediction scoring) may rewrite the help content. The findings are carried by **TASK-024**.
> The HIGH (**RVW-159**) is the empty reverse-trace links of the four approved REQs — **rules-independent**
> and to be fixed regardless.

## What's New

**Features**
- **Main menu overlay** (TASK-020, REQ-008) — on load; and, mid-match, a **pause** menu (the board stays mounted) with **Resume**, a **confirmed** *New match*, and *How to play*. Modal: `role="dialog"`, focus in/back, `Esc`, an **`inert`** background.
- **Help screen** (TASK-021, REQ-009) — the rules: suit order `♥<♦<♠<♣`, values `1–8`, three rounds (1/2/3 cards), the trick winner, the **full** match tie-break chain (rounds → tricks → draw), turn order — with worked examples.

**Improvements**
- **The unauthenticated starter API is gone** (TASK-022, REQ-105): `server/db.ts`, `src/api.ts`, the `/api/*` routes and `tests/api.test.ts` deleted; `server/app.ts` is **static-only**; a hardened **SPA-fallback contract** (explicit `/api/*` 404, HTML-navigation-only fallback, cache headers, `nosniff`). Express stays as the static host (DEC-024) — `npm start`, port 3000 and the Dockerfile are unchanged.
- **`npm run typecheck` restored and gated** (TASK-023, REQ-104) — it now runs at DELIVER (DEC-021), so a type error cannot ship again.
- Nine **sprint-3 LOW findings** cleared: `cardFace` de-duplication, dead exports/CSS removed, the `background` token applied, a **round indicator**, the document title, `aria-atomic`, a named bot delay, the session-boundary tidy.

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **138 / 138 passing** · TCP-005..008 |
| Coverage | `src/game` **98.59 %** · `src/play` **95.89 %** · overall **97.53 %** lines |
| Typecheck / Build | **exit 0 / exit 0** |
| Review findings | 27 — **1 HIGH open · 9 MEDIUM open** · 17 LOW open (accepted, DEC-025; carried by TASK-024) · **1 standard finding disproved by simulation** (the help's tie-break example is reachable — 300 000 matches: 3–3 / 4–2 / 2–4 splits) |
| Regression | none (sprint-3's 109 tests; `api.test.ts` retired by design — REQ-105) |
| Health score | 7.8 / 10 (see `status.yaml → health`) |

## Known Issues

- **The 10 HIGH/MEDIUM findings ship open** (DEC-025 → **TASK-024**): the HIGH RVW-159 (the four REQs' reverse traces empty — the 4th recurrence; **rules-independent**, fix regardless), the focus-return bug on menu→help→back (RVW-161), the header's silent *New match* (RVW-162), the help's landing focus (RVW-163), TST-053's honesty + the help's untested keydown (RVW-164/165), the matchOver copy (RVW-166), the stale design contracts (RVW-167), and a test that enforces the reverse links (RVW-168). Plus 17 LOWs.
- **Rules-coupled cleanup deferred**: the help's copy (e.g. "an equal-tricks round is drawn") will be revised in the sprint that changes the rules (the common deck / prediction).
- **The manual TST-039 focus check remains a human action** (no automated evidence claimed).

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine only — pure functions with tests | 4/4 tasks · v0.1.0 |
| 2 | Bot heuristic — a rule-based opponent (R4) | 2/2 tasks · v0.2.0 |
| 3 | Playable page — the duel in the browser + accessibility | 2/2 tasks · v0.3.0 |
| 4 | Release hygiene & discoverability — menu, help, API strip, typecheck gate | 4/4 tasks · v0.4.0 *(10 findings open, DEC-025)* |
