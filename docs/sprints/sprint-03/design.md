---
gse:
  type: design
  sprint: 3
  branch: gse/sprint-03/integration
  carried_from: 2
  traces:
    derives_from: []
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    tested_by: []
    decided_by: []
  status: seeded
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 3

> Two kinds of sections (deliberate split). The six **system overview** sections below are **carried over sprint to sprint** and updated in place, so the latest design.md is always complete. **DES- decisions** stay in the sprint where they were taken and are not carried.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/design.md` (`carried_from: 2`): system overview only; no DES- decisions, no Inform-tier decisions. The first activity that edits this file sets `status: draft`._

## Architecture Overview

_Carried over from sprint 2; the bot was delivered in sprint 2 (DEC-013) and merged into the module (RVW-072)._

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick
resolution, turn order, scoring) **and the bot strategy** (`bot.ts` — `decideCard`/`meanValue`,
DEC-013, delivered in sprint 2). It has no UI, no DOM, no network, no storage, and no dependency on React. The **play page**
(TASK-005) is sprint 3 and imports it. The bot is a **peer of the engine's functions inside the module**, not a
separate component.

## Component Diagram

_Carried over from sprint 2._

Primary (Mermaid — renders on GitHub and in the REQ-004 HTML page):

```mermaid
graph TD
  UI["Play page (React/UI) — sprint 3"] --> RE
  T["Tests (sprint 1 + 2)"] --> RE
  RE["src/game/ — pure, framework-free — engine (sprint 1) + bot (sprint 2)"]
```

Fallback (ASCII — renders anywhere, including plain terminals):

```
                       (sprint 3)
                     ┌──────────────┐
                     │  Play page   │
                     │  (React/UI)  │
                     └──────┬───────┘
                            │  imports
                            ▼
              ┌───────────────────────────────────────────────┐
              │                src/game/  (pure)               │
              │  engine: deck · deal · trick · turn · scoring  │
              │  bot: decideCard · meanValue     (sprint 1+2)  │
              │        pure functions · framework-free         │
              └───────────────────────────────────────────────┘
                            ▲
                  tests (sprint 1 + 2) import it directly
```

Dependencies flow one way only: **UI → RulesEngine**. `src/game/` never imports the UI (DEC-001, enforced by
TST-018), and the engine's core files never import the bot policy (enforced by the seam policy test added at
FIX, RVW-070).

## Interface Contracts

_Carried over from sprint 2. Reconciled with DEC-008/DEC-009 and the sprint-2 FIX changes (RVW-068..078)._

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
playRound(deck, round, matchFirstLeader, policy?): RoundPlay   // full-round composition (added in FIX, RVW-025)
playMatch(rng, policy?): MatchOutcome                  // full-match composition (added in FIX, RVW-025)

// --- the bot (REQ-006, DES-004/DEC-013) ---
meanValue(cards: readonly Card[]): number              // arithmetic mean of card values (leading rule, REQ-006 AC2); throws RuleError on empty (RVW-071)
decideCard(input: BotInput): Card                      // the bot's move: legal, public information only, < 1 s

// Errors (RVW-011): functions are total over valid inputs; invalid inputs are rejected at the
// boundary with a typed `RuleError` thrown, rather than producing silent wrong state — e.g.
// dealRound with roundNumber outside 1..3 or an exhausted deck, compareCards given two cards
// with an identical (value, suit), and meanValue given an empty set (RVW-071).
// scoreRound/scoreMatch reject an alias outside the duel (RVW-030).
// TypeScript types still catch most misuse at compile time.
```

## Data Model

_Carried over from sprint 2. Reconciled with DEC-009 (role-agnostic aliases) at sprint-2 FIX (RVW-027)._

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
| `BotInput` | `{ hand: readonly Card[]; unseen: readonly Card[]; playedCard?: Card }` | the bot's view — its hand, the public unseen set, and (when playing second) the card just played; `playedCard` absent ⇒ the bot leads (REQ-006, DEC-013). `hand` made `readonly` at sprint-2 FIX (RVW-077). |

## Shared State

_Carried over from sprint 2._

No shared state identified — the rules engine is a pure module with no cross-component state. (Match state held by the play page is a sprint-3 concern; the bot is a stateless pure function — DEC-013. The engine takes and returns immutable values.)

## Technology Choices

_Carried over from sprint 2._

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** for tests. No new dependency.
- The module is **framework-free** (DEC-001); a policy test asserts no `react`/DOM import inside `src/game/` (TST-018).
- The bot is **local and rule-based** — no network, no model (REQ-006 AC4; TST-029 extends the scan to `bot.ts`).
- Coverage: `@vitest/coverage-v8`, `npm run test:coverage`, floor ≥ 60 % lines scoped to `src/game/**` (REQ-102).
- The sprint feature doc renders Markdown→HTML with a dependency-free pure-Node script (`tools/render-features.mjs`, DEC-010).

## Open Questions

_Open **design** questions needing resolution. Only `status: pending` questions are carried from the previous sprint._

_None pending._
