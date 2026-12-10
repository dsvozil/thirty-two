---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  carried_from: 1
  traces:
    derives_from: [TASK-004]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    decided_by: [DEC-013]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 2

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-01/test-strategy.md` (`carried_from: 1`): Test Strategy + Test Data only. The first activity that edits this file sets `status: draft`._

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 75% / Integration 10% / E2E 10% / Policy 5% _(target — sprint 3 introduces the UI and the first E2E tests; the achieved sprint-1 shape was unit-dominant, unit ≈ 96 %)_
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`); every REQ-001..006 acceptance criterion covered
- **Framework:** Vitest _(plus Testing Library for the sprint-3 UI)_
- **Rationale:** (1) sprint 1 was a **pure rules module** — nearly all behaviour is unit-testable, so unit dominated; (2) two **quality gaps** demand measurable tests — REQ-101 (timing, no network) and REQ-102 (coverage floor); (3) all must-priority REQs (REQ-001..005) carry Given/When/Then, so each criterion maps to a direct validation test. The random rules (shuffle, first leader) are tested through the **injected seedable RNG** (DEC-002), keeping them deterministic.
- **Alternative considered:** UI-driven end-to-end testing of the whole game. *Now* — slow and flaky, and the UI does not exist yet; *3 months* — a large maintenance surface for little extra signal; *1 year* — brittle. Chosen instead: unit-test the pure engine and the bot, add E2E when the play page arrives (sprint 3).
- **Revisit when:** the UI (sprint 3) or the LLM opponent (last sprint) is added, a security-sensitive module appears, or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration/E2E on demand.

## Unit Tests

### TST-020 — playing second: the lowest card that beats the played card

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the bot plays second against a played card; **When:** it chooses; **Then:** it returns the **lowest** card (by `compareCards`) whose value beats the played card — e.g. hand `[8♠, 6♥, 2♦]` vs `5♥` → `6♥`.
- **Level:** unit

### TST-021 — playing second: fallback to the lowest card

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the bot plays second and nothing in its hand beats the played card; **When:** it chooses; **Then:** it returns its lowest card.
- **Level:** unit

### TST-022 — leading: the lowest card whose value beats the unseen average

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the bot leads with `{ hand, unseen }`; **When:** it chooses; **Then:** it returns the lowest card whose **value is strictly greater** than `mean(unseen values)` — e.g. hand `[8♠, 2♦, 6♥]`, mean ≈ 4.4 → `6♥`.
- **Level:** unit

### TST-023 — leading: fallback when nothing beats the average

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the bot leads and no card's value strictly exceeds the unseen mean; **When:** it chooses; **Then:** it returns its lowest card.
- **Level:** unit

### TST-024 — legality on random hands

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** many random hands and either role; **When:** the bot chooses; **Then:** the returned card is always **in the bot's hand**.
- **Level:** unit

### TST-025 — public-information-only

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the bot's input is `{ hand, unseen, playedCard? }`; **When:** it chooses; **Then:** the result is a function of those inputs alone — the opponent's hand is never an argument (asserted structurally via the type/arity + a same-unseen / different-opponent-hand invariance).
- **Level:** unit

### TST-026 — empty hand raises `RuleError`

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** an empty hand; **When:** the bot chooses; **Then:** it throws the engine's `RuleError`.
- **Level:** unit

### TST-027 — 10 000 decisions under one second

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts`
- **Given:** the reference environment (the course Node 22 container); **When:** 10 000 decisions run; **Then:** they complete in under 1 second total (a generous loop ceiling; the per-operation bound is REQ-101's 100 ms).
- **Level:** unit

## Integration Tests

### TST-028 — the bot within a full match

- **Validates:** REQ-006, REQ-002, REQ-005
- **Components:** `bot` + `play` + `trick` (`src/game/`)
- **Given:** the bot as the policy for `Player2` in `playMatch`; **When:** a seeded 3-round match runs; **Then:** the bot leads and plays second correctly and a valid `MatchResult` is produced.
- **Level:** integration

## Policy Tests

### TST-029 — the bot performs no network call and imports no model

- **Validates:** REQ-006
- **Enforces:** `src/game/bot.ts` references no `fetch`/`XMLHttpRequest`/`http` and imports no HTTP or model module (local, rule-based) — the TST-018 scan extended to the new file.
- **Source:** REQ-006 AC4, DEC-013
- **Tool:** the existing framework-free static scan
- **Level:** policy

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
