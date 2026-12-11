---
gse:
  type: test
  sprint: 6
  branch: gse/sprint-06/integration
  carried_from: 5
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027, TASK-029, TASK-030]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-101, REQ-102, REQ-103, REQ-104, REQ-105]
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 6

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 5. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two sections carried over sprint to sprint), carried from `docs/sprints/sprint-05/test-strategy.md` (`carried_from: 5`). **No TST definitions are carried** — they stay in the sprint where they were written; the next `/gse:tests` adds the sprint-6 TSTs. TST ids are project-unique and never reused.

## Test Strategy

- **Domain:** web
- **Pyramid target (carried from sprint 5):** Unit ~45% / Integration (engine + UI) ~40% / Policy ~15% — the unit tier grew in sprint 5 because the rules revision was dominated by pure-engine changes (the rank deck, the N-player engine, bidding, points) that are unit-tested directly; the UI adds **bidding/table/panel** component tests. Browser **E2E stays deferred** (Playwright off — DEC-018); the UI is exercised by **Testing Library (jsdom)**.
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102) and `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114). Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, **101,102,103,104,105**.
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018).
- **Rationale:** (1) the rules revision rewrote the **engine core** (rank 7..14, DEC-027; N players, DEC-028; bidding + points, DEC-029), so the **unit tier proves the rules** — deck, deal, trick, rotation, bidding order + the no-total-hits boundary, and the points chain; (2) the UI gained a **bidding step**, a **cleared table + history panel** and a **points panel**, covered by the integration tier — the view proves **wiring, not rules** (REQ-007 AC6); (3) REQ-102 (**Must**) names the prediction and multi-player rules, so each new rule gets a unit test; (4) REQ-103 (**Must**) extends to the new controls (bid buttons, disclosure, selectors) and the **bidding step's** focus semantics (RVW-406); (5) the help refresh (REQ-009) is validated by its rendered text.
- **Alternative considered:** add a **Playwright** browser suite now that matches can have **2–5 players** and the table reflows (RVW-405). *Now* — still declined: still **no routing** (`App` holds one state value); jsdom component tests exercise the flows, and Playwright adds CI/lint cost for little coverage. *3 months* — if real routing appears, or if the 5-player reflow needs real viewport measurement, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library; Playwright still deferred (DEC-018).
- **Revisit when:** real routing/URLs appear; the app gains a server-side feature; a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021).

_Review passes (carried): the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (domain `web`, sprint complexity < 15, no `--review-strategy`). The **TST-spec review pass** is **skipped** — fewer than 20 new TSTs and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`._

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
| bidding/table fixtures | a mid-bidding session + a scored round for the panel tests | inline in the test |


## Test Definitions (Sprint 6 — the online epic)

### TST-079 — create + join a room seats both players (REQ-016 AC1)
- **Validates:** REQ-016 · **Level:** integration (server) — `POST /api/online/rooms` → a code; a second client joins by code; both get a seat.

### TST-080 — an intent relays to the other client (REQ-016 AC2)
- **Validates:** REQ-016 · **Level:** integration (server) — a play/bid POST appears on the opponent's SSE stream within the bound.

### TST-081 — a disconnect holds and a reconnect resumes the state (REQ-016 AC3, REQ-106)
- **Validates:** REQ-016, REQ-106 · **Level:** integration (server) — drop the SSE, rejoin with the token → the same state.

### TST-082 — the opponent's hand never crosses the wire (REQ-016 AC5)
- **Validates:** REQ-016 · **Level:** integration (server) + policy — the pushed projection for player X contains X's hand, never Y's; assert no Y card id in X's payload.

### TST-083 — the menu offers a separate "Play online" mode (REQ-017)
- **Validates:** REQ-017 · **Level:** integration (UI) — a control named "Play online" beside "Start match"; activating it opens the lobby; the local mode is unaffected.

### TST-084 — the match state is persisted server-side (REQ-106)
- **Validates:** REQ-106 · **Level:** integration (server) — after an intent, the room row holds the updated state; a fresh process read recovers it.

### TST-085 — online intents are validated through the engine (policy)
- **Validates:** REQ-016 · **Level:** policy — `server/online/` imports the rules only from `src/game/`; no `compareCards`/`legalBids`/`scoreRound` reimplementation server-side; all SQL uses bound parameters.
