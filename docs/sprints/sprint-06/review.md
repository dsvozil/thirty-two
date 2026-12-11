---
gse:
  type: review
  sprint: 6
  branch: gse/sprint-06/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-037, TASK-028, TASK-038, TASK-039]
    implements: [REQ-016, REQ-017, REQ-106, REQ-008]
    tested_by: []
    decided_by: [DEC-031, DEC-032, DEC-033]
---

# Review — Sprint 6 (the online-multiplayer epic)

**Review execution: isolated** (3 focused perspectives) · diff `3692cbc..926118a` (the epic + the v0.5.1 hotfix).
Perspectives: security-auditor · code-reviewer · devil-advocate (P16).

## Summary

| | |
|---|---|
| Findings (deduplicated) | **1 HIGH · 6 MEDIUM · 6 LOW** |
| **Rejected** | the devil-advocate's "phantom REQ-016/106, DEC-032/033, DES-018/019, TST-079" class (RVW-740/741/742/743) — **disproved by evidence** (below) |
| Security | the design's key invariant (**no hidden state crosses to a client**) holds; parameterised SQL; server-authoritative intents; CSPRNG codes; SHA-256 token hashes. 0 HIGH. |
| Verdict | **1 HIGH + 6 MEDIUM → `fixing`** before DELIVER |

## Rejected finding — the "phantom artefacts" class (RVW-740/741/742/743, and the core of RVW-744)

The DA reported that `REQ-016`/`REQ-106`, `DEC-032`/`DEC-033`, `DES-018`/`DES-019` and `TST-079..085` "do not exist", and that no Sprint-6 was opened. **Disproved directly:**

```
ON main (committed at f32914a / 9437332):        ON the integration worktree (reviewed):
  reqs REQ-016/017/106 .............. 3            reqs REQ-016 .............. 0
  design DES-018..020 ............... 3            design DES-018 ........... 0
  decisions DEC-032/033 ............. 2            decisions DEC-032 ........ 0
  plan PLN-006 sprint 6 active                     plan  PLN-005 (sprint 5, completed)
  git merge-base --is-ancestor f32914a gse/sprint-06/integration → NO
```

The artefacts are real and committed — **on `main`**. The reviewed branch predates them, so its `docs/` and `.gse/` are the **stale seeded copies**. The reviewers read the worktree, saw nothing, and (correctly, from what they could see) inferred fabrication. **The finding is a topology artefact, not a hallucination by the producer.** The DA's underlying point is nonetheless a **real MEDIUM**: *the sprint's REQS/DESIGN/DEC/TST did not travel with the code branch, so design↔code co-review was impossible* → fixed by landing the sprint-6 docs on the integration branch (FIX).

## HIGH

### RVW-700 / RVW-721 / RVW-746 [HIGH] — REQ-106's promised "bounded window" is not implemented (`deleteRoom` is dead code)

- **perspectives:** code-reviewer · security-auditor · devil-advocate
- **location:** `server/online/room.ts` (no TTL/GC); `server/online/db.ts:102` (`deleteRoom` never called)
- **finding:** REQ-016 AC3 + REQ-106 (both Must) promise the match state is held "for a bounded window". Nothing expires: rooms are written and **never removed** — unbounded SQLite growth (a DoS surface) and a *Must* requirement unmet. TST-081 proves persistence, not a hold.
- **suggestion:** implement the window — an `updatedAt`-based sweep invoking `deleteRoom` (a documented TTL), plus a test that a stale room is reclaimed; extend the coverage floor to `server/online/**`.

## MEDIUM

- **RVW-703 / RVW-722 / RVW-748 [MED]** — **no DoS bounds**: `POST /rooms` is unauthenticated and unthrottled; `/events` accepts unlimited SSE streams (each holds a heartbeat + a listener). *(code · security · devil)* → add a room cap, a per-room/per-client SSE cap, and a simple create/join rate limit.
- **RVW-702 / RVW-720 [MED]** — the **bearer token travels in URL query strings** (SSE + reconnect) → log/proxy/history leakage → seat takeover (the token never expires). *(code · security)* → a short-lived single-use stream ticket, or document the trade-off + exclude `/events` from access logs; add `Referrer-Policy: no-referrer`.
- **RVW-701 / RVW-745 [MED]** — **REQ-105's text is now false** ("`src/` contains no `fetch`/`/api/`") — TST-057 was whitelisted for `src/online/client.ts` but REQ-105 wasn't amended/superseded. *(code · devil)* → amend REQ-105 (scope the client-only clause to the local mode) + sync the matrix.
- **RVW-704 / RVW-749 [MED]** — **STACK.md + Dockerfile still assert "no database, no API"** (now false), and `data/online.db` lives **inside the image, non-volumed** → rooms vanish on redeploy. *(code · devil)* → update both; declare the DB ephemeral or add a volume.
- **RVW-705 [MED]** — `src/online/protocol.ts` **hand-mirrors** the server projection; drift is invisible to the suite. *(code)* → a shared type or a `satisfies` contract test.
- **RVW-706 [MED]** — **single-process fan-out** is an undocumented assumption (in-memory listener map; a second process would serve stale streams). *(code)* → state the invariant in DESIGN.
- **Topology (this review's rejected finding)** — the sprint-6 `reqs/design/test-strategy` + `.gse/plan.yaml`/`decisions.md` were **not on the integration branch**. *(DA)* → land them (FIX).

## LOW

- **RVW-707 / RVW-751** — `advanceBots` silently truncates at the 1000-step guard (a masked failure). *(code · devil)*
- **RVW-708** — `load()` structural validation is shallow (JSON-parses ⇒ accepted). *(code)*
- **RVW-709 / RVW-752** — the room-code regex admits `I`/`O` (the generator excludes them); lengths 4–32 vs 8. *(code · devil)*
- **RVW-710** — the online view derives "bidding" from `legalBids.length` — could enable play during bidding if that list were ever empty. *(code)* → gate on the pushed `phase`.
- **RVW-711** — `project()` re-loads and re-parses the whole room per subscriber. *(code)*
- **RVW-723 / RVW-724 / RVW-725** — no Origin/CSRF on create/join; private projections lack `no-store`; missing CSP/frame-ancestors/HSTS/Referrer-Policy. *(security)*
- **RVW-747** — `node:sqlite` (experimental) on a **floating `node:22-alpine`**; the ≥22.13 lower bound is unverified. *(devil)* → pin the image by digest + a build-time smoke check.
- **RVW-750** — the v0.5.1 REQ-008 hotfix rides the sprint-6 branch (scope note; it has its own TASK-039). *(devil)*

## AI Integrity Findings (P16)

`[AI-INTEGRITY]`: **RVW-700/721/746** (HIGH), **RVW-703/722/748**, **RVW-701/745**, **RVW-704/749**, **RVW-705/706** (MEDIUM), the LOWs above — plus the **rejected** phantom class (a topology artefact).

**The DA's positive verifications (on record):** 220/220 tests, typecheck 0, build 0 — re-run; the **production** `dist/server` serves `/` (200) + the online API + a 404 for unknown `/api`; the `src/game` change is **import-specifier only** (no logic); the projection is **leak-free** (no opponent card path through create/join/poll/SSE); TST-082 has a non-vacuity guard (credited — **no** "names-a-thing-it-does-not-verify" recurrence in the online tests).

**The meta-answer:** the DA's "the whole provenance chain was fabricated" is **refuted** — the chain exists (`f32914a`). What is true is subtler and is the real lesson: **a code branch that does not carry its own requirements reads as if the requirements were invented.** The fix is the landing (FIX), not re-authoring.

## Next step

`/gse:fix` — **RVW-700/746** (the TTL/GC window) → **RVW-703/702** (DoS caps + token) → **RVW-701/704** (REQ-105 amend + STACK/Dockerfile) → **RVW-705/706** (shared types + the single-process note) → land the sprint-6 docs on the integration → the LOWs. Then DELIVER (v0.6.0). The LOWs not fixed ship as **TASK-040** (online hardening) in the pool.
