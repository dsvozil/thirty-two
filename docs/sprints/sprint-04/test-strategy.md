---
gse:
  type: test
  sprint: 4
  branch: gse/sprint-04/integration
  carried_from: 3
  traces:
    derives_from: []
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    decided_by: []
  status: seeded
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 4

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/test-strategy.md` (`carried_from: 3`): Test Strategy + Test Data only. `/gse:tests --strategy` (sprint 4) sets `status: draft` and adds this sprint's TST definitions._

## Test Strategy

- **Domain:** web
- **Pyramid target (carried from sprint 3):** Unit ~45% / Integration (UI + engine) ~35% / Policy ~10% / Visual (manual) ~5% — the carried **unit-heavy** shape (≈96% in sprints 1–2, pure engine) deliberately shifts with the **UI layer** (sprint 3). Browser **E2E stays deferred** (Playwright off — `testing.visual.enabled: false`, DEC-018); the UI is exercised by **Testing Library (jsdom) component tests**, classified as integration.
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`), scoped to `src/game/**` **including `src/game/session.ts`** (REQ-102); the UI modules (`src/play/**`, `src/App.tsx`, `src/theme.ts`) are measured with a modest floor (RVW-114). Every **must**-priority REQ (REQ-001..007, 101, 102, 103) has at least one passing test.
- **Framework:** Vitest + **@testing-library/react** (jsdom) — both already dev-dependencies (DEC-018; **no new dependency**).
- **Rationale:** (1) the project now has a UI layer, so the pyramid has an integration tier (the page wired to the pure `src/game/` engine and the `session.ts` state machine, DES-005); (2) the engine and bot remain unit-tested underneath — the UI layer proves **wiring, not rules** (REQ-007 AC5); (3) REQ-103 (WCAG 2.1 AA, **Must**) is verified by an in-repo contrast unit test and keyboard tests, and the one thing jsdom cannot see — **focus visibility** — is recorded as a **manual** check (DES-006); (4) an import-graph **policy** test (REQ-007 AC5) and the TST-018 boundary scan keep the framework-free boundary enforced structurally. The random rules stay tested through the injected seedable RNG (DEC-002).
- **Alternative considered:** require **browser E2E (Playwright)** as the primary UI proof. *Now* — deferred (zero-new-technology + budget, DEC-018); the UI is proven by jsdom component tests against the real engine, enough for a single-screen game. *3 months* — if the UI grows (menu, help, settings — TASK-020/021), a Playwright smoke suite becomes worth the dependency. *1 year* — a browser suite would be the regression net, at a maintenance cost. Chosen instead: Testing Library component tests now; Playwright revisited when the UI grows.
- **Revisit when:** the UI gains a second screen (menu/help) or is deployed for real (TASK-006); a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration on demand.

_Review passes: the **Strategy review pass** (spec §6.5) is skipped unless an auto-trigger fires (domain `web`, sprint budget small, no `--review-strategy`). The **TST-spec review pass** is skipped unless TST count reaches 20 or a `quality_gap` TST appears. Both can be forced with `--review-strategy` / `--review-specs`._

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
| bot role samples | TST-020..023 worked cards | inline in the test |
| **fixture deals** | deterministic hands for the UI tests (e.g. player `[7♥, 2♣]`, bot cannot beat 7; a falsifiable round-2 fixture with the bot holding ≥ 2 cards) | inline in the test |
| **seeded session RNG** | deterministic `startMatch` deals and leaders | inline in the test |
| **declared colour-token pairs** | the REQ-103 contrast test (text pairs; card-border on page bg **and** table surface; selection cue) | `src/theme.ts` |
