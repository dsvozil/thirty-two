---
gse:
  type: release
  sprint: 8
  version: "0.8.0"
  tag: v0.8.0
  commit: "7e124bb"
  status: done
  created: "2026-12-11"
  traces:
    implements: [TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060, TASK-061, TASK-062]
    decided_by: [DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042, DEC-043, DEC-044]
---

# Release — Sprint 8 (v0.8.0) — the UX-polish sprint

## Overview

Sprint 8 polished the in-match experience and closed the online-parity residue: a **trick-result overlay**, a **compact blind-hand pane**, **seat-coloured points**, a **newest-first history pane**, the **in-match header controls**, a **bid-vs-max indicator**, **red hearts/diamonds**, and a **sorted hand with a "beats the current trick" splitter** — plus **online view parity** (the online mode now mounts the same `src/play/` components as the local game). 10 tasks delivered; **409/409 tests**; typecheck 0; build 0.

## What's New

### Features
- **Trick-result overlay** (`TASK-053`, REQ-007 AC9) — after each trick (including a round's final trick) a dismissible dialog shows the cards played (seat-tinted), the winner, and each player's round points as `bonus + tricks = score`.
- **Blind rounds extended** (`TASK-052`, REQ-020) — round 1 **and** the final round show **all opponents' hands** during bidding only; the reveal reverts for play.
- **Compact blind-hand pane** (`TASK-055`, REQ-007 AC10) — hidden hands render as `name · count · blue bid · green/red tricks`; no face-down row.
- **Seat-coloured points** (`TASK-054`, REQ-014 AC4) — swatch + `(Pn)` tag + name; no winner column; the winner is named only at match end. The seat→{colour,tag,name} mapping is **single-sourced** (DES-026).
- **History pane** (`TASK-057`, REQ-013 AC2) — newest-first, scrollable, 5 records at once.
- **In-match header controls** (`TASK-056`, REQ-008 AC8) — `Menu · How to play · New match`.
- **Bid-vs-max indicator** (`TASK-060`, REQ-010 AC7) — blue "+" below *r*, red "−" above; explained in the help.
- **Red hearts/diamonds** (`TASK-061`, REQ-103) — single `theme.cardColor` helper; 6.5:1 contrast.
- **Sorted hand + splitter** (`TASK-062`, REQ-002) — value-sorted, with a vertical divider marking the cards that beat the current trick.
- **Online parity** (`TASK-058`, REQ-016 AC6) — the online view reuses the local components; the blind reveal online is a **scoped, never-persisted** server payload (DEC-041).

### Improvements
- Shared engine selectors lifted out of the views (`finishedTricks`, `roundScored`, `botSeats`, `isBidding`, `bidVsMax`, `roundBonus`, `beatsCurrentTrick`, `sortByValueDescending`, `currentTrickKey`) — no rule re-derived in a view (REQ-007 AC6).
- A shared `SeatChip`; access-consistent, contrast-verified new tokens.

## Quality Summary

| Measure | Value |
|---|---|
| Tests | **409 / 409 passing** (62 files) |
| typecheck / build | exit 0 / exit 0 |
| Code coverage (lines) | ~96% (floor 60%) |
| Review findings — open | **0** (0 HIGH; 19 MEDIUM + 16 LOW raised, all triaged: 18 MEDIUM fixed, 1 false positive; LOWs fixed or accepted) |
| Health score | **8.7 / 10** |
| Security findings | design pass 2 HIGH/2 MED/1 LOW resolved; review verified the scoped blind-reveal invariant **HOLDS** |
| Complexity budget | 13 vs 4 (over-budget, DEC-036) |

## Known Issues

- **The `rvw-949` visual style** — the delivered play page is a plain white surface; the green-felt board in the approved preview is illustrative. A cosmetic restyle needs an explicit decision.
- **Read-path rate-limit** (`RVW-955`, pre-existing sprint-6) — the SSE/poll GET routes are not per-IP rate-limited (a bounded DoS surface; the online per-room caps hold).
- **ATDD letter** (`RVW-952`, `RVW-960`) — two committed test files received type-only edits after RED; no assertion weakened. Recorded, not fixed.
- **Live browser verification** (`OQ-009`) — the online two-client flow and the jsdom-invisible layout remain unverified in a real browser (a served-build smoke is proposed).
- **DEC-044** — online, the blind reveal is the one sanctioned hand-crossing path (scoped, never persisted); `TST-082` was reconciled to it and a wire-level no-leak test (`RVW-951`) added.

## Sprint History

- **Goal:** table feedback & polish — overlay, blind pane, seat colours, history, in-match help, last-round blind, online parity (+ the user's card-colour and hand-splitter requests).
- **Completed:** 10 tasks (TASK-052..058, 060, 061, 062); budget 13 pts.
- **Delivered:** v0.8.0 (`7e124bb`).
