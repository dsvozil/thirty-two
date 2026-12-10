---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  carried_from: 1
  traces:
    derives_from: []
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    decided_by: []
  status: seeded
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 2

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-01/test-strategy.md` (`carried_from: 1`): Test Strategy + Test Data only. The first activity that edits this file sets `status: draft`._

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 75% / Integration 10% / E2E 10% / Policy 5% _(target — sprint 2 introduces the UI and the first E2E tests; the achieved sprint-1 shape was unit-dominant, unit ≈ 96 %)_
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`); every REQ-001..005 acceptance criterion covered
- **Framework:** Vitest _(plus Testing Library for the sprint-2 UI)_
- **Rationale:** (1) sprint 1 was a **pure rules module** — nearly all behaviour is unit-testable, so unit dominated; (2) two **quality gaps** demand measurable tests — REQ-101 (timing, no network) and REQ-102 (coverage floor); (3) all must-priority REQs (REQ-001..005) carry Given/When/Then, so each criterion maps to a direct validation test. The random rules (shuffle, first leader) are tested through the **injected seedable RNG** (DEC-002), keeping them deterministic.
- **Alternative considered:** UI-driven end-to-end testing of the whole game. *Now* — slow and flaky, and the UI did not exist in sprint 1; *3 months* — a large maintenance surface for little extra signal; *1 year* — brittle. Chosen instead: unit-test the pure engine, add E2E when the play page arrives (sprint 2).
- **Revisit when:** the UI (sprint 2) or the bot (sprint 3) is added, a security-sensitive module appears (the LLM key, last sprint), or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration/E2E on demand.

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
