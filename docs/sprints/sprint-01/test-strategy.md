---
gse:
  type: test
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [TASK-001, TASK-002, TASK-003, TASK-010]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    decided_by: [DEC-001, DEC-002, DEC-003]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 1

> TST ids are project-unique and never reused; each TST names the REQ it checks in its `**Validates:**` bullet.
>
> **Implementation status (sprint 1):** implemented — TST-001…016, TST-018, TST-019; **TST-017** implemented during FIX (RVW-025). The pyramid below is the **target**; the achieved sprint-1 shape was unit-dominant (the integration + policy tests were added during REVIEW/FIX).

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 75% / Integration 10% / E2E 10% / Policy 5%
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`); every REQ-001..005 acceptance criterion covered
- **Framework:** Vitest
- **Rationale:** (1) sprint 1 is a **pure rules module** — nearly all behaviour is unit-testable, so unit dominates; (2) two **quality gaps** demand measurable tests — REQ-101 (timing, no network) and REQ-102 (coverage floor); (3) all must-priority REQs (REQ-001..005) carry Given/When/Then, so each criterion maps to a direct validation test. The random rules (shuffle, first leader) are tested through the **injected seedable RNG** (DEC-002), keeping them deterministic.
- **Alternative considered:** UI-driven end-to-end testing of the whole game. *Now* — slow and flaky, and the UI does not exist in sprint 1; *3 months* — a large maintenance surface for little extra signal; *1 year* — brittle. Chosen instead: unit-test the pure engine, add E2E when the play page arrives (sprint 2).
- **Revisit when:** the UI (sprint 2) or the bot (sprint 3) is added, a security-sensitive module appears (the LLM key, last sprint), or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration/E2E on demand.

## Unit Tests

### TST-001 — dealRound deals *r* cards to each player

- **Validates:** REQ-001
- **Component:** `src/game/deck.ts`
- **Given:** a fresh 32-card deck; **When:** `dealRound(deck, r)` for r = 1, 2, 3; **Then:** each hand has exactly *r* cards.
- **Level:** unit

### TST-002 — a full match deals 12 distinct cards

- **Validates:** REQ-001
- **Component:** `src/game/deck.ts`
- **Given:** a shuffled deck; **When:** all three rounds are dealt; **Then:** the 12 dealt cards are distinct (no id twice).
- **Level:** unit

### TST-003 — each player plays 6 distinct cards over a match

- **Validates:** REQ-001
- **Component:** `src/game/match.ts`
- **Given:** a full match played to the end; **When:** it finishes; **Then:** each player has played exactly 6 distinct cards.
- **Level:** unit

### TST-004 — 1000 matches keep the deal invariants

- **Validates:** REQ-001
- **Component:** `src/game/deck.ts`
- **Given:** a seeded RNG; **When:** 1 000 matches are dealt and played; **Then:** every hand size is (*r*, *r*) and no card id repeats within a match.
- **Level:** unit

### TST-005 — value decides the trick

- **Validates:** REQ-002
- **Component:** `src/game/trick.ts`
- **Given:** leader `7♥`, opponent `4♣`; **When:** the trick resolves; **Then:** `7♥` takes it.
- **Level:** unit

### TST-006 — equal values: the higher suit wins, over all suit pairs

- **Validates:** REQ-002
- **Component:** `src/game/trick.ts`
- **Given:** all equal-value card pairs (value 1..8 × suits H,D,S,C); **When:** compared; **Then:** the higher suit wins for every pair (♥<♦<♠<♣). Example: `5♥` vs `5♣` → `5♣`.
- **Level:** unit

### TST-007 — the opponent plays knowing the leader's card; both hands shrink

- **Validates:** REQ-002
- **Component:** `src/game/trick.ts`
- **Given:** a leader who has played a card; **When:** the opponent plays; **Then:** the opponent's choice is made with the leader's card available, and afterwards both hands have one card fewer.
- **Level:** unit

### TST-008 — a trick is never a tie

- **Validates:** REQ-002
- **Component:** `src/game/trick.ts`
- **Given:** any two distinct cards; **When:** `compareCards` is called; **Then:** exactly one winner is returned (never equal).
- **Level:** unit

### TST-009 — round scoring, including the drawn round

- **Validates:** — *(retired; was REQ-003, superseded by REQ-011 — the points model replaced the round/match scoring)*
- **Component:** `src/game/scoring.ts`
- **Given:** trick outcomes for a round; **When:** `scoreRound` runs; **Then:** most tricks wins; equal tricks = drawn, no point.
- **Level:** unit

### TST-010 — match scoring, including the draw

- **Validates:** — *(retired; was REQ-003, superseded by REQ-011 — the points model replaced the round/match scoring)*
- **Component:** `src/game/scoring.ts`
- **Given:** the rounds of a match; **When:** `scoreMatch` runs; **Then:** most rounds wins; ties break on tricks; a full tie is a draw.
- **Level:** unit

### TST-011 — the worked example yields a drawn match

- **Validates:** — *(retired; was REQ-003, superseded by REQ-011 — the points model replaced the round/match scoring)*
- **Component:** `src/game/scoring.ts`
- **Given:** human wins R1, R2 drawn 1–1, human loses R3 1–2; **When:** scored; **Then:** rounds 1–1, tricks 3–3, result "draw".
- **Level:** unit

### TST-012 — the first leader of the match is random (seeded)

- **Validates:** REQ-005
- **Component:** `src/game/match.ts`
- **Given:** a seeded RNG; **When:** `firstLeader` runs; **Then:** it is deterministic for a fixed seed and takes both values across seeds.
- **Level:** unit

### TST-013 — the first leader alternates each round

- **Validates:** REQ-005
- **Component:** `src/game/match.ts`
- **Given:** the round number and the round-1 leader; **When:** a new round starts; **Then:** the first leader alternates (round 2 = the other player, round 3 back, …).
- **Level:** unit

### TST-014 — the trick winner leads the next trick

- **Validates:** REQ-005
- **Component:** `src/game/match.ts`
- **Given:** a resolved trick; **When:** the next trick begins; **Then:** its winner is the leader.
- **Level:** unit

### TST-015 — dealing is under the timing ceiling

- **Validates:** REQ-101
- **Component:** `src/game/deck.ts`
- **Given:** a deck; **When:** a round is dealt; **Then:** it completes in < 100 ms (generous ceiling, separate from the trick timing).
- **Level:** unit

### TST-016 — trick resolution is under the timing ceiling

- **Validates:** REQ-101
- **Component:** `src/game/trick.ts`
- **Given:** two cards; **When:** the trick resolves; **Then:** it completes in < 100 ms (separate measurement), with no network call.
- **Level:** unit

## Integration Tests

### TST-017 — a full match runs end-to-end through the engine

- **Validates:** REQ-001, REQ-002, REQ-003, REQ-005
- **Components:** `deck` + `trick` + `match` + `scoring` (`src/game/`)
- **Given:** a seeded RNG and a scripted policy for both sides; **When:** a whole 3-round match is played; **Then:** a valid `MatchResult` is produced and every intermediate invariant (hand sizes, no repeats, leader rules) holds.
- **Level:** integration

## Policy Tests

### TST-018 — the rules module is framework-free

- **Enforces:** `src/game/**` must not import `react`, `react-dom`, or any DOM/browser API.
- **Source:** DEC-001 (design.md DES-001)
- **Tool:** custom static scan (or `ts-arch` later)
- **Traces:** enforces: [DEC-001]
- **Level:** policy

### TST-019 — the sprint feature document is complete

- **Validates:** REQ-004
- **Enforces:** the sprint doc has one named section per implemented feature, and its rendered HTML contains exactly one `<img>` per feature (PNG/SVG, relative path).
- **Source:** REQ-004
- **Tool:** custom static check on the Markdown/HTML
- **Level:** policy

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures (to add in PRODUCE) |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |

## Coverage Map

| Requirement | Unit Tests | Integration | Policy | Risk Level |
|-------------|-----------|-------------|--------|------------|
| REQ-001 | TST-001, TST-002, TST-003, TST-004 | TST-017 | — | high |
| REQ-002 | TST-005, TST-006, TST-007, TST-008 | TST-017 | — | high |
| REQ-003 (retired) | TST-009, TST-010, TST-011 *(retired — superseded by REQ-011)* | TST-017 | — | high |
| REQ-004 | — | — | TST-019 | medium |
| REQ-005 | TST-012, TST-013, TST-014 | TST-017 | — | high |
| REQ-101 | TST-015, TST-016 | — | — | medium |
| REQ-102 | (meta — the coverage floor is verified by `/gse:tests --coverage`) | — | — | medium |

## Notes

- The random rules (shuffle, first leader) are made deterministic by the injected seedable RNG (DEC-002) — no flaky tests.
- REQ-102 is a meta-requirement: it is satisfied when the coverage floor is met and every criterion above has a passing test.
- E2E tests (play page) arrive in sprint 2 with TASK-005; policy test TST-018 guards the module boundary from day one.
