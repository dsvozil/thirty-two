---
gse:
  type: design
  sprint: 1
  branch: gse/sprint-01/integration
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-001, TASK-002, TASK-003, TASK-010]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    tested_by: []
    decided_by: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-008, DEC-009]
---

# Design — Sprint 1

## Architecture Overview

Sprint 1 delivers one component: a **framework-free pure TypeScript module** that implements the whole
rule set (deck, deal, trick resolution, turn order, scoring). It has no UI, no DOM, no network, no storage,
and no dependency on React — it is imported later by the play page (TASK-005) and the bot (TASK-004).

A single small module (instead of a package or a layered architecture) matches the sprint's ~3-point budget
and REQ-102's testability goal.

## Component Diagram

Primary (Mermaid — renders on GitHub and in the REQ-004 HTML page):

```mermaid
graph TD
  UI["Play page (React/UI) — sprint 2"] --> RE
  BOT["Bot (rule-based) — sprint 3"] --> RE
  T["Sprint 1 tests"] --> RE
  RE["RulesEngine (src/game/) — pure, framework-free — sprint 1"]
```

Fallback (ASCII — renders anywhere, including plain terminals):

```
                       (sprint 2)                (sprint 3)
                     ┌──────────────┐          ┌──────────────┐
                     │  Play page   │          │     Bot      │
                     │  (React/UI)  │          │ (rule-based) │
                     └──────┬───────┘          └──────┬───────┘
                            │  imports                │  imports
                            ▼                         ▼
              ┌───────────────────────────────────────────────┐
              │            RulesEngine  (src/game/)            │
              │  deck · dealing · trick · turn order · scoring │
              │        pure functions · framework-free         │
              └───────────────────────────────────────────────┘
                            ▲
                     (sprint 1) tests import it directly
```

Dependencies flow one way only: **UI/Bot → RulesEngine**. `src/game/` never imports the UI (DEC-001,
enforced by a policy test).

## Interface Contracts

Module `src/game/` (re-exported from `index.ts`):

```
createDeck(): Card[]                                   // the 32 distinct cards
shuffle(deck: readonly Card[], rng: Rng): Card[]       // Fisher–Yates, deterministic given rng (DEC-002)
dealRound(deck: readonly Card[], round: number): Deal  // { Player1: Card[], Player2: Card[], remaining: Card[] } (DEC-009); round validated at runtime
compareCards(a: Card, b: Card): 1 | -1                 // value, then suit rank — never equal for distinct cards
resolveTrick(leader: PlayerId, leaderCard: Card, followerCard: Card): PlayerId   // returns the winner's alias (DEC-008/DEC-009)
removeCard(hand: Card[], card: Card): Card[]           // pure per-trick bookkeeping (hand shrinks by one)
firstLeader(state: MatchState, rng: Rng): PlayerId     // random for the match (DEC-002)
roundFirstLeader(round: number, matchFirstLeader: PlayerId): PlayerId  // first leader of each round ALTERNATES (REQ-005 AC2)
nextLeader(trick: Trick): PlayerId                     // winner of the trick leads the next
scoreRound(tricks: Trick[]): PlayerId | 'draw'         // most tricks wins; equal tricks = drawn
scoreMatch(rounds: Round[]): MatchResult               // rounds, then tricks, then draw

// Errors (RVW-011): functions are total over valid inputs; invalid inputs are rejected at the
// boundary with a typed `RuleError` thrown, rather than producing silent wrong state — e.g.
// dealRound with roundNumber outside 1..3 or an exhausted deck, and compareCards given two cards
// with an identical (value, suit). TypeScript types still catch most misuse at compile time.
```

## Data Model

| Type | Shape | Notes |
|------|-------|-------|
| `Suit` | `'H' \| 'D' \| 'S' \| 'C'` | rank: ♥=1 < ♦=2 < ♠=3 < ♣=4 |
| `Value` | `1..8` | card value |
| `Card` | `{ suit: Suit; value: Value }` | unique id e.g. `"7H"`; the comparison key is `(value, suitRank)` (DEC-003) |
| `PlayerId` | `string` (alias) | a player's stable, **role-agnostic** alias — `Player1`, `Player2`, … `PlayerN` (DEC-009); a later feature adds chosen display names on top. `Player` in the signatures below denotes this alias. |
| `Deal` | `{ Player1: Card[]; Player2: Card[]; remaining: Card[] }` | one round's hands (DEC-009) |
| `Trick` | `{ leader: PlayerId; leaderCard: Card; followerCard?: Card; winner?: PlayerId }` | sequential play |
| `Round` | `{ number: 1\|2\|3; tricks: Trick[]; winner: PlayerId \| 'draw' }` | |
| `MatchState` | `{ deck: Card[]; round: number; history: Round[] }` | prospective — reserved for the match context; `firstLeader` takes it but does not yet consume it |
| `MatchResult` | `{ roundsWon: Record<PlayerId, number>; tricksWon: Record<PlayerId, number>; result: PlayerId \| 'draw' }` | |
| `Rng` | `() => number` in `[0,1)` | injected; seedable (DEC-002) |

## Shared State

No shared state identified — the rules engine is a pure module with no cross-component state. (Match state
held by the play page is a sprint-2 concern; the engine takes and returns immutable values.)

## Technology Choices

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** for tests. No new dependency.
- The module is **framework-free** (DEC-001); a policy test asserts no `react`/DOM import inside `src/game/`.

## Design Decisions

### DES-001 — Framework-free rules module

- Reference: DEC-001
- The engine lives in `src/game/`, imports nothing from React/DOM, and is imported by the UI and bot.
- Implements: REQ-001, REQ-002, REQ-003, REQ-005, REQ-102.

### DES-002 — Injected seedable RNG

- Reference: DEC-002
- `shuffle` and `firstLeader` receive an `Rng`; production passes a **fresh entropy-seeded** generator per match, tests pass a fixed one.
- Shuffle is **Fisher–Yates with a uniform index** (`floor(rng() * (i+1))`), never a naive modulo — bias-free (RVW-010). A uniformity property test covers it under REQ-102.
- Implements: REQ-001, REQ-005.

### DES-003 — Card model and ordering

- Reference: DEC-003
- `Card = { suit, value }`; `compareCards` orders by value then suit rank (♥<♦<♠<♣); never a tie.
- Implements: REQ-002.

## Security Notes

_The `security-auditor` design-layer pass (Step 5.5) returned **no HIGH or MEDIUM** findings: the rules engine is a pure, local, adversarial-free surface. Three LOW hardening items were recorded and addressed in the design._

| Finding | Severity | Resolution |
|---------|----------|------------|
| RVW-010 — shuffle / first-leader randomness unconstrained (CWE-330/338) | LOW | DES-002 pins **Fisher–Yates with a uniform index** and a **fresh entropy seed per match** in production; a uniformity property test joins REQ-102. No crypto RNG needed (no adversary). |
| RVW-011 — pure module trusts its caller (CWE-20) | LOW | the interface contract now defines a typed `RuleError` thrown at the boundary for an invalid `roundNumber`, an exhausted deck, or a non-total `compareCards` pair. |
| RVW-012 — REQ-004 Markdown→HTML is a conditional XSS surface (CWE-79) | LOW | the docs page renders Markdown with **raw HTML disabled** and is served as a **static file**, not inlined into the React app. No untrusted input path exists today. |

_Forward note (not this sprint): the LLM API key (OQ-003 / TASK-009) must get a dedicated key-handling security review in the sprint that introduces it._

## Inform-tier Decisions

Decisions made autonomously during this design (P7, low-stakes) and accepted as-is at closure (Step 7):

- Named the module folder `src/game/` (rather than `src/engine/`) — shorter, matches the domain.
- File split `types · rng · deck · trick · scoring · match · index` — one concern per file in a small module.
- Component diagram format — **promoted to a Gate → DEC-004** (Mermaid + ASCII fallback).
- Mapped each DES-nn one-to-one to its DEC-nn.
