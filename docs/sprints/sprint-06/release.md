---
gse:
  type: release
  sprint: 6
  version: "0.6.0"
  tag: v0.6.0
  commit: "cd86f89"
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    implements: [TASK-037, TASK-028, TASK-038, TASK-039]
    derives_from: [PLN-006]
---

# Release — Sprint 6 (v0.6.0)

## Overview

Sprint 6 is the **online-multiplayer epic** — the project's first **server-backed** feature, and a
deliberate reversal of INT-001 for the online mode only (DEC-032). Two humans on different browsers
play the same match from a shared room; the **server is authoritative** and the opponent's hand never
reaches a client. Delivered to `main` via a `--no-ff` sprint merge; tagged **v0.6.0**.

## What's New

**Features**
- **A "Play online" mode** (TASK-038, REQ-017) — a separate, keyboard-accessible mode in the menu beside *Start match*; a lobby creates or joins a room by code, then the online match view.
- **Online multiplayer** (TASK-028, REQ-016) — `server/online/`: a create/join room API, a **Server-Sent Events** stream pushing **each player only their own view**, play/bid intents validated through the **unchanged** game engine, bots for vacant seats, and reconnect-by-token. **The opponent's hand is never serialised to a client** (server-authoritative, DEC-032).
- **A persistent store** (TASK-037, REQ-106) — a **`node:sqlite`** store (built in; no new dependency, DEC-033) holds the room + match state; a TTL sweep reclaims stale rooms (default 30 min).

**Hardening** (FIX — RVW-700..752)
- A room **TTL/GC window**, a **max-rooms** cap, a **per-room SSE cap**, and a per-IP **rate limit** (DoS bounds).
- **Security headers** (`no-store` on private projections, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, no `x-powered-by`) + a same-origin check on state-changing routes; the intents prefer `Authorization: Bearer`.
- A shared protocol type + a compile-time contract test; `STACK.md`/`Dockerfile` reconciled; a client "Main menu" fix from v0.5.1 carried in.

## Quality Summary

| Metric | Value |
|--------|-------|
| Tests | **230 / 230 passing** (34 files) |
| Typecheck / Build | **exit 0 / exit 0** (client + server) |
| Review findings | 13 (3 perspectives + devil's advocate) — **1 HIGH · 6 MEDIUM · 6 LOW — resolved at FIX** · 1 class **rejected** (the "phantom artefacts" misread) |
| Security verdict | **0 HIGH** — the hidden-state invariant holds; SQL parameterised; server-authoritative |
| Regression | none (sprint-5's 195 grew to 230) |

## Known Issues

- **Online hardening with a residual backlog (TASK-040):** rate-limit/CSRF depth, a **cross-instance fan-out** (single-process assumption), the online view is **minimal** (no trick-history/bidding helper), and a **known test flake** (`online-view.test.tsx` under parallel load — passes in isolation).
- **`node:sqlite` is experimental** and the container runs a **floating `node:22-alpine`** — the ≥ 22.13 lower bound is not pinned (the build's test stage is the smoke check).
- **The DB is ephemeral in the container** (no volume) — rooms vanish on redeploy.
- The pre-existing audit residue (**TASK-033**) and security advisories (**TASK-031/032**) remain in the pool.

## Sprint History

| Sprint | Goal | Delivered |
|--------|------|-----------|
| 1 | Rules engine | v0.1.0 |
| 2 | Bot heuristic | v0.2.0 |
| 3 | Playable page | v0.3.0 |
| 4 | Menu, help, API strip, typecheck gate | v0.4.0 |
| 5 | Rules revision — rank deck, 2–5 players, prediction + points | v0.5.0 (· v0.5.1 hotfix) |
| 6 | **Online multiplayer** — server-authoritative, DB-backed | **v0.6.0** |
