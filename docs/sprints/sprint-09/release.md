---
gse:
  type: release
  sprint: 9
  version: "0.9.0"
  tag: v0.9.0
  commit: "f1bb7e8"
  status: done
  created: "2026-12-12"
  traces:
    implements: [TASK-065, TASK-066, TASK-067, TASK-068, TASK-069, TASK-071, TASK-072, TASK-073, TASK-074, TASK-075, TASK-076, TASK-077]
    decided_by: [DEC-045, DEC-046, DEC-047, DEC-048, DEC-049, DEC-050]
---

# Release — Sprint 9 (v0.9.0) — the "Leave a like" guestbook + lean UI + online parity

## Overview

Sprint 9 delivered the **"Leave a like" guestbook** (the app's first public, unauthenticated write surface), a **leaner match UI** (a slim status line, a points **leaderboard**, seat-coloured history, a bid/tricks pane in **every** round and the human's own bid/tricks in the hand panel), **red suit glyphs everywhere**, a **severe round-sumup fix**, and **online-multiplayer parity** made structural (shared board chrome, shared wording, the boundary overlay, a live-region bid/result, and an `inert` board). 12 tasks delivered; **541/541 tests** (78 files); typecheck 0; build 0; check-docs 0.

## What's New

### Features
- **Leave a like guestbook** (`TASK-065`, REQ-021, REQ-108) — a menu control opens a mask (Name + 1–3 hearts + Send); entries `{name, hearts, date}` are stored **server-side** as a JSON file, keeping the last 60 and showing the last 10. Hardened: same-origin guard, per-IP rate limit, input caps, text-safe rendering. *(DEC-045, DEC-046.)*
- **Points leaderboard** (`TASK-073`, REQ-014 AC1, DEC-048) — the points panel is reduced to a lean **seat identity + total points** leaderboard.
- **Bid/tricks pane in every round** (`TASK-076`, REQ-007 AC10/AC11, DEC-050) — each seat's bid/tricks pane is shown in **every** round, including the blind rounds, **alongside** the face-up reveal, with a seat-coloured background.
- **Human's own bid + tricks** (`TASK-075`, REQ-007) — the hand panel now shows the viewer's own bid and tricks, seat-tinted.
- **Bid-vs-max indicator during play** (`TASK-077`, REQ-010 AC7) — the "-1 of 5 cards bid" indicator is now visible during the trick-play phase.
- **History seat colours** (`TASK-072`, REQ-013) — every player in the trick history is coloured by their seat colour, emphasising the viewer.
- **Online parity** (`TASK-074`, REQ-016 AC6) — the online view now mounts a **shared board chrome** (`BoardChrome`), shares the turn/bid/result/summary **wording** (`phrases.ts`), shows the **trick-result overlay at a round boundary**, announces the latest bid and trick result in the live region, and wraps the board in an `inert` shell with focus restore.

### Improvements
- **Lean match UI** (`TASK-071`, REQ-018) — the redundant turn / bid / trick-result lines are now `sr-only` (kept for screen readers); one short visible turn cue remains in the header so a disabled hand never reads as broken.
- **Red suit glyphs everywhere** (`TASK-067`, REQ-103) — hearts/diamonds are red in prose and text too (a shared `CardLabel`/`SuitText`), not only on cards.
- **Rule-in-view removed** — `trickStatus()` and `orderedSeats()` now live in the **engine** (`src/game/scoring.ts`); the overlay and leaderboard consume them rather than re-deriving the rules (REQ-007 AC6). `roundComplete()` is now a genuine round-level engine selector.
- **Fail-closed likes store** — memory commits only **after** a successful disk write; a write failure returns a bounded JSON **503** (REQ-108).
- **Security hardening** — an explicit `TRUST_PROXY` setting (safe by default), a Dockerfile that **provisions and chowns `/data`**, and a coarse request bucket consumed **before** validation so the 400 path is rate-limited.

### Bug Fixes
- **Round-sumup severe defect** (`TASK-068`, REQ-007 AC9) — the round-points sumup after a trick applied the +10 bonus on any trick; it now applies the bonus **only to a scored round** (`roundResults.scored`), and the round boundary resolves the **displayed** round so a completed round's sumup is never rendered as an in-progress, empty one.
- **Duplicate "How to play" control** (`TASK-066`, REQ-008 AC8) — removed the duplicate control in the bidding phase.

## Breaking Changes

_None — this is a non-breaking minor release._

| Change | Migration Steps |
|--------|-----------------|
| —      | —               |

## Quality Summary

| Metric               | Value     |
|----------------------|-----------|
| Test coverage        | ~96% (lines; floor 60%) |
| Tests passed         | **541 / 541** (78 files) — typecheck 0, build 0, check-docs 0 |
| Review findings open | **0** (8 HIGH, 21 MEDIUM, 13 LOW raised by 7 perspectives + the devil's advocate; all HIGH + MEDIUM resolved, LOWs fixed or accepted) |
| Health score         | **8.6 / 10** |
| Security findings    | design pass 1 HIGH/6 MED/3 LOW resolved; the DA found 2 real defects (likes store fail-closed, XFF trust-proxy) — both fixed |

## Known Issues

| Issue | Severity | Workaround |
|-------|----------|------------|
| **Live browser verification (OQ-009)** — the online two-client flow and the jsdom-invisible layout remain unverified in a real browser (`testing.visual.enabled: false`, Playwright off). The served-build smoke (TST-131, 22 checks, `npm run smoke:served`) closes the served-build half. | Medium | Verify interactively against the deployed URL; OQ-009 kept `pending` for the browser half. |
| **Likes are ephemeral per container** — no persistent volume is declared; entries are lost on redeploy (REQ-021 AC2 amended; DEC-045 / OQ-008). *(A persistent volume can be declared at deploy if wanted.)* | Low | Accept as scope; mount a volume at `/data` to make them durable. |
| **Online "New match" returns to the lobby** — there is no server-side fresh-room endpoint, so a confirmed New-match returns the player to the lobby (documented in code). | Low | Use the lobby to start a fresh room. |
| **`TRUST_PROXY` must be set behind a proxy** — the deployment must set `TRUST_PROXY=1` behind Traefik/Coolify, else per-IP buckets collapse to one; the default (`false`) ignores `X-Forwarded-For`. | Low | Set `TRUST_PROXY=1` in the deploy environment. |
| **`readLikes()` seam, LikesDialog double round-trip, deprecated `clip` (RVW-1024/1026/1032)** — accepted LOWs recorded in the sprint review. | Low | None needed. |

## Dependencies

| Dependency | Version | Change |
|------------|---------|--------|
| —          | —       | No new runtime dependency this sprint |

## Installation / Upgrade

```bash
git pull origin main
npm ci
npm run build
npm start          # serves the built app + /api/likes
```

Behind a reverse proxy, set `TRUST_PROXY=1` so the per-IP rate limits key on the real client IP.

## Contributors

- User (product owner — ad-hoc task directives, review/fix scope decisions)
- GSE-One agent (requirements, design, production, review orchestration) + isolated sub-agents (production, 6 review perspectives, devil's advocate, fix)

## Sprint History

| Sprint | Goal | Items Completed |
|--------|------|-----------------|
| 6 | Online multiplayer (lobby, rooms, projection) | — |
| 7 | Online gameplay + UX | — |
| 8 | UX polish + online parity (v0.8.0) | 10 |
| **9** | **"Leave a like" guestbook + lean UI + online parity (v0.9.0)** | **12** |

## Notes

- The **full wish** for the likes feature (a free-text comment up to 500 chars, a 0–5 star rating, a confirm step, a separate Likes list, and sorting the LLM option to the bottom) is deferred to `docs/ideas.md` under "Maybe — later versions".
- Next: `/gse:compound` (capitalize learnings; prepare the next sprint's starting files) then `/gse:integrate`.
