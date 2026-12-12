---
gse:
  type: test
  sprint: 10
  branch: gse/sprint-10/integration
  carried_from: 9
  traces:
    derives_from: [PLN-009]
    implements: []
    decided_by: [DEC-018, DEC-045, DEC-046, DEC-047, DEC-049]
  status: seeded
  created: "2026-12-12"
  updated: "2026-12-12"
---

# Test Definitions — Sprint 10

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the
> close of sprint 9. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two
> sections carried over sprint to sprint), carried from `docs/sprints/sprint-09/test-strategy.md`
> (`carried_from: 9`) and updated to the **v0.9.0** state. **No TST definitions are carried** — they
> stay in the sprint where they were written; **Sprint 9 ran `/gse:tests`**: it added
> **TST-115..TST-125** (the "Leave a like" feature + the public-endpoint security) and, at
> TASK-074, **TST-126..TST-131** (the deferred UI acceptance tests, the online-parity test and the
> served-build smoke). TST ids are project-unique and never reused; **TST references use H3 headings**
> (`### TST-NNN`, not H4 — the sprint-5 format lesson, so the deterministic audit's parser sees the
> links). The sprint-9 TSTs live in `docs/sprints/sprint-09/test-strategy.md`.

## Test Strategy

- **Domain:** web + api (the online layer adds a **server** tier, and sprint 9 adds the **likes** server tier). The UI is exercised by **Testing Library (jsdom)**; the server by **supertest**.
- **Pyramid target:** Unit ~40% / Integration ~45% / Policy ~15% — the unit tier proves the **rules** (`src/game/` — deck, N-player engine, prediction, points, the **pyramid round sequence**, the bot's card and bid policies), the integration tier proves **wiring, not rules** (the UI ↔ session; the online server seam; the **LLM adapter's fallback**; the **likes endpoint + overlay**), and the policy tier enforces the **structural rules** (no rule re-implementation in the online layer — TST-085; no network module in `src/` beyond the listed exceptions — TST-057/DEC-032 + `src/game/llm.ts` + `src/likes/client.ts`; the LLM key is never persisted/logged/proxied — TST-089). Browser **E2E stays deferred** (Playwright off — DEC-018), with a **served-build smoke** (TST-131) as the closest substitute.
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), `server/online/**` and `server/likes/**` + `src/likes/**`. Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, 016, 018, 019, 101, 102, 103, 104, 105, 106, 107, **108**, and REQ-021 (approved/Must).
- **Sprint 9 changes:** REQ-021 + REQ-108 (the "Leave a like" guestbook + the public write endpoint), REQ-007 (the bid/tricks pane every round — AC11), REQ-008 (the menu's "Leave a like" control), REQ-013/REQ-014 (the lean leaderboard), REQ-016 (online parity — made **structural** by the shared `BoardChrome`/`phrases.ts`), **11 TSTs (TST-115..TST-125)** at TESTS + **6 more (TST-126..TST-131)** at TASK-074. The four DEC-047 UI tasks (TASK-071/072/073/075) shipped with tests **deferred to TASK-074**; TASK-076/077 shipped **without** the suite (DEC-049) and were backfilled at FIX. The pyramid is unchanged (Unit ~40 / Integration ~45 / Policy ~15). The sprint-9 lesson: **a structural parity test (TST-130) passed while parity was broken** — the DA falsified the claim (RVW-1034); parity is now covered behaviourally (TST-130 made behavioural at FIX).
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018/033).
- **Rationale:** (1) the rules core (rank deck 7..14, N players, bidding + points, the **pyramid rounds** with a per-round reshuffle) is **unit**-tested — the engine is the single source of truth and runs both client- and server-side; (2) the online mode is exercised at the **server seam** (create/join, relay, hold/reconnect, persist, **no hidden state across the wire** — TST-079..087); (3) the **guestbook** is exercised at the server seam (validation, rate limit, size cap, atomic/fail-closed store) + the overlay (jsdom); (4) **policy** tests enforce the structural rules; (5) REQ-103 still covers every screen's controls, and REQ-018 adds the mobile touch-target/opacity targets where decidable in jsdom.
- **Alternative considered:** a **Playwright** browser suite (the app has an online mode spanning two clients, a browser-direct LLM call, a mobile layout and — since sprint 9 — a **real two-client parity claim** falsified by the DA because the tests were structural). *Now* — still declined: the online flow is exercised at the server seam with supertest and the UI with jsdom, and Playwright adds CI/lint cost for a course project; but the sprint-9 review **again exposed the cost** (a **structural** parity test passed while parity was broken). *3 months* — if a **real two-client browser flow** is wanted, revisit (OQ-009's browser half remains open). *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + supertest, **plus a served-build smoke** (TST-131, `npm run smoke:served`).
- **Revisit when:** the online mode needs a browser-level two-client flow; a served-artefact defect (CSP/headers/egress) is found; or a new HIGH quality gap appears.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021) **and** the docs checker, and now also **`npm run smoke:served`** (the served-build smoke, TST-131).
- **Carried gaps (from sprint 9 — to close in a later sprint):**
  - **The browser half of OQ-009** — the lobby seats/bots and a **real two-human match** on two browsers remain unverified end-to-end. Sprint 9's TASK-074 closed the **served-build half** (TST-131: HTTP 200 + the CSP/security headers + the SPA fallback + the asset integrity + the `/api` 404); the **browser two-client step stays deferred** (Playwright off — DEC-018). OQ-009 remains `pending`.
  - **The policy/parity substrate** — the sprint-9 PARITY test (TST-130) was **structural** (roles/names present) and passed while parity was **behaviourally broken**; the DA falsified the claim (RVW-1034/1037/1038). TST-130 was made behavioural at FIX, but the standing lesson is: a **presence** assertion is not a **behaviour** assertion.
  - **jsdom-blind layout** — the remaining layout/visibility properties (phone no-horizontal-scroll, the felt styling) are still not automatable in jsdom; the served-build smoke + a manual/served check remain the only nets.

_Review passes (sprint 9): the **Strategy review pass** (spec §6.5) was **skipped** — no auto-trigger (domain `web` is not in the security-sensitive set; sprint complexity 20 — note the plan's own note that the 4-pt config budget was far exceeded by ad-hoc tasks; no `--review-strategy`). The **TST-spec review pass** was **skipped** — 11 new TSTs (< 20) and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`. **Note:** the sprint touches a **public write endpoint** (the likes API) — the design-time security pass covered it (DES-035/036, DEC-046)._

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader / per-round reshuffle | `tests/` fixtures |
| 1 000-match simulation (2–5 players) | REQ-001 invariants | generated in-test |
| worked trick sequences | trick resolution over 2–5 cards | inline in the test |
| bid sequences | the no-total-hits rule, incl. the r = 1 boundary | inline in the test |
| scoring fixtures | hit/miss + the points tie-break chain | inline in the test |
| bot role samples | worked cards + bids (both policies) | inline in the test |
| pyramid fixtures | `roundCardCounts` per player count (2/3/4 → 16 rounds; 5 → 12), the peak twice, per-round distinctness | inline in the test |
| LLM adapter samples | no key / network error / non-2xx / unparsable / out-of-hand → all fall back to `decideCard`; the prompt carries public info only | inline in the test |
| fixture deals (N seats) | deterministic hands for the UI tests (1–5 seats) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (incl. the new controls + the seat tints + the `seatTextColors` alignment) | `src/theme.ts` |
| room fixtures + a two-client harness | create/join, relay, hold/reconnect, persist, and the leak check | inline in the online server tests |
| an in-memory store seam | the online tests avoid the real `data/online.db` (a test-only in-memory store) | `server/online/db.ts` seam |
| **likes store fixtures** | **sprint 9** — a temp `LIKES_FILE`; missing/truncated/corrupt → `[]`; a write failure → fail-closed (memory not ahead of disk); the last-60 cap; a `<script>`-bearing name | inline in the likes server tests (a temp-dir seam) |
| **rate-limit / XFF fixtures** | **sprint 9** — distinct `X-Forwarded-For` values → independent buckets; the 6th write → 429; an oversized body → 413 | inline in the likes server tests |
| **served-build smoke fixture** | **sprint 9** — the real `dist/client` served through the production express host (22 checks) | `tools/smoke-served-build.mjs` |
