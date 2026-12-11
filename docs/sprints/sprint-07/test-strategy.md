---
gse:
  type: test
  sprint: 7
  branch: gse/sprint-07/integration
  carried_from: 6
  traces:
    derives_from: [TASK-037, TASK-028, TASK-038, TASK-039]
    implements: [REQ-016, REQ-017, REQ-106, REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-101, REQ-102, REQ-103, REQ-104, REQ-105]
    decided_by: [DEC-018, DEC-032, DEC-033]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 7

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 6. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two sections carried over sprint to sprint), carried from `docs/sprints/sprint-06/test-strategy.md` (`carried_from: 6`). **No TST definitions are carried** — they stay in the sprint where they were written; the next `/gse:tests` adds the sprint-7 TSTs. TST ids are project-unique and never reused; **TST references use H3 headings** (`### TST-NNN`, not H4 — the sprint-5 format lesson, so the deterministic audit's parser sees the links).

## Test Strategy

- **Domain:** web + api (the sprint-6 online layer adds a **server** tier; before it the domain was `web` only).
- **Pyramid target (updated at sprint 6):** Unit ~40% / Integration ~45% / Policy ~15% — the **integration tier grew** in sprint 6 because the online mode is exercised at the **server** seam (create/join a room, relay an intent, hold/reconnect, persist, and prove no hidden state crosses the wire — TST-079..087) alongside the existing engine + UI integration tests; the unit tier still proves the **rules**, the integration tier proves **wiring, not rules** (REQ-007 AC6 / TST-085). Browser **E2E stays deferred** (Playwright off — DEC-018); the UI is exercised by **Testing Library (jsdom)** and the server by **supertest**.
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), **and `server/online/**`** (extended at sprint 6). Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, 016, 101, 102, 103, 104, 105, 106.
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018/033).
- **Rationale:** (1) the rules core (rank deck 7..14, N players, bidding + points) remains **unit**-tested — the engine is the single source of truth and runs both client- and server-side; (2) sprint 6 added a **server-authoritative** layer, so the **integration tier** proves the transport, the **per-player projection** (no opponent hand — TST-082), the **hold/reconnect window** (TST-081/087) and the **persistence** (TST-084) — the security invariant is verified, not asserted; (3) REQ-102 (**Must**) extends to every rule, and REQ-016/106 (**Must**) are new; (4) REQ-103 (**Must**) still covers every screen's controls; (5) **policy** tests enforce the structural rules — no rule re-implementation in the online layer (TST-085, with a vacuous-scan guard), no network module in `src/` beyond the listed online client (TST-057, scoped at sprint 6).
- **Alternative considered:** add a **Playwright** browser suite now that the app has an online mode spanning two clients (RVW-405 / sprint-5 strategy). *Now* — still declined: the online flow is exercised at the **server** seam with supertest + the UI with jsdom, and Playwright adds CI/lint cost for little coverage on a course project. *3 months* — if a real browser-based two-client flow needs end-to-end proof, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + supertest; Playwright still deferred (DEC-018).
- **Revisit when:** the online mode gains a browser-level two-client flow worth E2E; a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021).

_Review passes (carried): the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (sprint complexity < 15, no `--review-strategy`). The **TST-spec review pass** is **skipped** — fewer than 20 new TSTs and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`._

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation (2–5 players) | TST-062 invariants | generated in-test |
| worked trick sequences | TST-063 trick resolution over 2–5 cards | inline in the test |
| bid sequences | TST-066 no-total-hits, incl. the r = 1 boundary | inline in the test |
| scoring fixtures | TST-067 hit/miss + the points tie-break chain | inline in the test |
| bot role samples | TST-068/069 worked cards + bids (both policies) | inline in the test |
| fixture deals (N seats) | deterministic hands for the UI tests (1–5 seats) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (incl. the new controls) | `src/theme.ts` |
| **room fixtures + a two-client harness** | **sprint 6** — create/join, relay, hold/reconnect, persist, and the leak check (TST-079..087) | inline in the online server tests |
| **an in-memory store seam** | **sprint 6** — online tests avoid the real `data/online.db` (a test-only in-memory store) | `server/online/db.ts` seam |

> No TST definitions are carried in this seeded file. The sprint-6 TSTs (TST-079..087) live in `docs/sprints/sprint-06/test-strategy.md` and their implementations in `tests/online/**` + `tests/play/menu-main-return.test.tsx`; the next `/gse:tests` adds the sprint-7 TSTs starting at **TST-088**.

## Test Definitions (Sprint 7 — the final sprint)

### TST-088 — the play page has no horizontal scroll at phone width (REQ-018)

- **Validates:** REQ-018
- **Level:** integration (jsdom) — the layout wraps/stacks; no inline width/min-width >480px; controls keep >=44px.
### TST-089 — an LLM key is never persisted, logged, or proxied (REQ-107)

- **Validates:** REQ-107
- **Level:** policy — no storage/log/URL sink for the key; no project-server proxy (live: the typed key is absent from text/markup/URL/storage).
### TST-090 — the LLM adapter falls back to the rule-based bot on any failure (REQ-019)

- **Validates:** REQ-019
- **Level:** unit — no key / network error / non-2xx / unparsable / out-of-hand all delegate to `decideCard`; the prompt carries public info only.
### TST-091 — round 1 shows the left neighbour's hand; rounds 2-3 your own (REQ-020)

- **Validates:** REQ-020
- **Level:** integration + engine — `visibleHandFor` returns the next seat in round 1 only; the player still plays from their own hand.
### TST-092 — the pyramid round sequence + per-round distinctness (REQ-001)

- **Validates:** REQ-001
- **Level:** unit — `M = min(8, floor(32/players))`; rounds `1..M,M..1` (peak twice), count `2*M`; each round deals r distinct cards per seat from the reshuffled deck.
### TST-093 — the coverage floor holds (REQ-102)

- **Validates:** REQ-102
- **Level:** policy — the coverage report meets the >=60% floor for every named surface (src/game, src/play, src/App, server/online).
### TST-094 — check-docs.mjs detects a seeded violation (the checker self-test)

- **Validates:** REQ-102
- **Level:** policy — seeds an H4 TST heading and a missing-tested_by REQ in a temp tree; asserts both are caught (proving the checker reads data).
