---
gse:
  type: release
  sprint: 5
  version: "0.5.0"
  tag: v0.5.0
  commit: "dbdfd33"
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    implements: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027, TASK-029, TASK-030]
    derives_from: [PLN-005]
---

# Release — Sprint 5 (v0.5.0)

## Overview

Sprint 5 is the project's **rules revision**: the game moves from an abstract 1–8 deck to a real
**playing deck (7–A)**, supports **2–5 players** at the table, adds **round prediction with a points
model** (replacing the old round/match scoring), and gives the table a **history panel**, a **points
panel**, a refreshed **help screen** and a menu **credit line**. Delivered to `main` via a `--no-ff`
sprint merge; tagged **v0.5.0**.

## What's New

**Features**
- **A real deck** (TASK-019, REQ-001/002) — ranks **7 8 9 10 J Q K A** replace the abstract values 1–8; comparison is still rank-then-suit (`♥<♦<♠<♣`). Engine model: a numeric `Rank = 7..14` + `rankLabel` (DEC-027).
- **2–5 players** (TASK-025, REQ-012) — the engine generalises **in place** (DEC-028): a per-seat deal, an ordered-play `Trick`, an N-way trick winner, rotating turn order; the menu gains a **player-count selector** (default 2).
- **Round prediction + points** (TASK-007, REQ-010/011, DEC-029) — before each round every player bids their trick count (seeing only their own hand); bidding runs from the leader's left and the **leader bids last**; the last bidder **cannot make the bids total the tricks available** (no-total-hits; the UI never offers that value, the engine rejects it). A hit scores **10 + tricks**, a miss only the tricks; the **match is won by points** (tie → most tricks → draw). The old round/match scoring (REQ-003) is **retired**.
- **Two bot bid policies + a difficulty setting** (REQ-015, DEC-030) — *Expected* (bids its cards beating the unseen mean) or *Simple* (a fixed bid), chosen in the menu.
- **A trick history panel + cleared table** (TASK-026, REQ-013) — the table clears after each trick and the finished trick appears in a History panel; the trick count shows on demand behind a labelled disclosure.
- **A points panel** (TASK-027, REQ-014) — Points · Bid · a hit/miss Result marker (non-colour); the round-winner display is gone.
- **Help refresh** (TASK-029, REQ-009) — the rules screen teaches the rank deck, 2–5 players, prediction/no-total-hits and the points model.
- **Menu credit line** (TASK-030) — "Thirty-Two — a card game inspired by Neanderthaler, dsvozil".

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **194 / 194 passing** (27 files) · TCP-009..015 |
| Coverage | overall **96.56 %** lines · `src/game` **96.26 %** (floor ≥ 60 %, REQ-102) |
| Typecheck / Build | **exit 0 / exit 0** |
| Review findings | 45 (7 perspectives + devil's advocate) — **2 HIGH · 11 MEDIUM · ~22 LOW — all resolved at FIX** |
| Regression | none (sprint-4's suite grew 138 → 194; TST-009/010/011 retired with REQ-003) |
| Health | see `status.yaml → health` |

## Known Issues

- **Residual traceability audit (TASK-033)** — `project-audit.py` reports **1 MEDIUM** (REQ-102, a meta-NFR with no single validating TST) + **3 LOW** (TST-009/010/011 point at the retired REQ-003). No HIGH. The substantive must-REQ coverage holds.
- **Pre-existing security advisories → TASK-031/032** — no CSP on the static host; the container runs as root (both on unchanged files).
- **Pre-existing UX → TASK-024** — the header's *New match* still discards a live match without confirmation (the menu's is confirmed).
- The **N-player reflow** (WCAG 1.4.10) remains a declared non-goal (a wider responsive target is out of scope).

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine only — pure functions with tests | 4/4 · v0.1.0 |
| 2 | Bot heuristic — a rule-based opponent (R4) | 2/2 · v0.2.0 |
| 3 | Playable page — the duel in the browser + accessibility | 2/2 · v0.3.0 |
| 4 | Release hygiene & discoverability — menu, help, API strip, typecheck gate | 4/4 · v0.4.0 |
| 5 | Rules revision — rank deck, 2–5 players, prediction + points, table UX | 7/7 · **v0.5.0** |
