---
gse:
  type: release
  sprint: 7
  version: "0.7.0"
  tag: v0.7.0
  commit: "cec4f18"
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    implements: [TASK-008, TASK-009, TASK-011, TASK-012, TASK-013, TASK-015, TASK-016, TASK-018, TASK-024, TASK-031, TASK-032, TASK-033, TASK-034, TASK-035, TASK-036, TASK-040, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046]
    derives_from: [PLN-007]
---

# Release — Sprint 7 (v0.7.0) — the final sprint

## Overview

Sprint 7 **closed the backlog**: the last features, the maintenance, the audit/security residue, the
online hardening, and **mobile support**. Delivered by **two parallel streams** (frontend / engine+server)
merged into the integration — a deliberate closure sprint, **37 pts vs a 4-pt budget** (DEC-034/035).
Tagged **v0.7.0**.

## What's New

**Features**
- **Play on a phone** (TASK-041, REQ-018) — one responsive breakpoint: no horizontal scroll at ≤480px, ≥44px touch targets, the panels stack.
- **An LLM opponent** (TASK-009, REQ-019/107) — a player-supplied key, **memory-only**, browser→provider direct, rule-based fallback on every failure; the prompt carries public info only.
- **Pyramid rounds** (TASK-008/044/042/045, REQ-001) — the deck is **reshuffled each round**, and the round card counts run `1..M, M..1` (the peak twice) with `M = min(8, ⌊32/players⌋)` → **16 rounds** for 2–4 players, **12** for 5 — e.g. 4 players: `1,2,3,4,5,6,7,8,8,7,6,5,4,3,2,1`.
- **Blind round 1** (TASK-035, REQ-020) — round 1 shows the **opponent's** hand before bidding; rounds 2+ show your own.
- **Bot difficulty** (TASK-015), **display names** (TASK-011), **a sorted green-winner scoreboard** (TASK-045), **a configurable online lobby** (TASK-046: pick seats + bots).

**Hardening & debt**
- **CSP + non-root container** (TASK-031/032) — and the CSP now **allows the LLM provider origin** (RVW-800/820).
- **Online hardening** (TASK-040) — CSRF signals, rate buckets, the flake fixed.
- **The backlog swept**: the sprint-1..4 LOW residue (TASK-012/016), the sprint-4 review HIGH+MEDIUMs (TASK-024), `scoreMatch` (TASK-013), the audit residue + a **real docs checker** (TASK-033/034), the menu/help polish (TASK-036).

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **302 / 302 passing** (43 files) — two consecutive green runs |
| Typecheck / Build | **exit 0 / exit 0** |
| Review findings | 22 (3 perspectives) — **6 HIGH · 10 MEDIUM · 6 LOW**, all addressed · **0 rejected** |
| The composed defect | the CSP × browser-direct LLM call — caught, fixed |

## Known Issues / carried to Sprint 8

- **The LLM CORS caveat** — the provider call is browser-direct; if the provider returns no permissive CORS header the call is blocked regardless of the CSP (the fallback holds). **Open question for Sprint 8.**
- **The online lobby's live verification**, the **DB volume/TTL** decision (rooms are ephemeral in the container), and the **blind-round UI** live check.
- **TASK-018** (compact the backlog) — deferred; the backlog is large.

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1–4 | engine · bot · play page · menu/help/api-strip | v0.1.0 → v0.4.0 |
| 5 | rules revision — rank deck, 2–5 players, prediction + points | v0.5.0 (· v0.5.1) |
| 6 | online multiplayer (server-authoritative, DB-backed) | v0.6.0 |
| 7 | **the final sprint** — mobile, LLM, pyramid rounds, blind round 1, the backlog sweep | **v0.7.0** |
