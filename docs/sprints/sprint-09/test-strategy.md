---
gse:
  type: test
  sprint: 9
  branch: gse/sprint-09/integration
  carried_from: 8
  status: seeded
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 9

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 8. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two sections carried over sprint to sprint), carried from `docs/sprints/sprint-08/test-strategy.md` (`carried_from: 8`). **No TST definitions are carried** — they stay in the sprint where they were written; the next `/gse:tests` adds the sprint-9 TSTs. TST ids are project-unique and never reused; **TST references use H3 headings** (`### TST-NNN`, not H4 — the sprint-5 format lesson, so the deterministic audit's parser sees the links). The sprint-8 TSTs (TST-097..TST-114) live in `docs/sprints/sprint-08/test-strategy.md`.

## Test Strategy

- **Domain:** web + api (the online layer adds a **server** tier). The UI is exercised by **Testing Library (jsdom)**; the server by **supertest**.
- **Pyramid target:** Unit ~40% / Integration ~45% / Policy ~15% — the unit tier proves the **rules** (`src/game/` — deck, N-player engine, prediction, points, the **pyramid round sequence**, the bot's card and bid policies), the integration tier proves **wiring, not rules** (the UI ↔ session; the online server seam; the **LLM adapter's fallback**), and the policy tier enforces the **structural rules** (no rule re-implementation in the online layer — TST-085 with a vacuous-scan guard; no network module in `src/` beyond the two listed — TST-057/DEC-032 + `src/game/llm.ts`; the LLM key is never persisted/logged/proxied — TST-089). Browser **E2E stays deferred** (Playwright off — DEC-018).
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), and `server/online/**`. Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, 016, **018, 019**, 101, 102, 103, 104, 105, 106, **107**.
- **Sprint 8 changes:** REQ-007 (trick-result overlay + compact blind pane), REQ-008 (in-match help control), REQ-009 + REQ-010 (the **bid-vs-max indicator** and its help text), REQ-013 (history newest-first/scroll), REQ-014 (seat-coloured points + the **seat-identity invariant**, DES-026), REQ-016 (online view parity), REQ-020 (the blind rule extended to the final round, all opponents' hands). **18 new TSTs (TST-097..TST-114)**; the blind-reveal×online safety is a **policy** test (TST-112, DES-030/DEC-041), and the seat-identity invariant a policy test (TST-105). The pyramid is unchanged (Unit ~40 / Integration ~45 / Policy ~15). The five layout/visibility items the UX pass fixed stay **jsdom-blind** — see the carried gaps (OQ-009 / the served-build smoke).
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018/033).
- **Rationale:** (1) the rules core (rank deck 7..14, N players, bidding + points, the **pyramid rounds** with a per-round reshuffle) is **unit**-tested — the engine is the single source of truth and runs both client- and server-side; (2) the online mode is exercised at the **server seam** (create/join, relay, hold/reconnect, persist, **no hidden state across the wire** — TST-079..087); (3) the sprint-7 surface is covered where it is decidable — the **LLM key handling** (policy, TST-089), the **fallback** (unit, TST-090), the **blind round 1** (TST-091) and the **pyramid math** (unit, TST-092); (4) **policy** tests enforce the structural rules; (5) REQ-103 still covers every screen's controls, and REQ-018 adds the mobile touch-target/opacity targets where decidable in jsdom.
- **Alternative considered:** a **Playwright** browser suite (now that the app has an online mode spanning two clients, plus a browser-direct LLM call and a mobile layout). *Now* — still declined: the online flow is exercised at the server seam with supertest and the UI with jsdom, and Playwright adds CI/lint cost for a course project; **but the sprint-7 review exposed the cost of this deferral** (jsdom enforces no CSP and models no egress, so a served-artefact defect was invisible — see the carried gaps below). *3 months* — if a **served-build smoke** or a browser-level two-client flow is wanted, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + supertest, **plus a proposed served-build smoke** (carried gap).
- **Revisit when:** the online mode needs a browser-level two-client flow; a served-artefact defect (CSP/headers/egress) is found; or a new HIGH quality gap appears.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021) **and** (sprint-7 lesson) **runs the docs checker** and a proposed **served-build smoke**.
- **Carried gaps (from sprint 7 — to close in a later sprint):**
  - **The LLM provider CORS** — the browser-direct call may be blocked by the provider's CORS regardless of the CSP; there is **no test that the call actually succeeds live** (the fallback makes a block silent). Needs a **live verification** or a proxy decision (open-questions.md OQ-007).
  - **The online live verification** — the lobby seats/bots and a **real two-human match** on two browsers are unverified end-to-end (supertest exercises the server seam, not the browser) (open-questions.md OQ-009).
  - **The suite is not the deployment** — jsdom enforces no CSP and models no network egress, so "green" did not prove the deployed app worked (the sprint-7 composition defect). A **served-build smoke** (the built, served, header-bearing artefact) is proposed (sprint-7 compound, Theme C).
  - **The mobile AC1 ("no horizontal scroll") is not automatable in jsdom** (no layout) — kept as a **manual/served check** (RVW-805).

_Review passes (sprint 8): the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (domain `web` is not in the security-sensitive set; sprint complexity 12 < 15; no `--review-strategy`). The **TST-spec review pass** is **skipped** — 16 new TSTs (< 20) and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`. **Note:** the sprint touches security-sensitive surfaces (the blind reveal × the online hidden state; the LLM prompt path) — the design-time security pass already covered them (DES-030/031, DEC-041/042); a forced strategy review remains available._

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader / per-round reshuffle | `tests/` fixtures |
| 1 000-match simulation (2–5 players) | REQ-001 invariants | generated in-test |
| worked trick sequences | trick resolution over 2–5 cards | inline in the test |
| bid sequences | the no-total-hits rule, incl. the r = 1 boundary | inline in the test |
| scoring fixtures | hit/miss + the points tie-break chain | inline in the test |
| bot role samples | worked cards + bids (both policies) | inline in the test |
| **pyramid fixtures** | **sprint 7** — `roundCardCounts` per player count (2/3/4 → 16 rounds; 5 → 12), the peak twice, per-round distinctness | inline in the test |
| **LLM adapter samples** | **sprint 7** — no key / network error / non-2xx / unparsable / out-of-hand → all fall back to `decideCard`; the prompt carries public info only | inline in the test |
| fixture deals (N seats) | deterministic hands for the UI tests (1–5 seats) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (incl. the new controls + the green winner marker + its non-colour cue) | `src/theme.ts` |
| room fixtures + a two-client harness | create/join, relay, hold/reconnect, persist, and the leak check | inline in the online server tests |
| an in-memory store seam | the online tests avoid the real `data/online.db` (a test-only in-memory store) | `server/online/db.ts` seam |

