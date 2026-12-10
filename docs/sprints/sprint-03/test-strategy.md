---
gse:
  type: test
  sprint: 3
  branch: gse/sprint-03/integration
  carried_from: 2
  traces:
    derives_from: []
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    decided_by: []
  status: seeded
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 3

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/test-strategy.md` (`carried_from: 2`): Test Strategy + Test Data only. The first activity that edits this file sets `status: draft`._

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 65% / Integration 15% / E2E 15% / Policy 5% _(target — sprint 3 introduces the UI (play page, TASK-005), so the first E2E tests arrive; the achieved sprint-1/2 shape was unit-dominant ≈ 96 % because both sprints were pure engine work)_
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`); every REQ-001..006 acceptance criterion covered
- **Framework:** Vitest _(plus Testing Library for the sprint-3 UI; Playwright is the candidate for the first E2E tests if `testing.visual.enabled` is turned on)_
- **Rationale:** (1) sprints 1–2 were a **pure rules module + bot** — nearly all behaviour is unit-testable, so unit dominated; (2) the two **quality gaps** (REQ-101 timing/no-network, REQ-102 coverage floor) are now measured and held; (3) all must-priority REQs (REQ-001..006) carry Given/When/Then, so each criterion maps to a direct validation test; (4) the play page (TASK-005) follows the sprint-1 scaffold and adds the first UI/E2E layer. The random rules (shuffle, first leader) are tested through the **injected seedable RNG** (DEC-002), keeping them deterministic.
- **Alternative considered:** UI-driven end-to-end testing of the whole game as the *primary* layer. *Now* — a real E2E layer is added in sprint 3, but the pure engine + bot remain unit-tested underneath (the E2E layer proves wiring, not rules); *3 months* — the unit core keeps the fast signal while E2E covers the integration; *1 year* — E2E alone would be slow and brittle. Chosen instead: unit-test the pure engine and the bot (as in sprints 1–2), and add E2E when the play page arrives.
- **Revisit when:** the LLM opponent (last sprint) is added, a security-sensitive module appears (the client-side API key), or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration/E2E on demand.

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
| bot role samples | TST-020..023 worked cards | inline in the test |
