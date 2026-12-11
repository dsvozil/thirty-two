# Ideas for later sprints

A plain-language companion to the backlog pool (`.gse/backlog.yaml` is the authoritative work list; this file is for reading). Parked ideas, newest deferrals first.

## Next up

- **Deploy to the course server** — `TASK-006`. The static build + `Dockerfile` + deploy via Coolify to the Hetzner/course server (port 3000, health `/`). **Deferred from Sprint 3** on 2026-12-10 to keep the budget at 4; Sprint 3 delivers the playable page + its feature doc instead. Sprint 3's goal was originally "page + deploy + docs"; the deploy moves here.

## Later features

- **Round prediction** — `TASK-007`. Before each round, each player predicts how many tricks they will win.
- **Configurable round count** — `TASK-008`. Make `ROUNDS` settable (3 today; 5 is the deck's maximum) plus other round-related features.
- **Player display names** — `TASK-011`. Let a player choose a display name shown in the UI, while the engine keeps its internal alias (`Player1`/`Player2`, DEC-009).
- **Bot difficulty levels** — `TASK-015`. The harder bot also subtracts the cards already played from the unseen set before averaging (the refinement marked in REQ-006).
- **LLM opponent** — `TASK-009`. A smarter opponent reached with a key the player types in (never stored server-side). **Last sprint**; that sprint needs a dedicated key-handling security review (OQ-003).

## Maybe — later versions

- **Likes / guestbook — the FULL wish (deferred 2026-12-11, "maybe").** On the main menu: **sort the LLM option to the bottom**; add a **"Leave a like"** button opening a mask asking for a **name**, an **optional comment (500 chars, default "I like it")**, and an **optional 0–5 star rating (star icons; none chosen → store a heart)**; a **confirmation** step before storing; store on the **server's persistent drive**; and a **separate "Likes" button** showing the **last 5** messages. Only the **reduced** "Leave a like" (name + 1–3 hearts + date; keep the last 60; show the last 10 in the same mask) is realised now.

## Cleanup / upkeep

- **Clear the 16 sprint-1 LOW review findings** — `TASK-012`.
- **Clear the 3 sprint-2 LOW findings; refresh REQ-102's coverage trace** — `TASK-016`.
- **`scoreMatch` cross-check** — `TASK-013`. Reject (or recompute) a `Round` whose `winner` contradicts its tricks.
- **Backlog compaction** — `backlog.yaml` is ~570 lines; move delivered TASKs to `backlog-archive.yaml` when convenient.

_Last updated: 2026-12-10._
