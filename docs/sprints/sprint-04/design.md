---
gse:
  type: design
  sprint: 4
  branch: gse/sprint-04/integration
  carried_from: 3
  traces:
    derives_from: []
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    tested_by: []
    decided_by: []
  status: seeded
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 4

> Two kinds of sections (deliberate split). The six **system overview** sections below are **carried over sprint to sprint** and updated in place, so the latest design.md is always complete. **DES- decisions** stay in the sprint where they were taken and are not carried.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/design.md` (`carried_from: 3`): system overview only. `/gse:design` (sprint 4) sets `status: draft` and adds this sprint's DES- decisions._

## Architecture Overview

_Carried over from sprint 3 (the delivered play page + interactive session)._

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick
resolution, turn order, scoring) **and the bot strategy** (`bot.ts` — `decideCard`/`meanValue`,
DEC-013, delivered in sprint 2) **and the interactive session** (`session.ts` — `startMatch` /
`playerPlay` / `botStep`, DES-005/DEC-017, delivered in sprint 3). It has no UI, no DOM, no network, no
storage, and no dependency on React. The **play page** (`src/play/`) imports it and is a **view-only**
layer that dispatches intents. The bot is a **peer of the engine's functions inside the module**, not a
separate component.

The interactive path therefore stays entirely inside the DEC-001 boundary: the pure session state machine
is built on the existing engine functions, the React page consumes session values, and the import-graph
policy test enforces REQ-007 AC5 structurally. `src/game/` still imports no UI; the UI imports only
`src/game/`.

## Component Diagram

_Carried over from sprint 3 (delivered `PlayPage` + session)._ Primary (Mermaid — renders on GitHub and in the REQ-004 HTML page):

```mermaid
graph TD
  UI["PlayPage (src/play/) — view-only, dispatches intents"] --> S
  S["src/game/session.ts — interactive state machine: startMatch · playerPlay · botStep"] --> RE
  T["Tests: engine + bot (sprint 1+2), session + UI (sprint 3)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free — engine (sprint 1) + bot (sprint 2)"]
```

Fallback (ASCII — renders anywhere, including plain terminals):

```
                      ┌──────────────┐
                      │  PlayPage    │  view-only; dispatches intents
                      │  (src/play/) │
                      └──────┬───────┘
                             │ imports
                             ▼
            ┌────────────────────────────────────┐
            │  src/game/session.ts               │  interactive state machine
            │  startMatch · playerPlay · botStep  │  pure, framework-free
            └───────────────┬────────────────────┘
                            │ imports
                            ▼
              ┌───────────────────────────────────────────────┐
              │                src/game/  (pure)               │
              │  engine: deck · deal · trick · turn · scoring  │
              │  bot: decideCard · meanValue     (sprint 1+2)  │
              │        pure functions · framework-free         │
              └───────────────────────────────────────────────┘
                            ▲
        tests (engine + bot + session/UI) import directly
```

Dependencies flow one way only: **UI → session → engine**. `src/game/` never imports the UI (DEC-001,
enforced by TST-018); the engine's core files never import the bot policy (seam policy test, RVW-070);
the session imports the engine but never React/DOM (the import policy test, REQ-007 AC5).

## Interface Contracts

_Carried over from sprint 3. Reconciled with the delivered session shape._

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
playRound(deck, round, matchFirstLeader, policy?): RoundPlay   // full-round composition (auto-play)
playMatch(rng, policy?): MatchOutcome                  // full-match composition (auto-play)

// --- the bot (REQ-006, DES-004/DEC-013) ---
meanValue(cards: readonly Card[]): number              // arithmetic mean of card values (leading rule, REQ-006 AC2); throws RuleError on empty
decideCard(input: BotInput): Card                      // the bot's move: legal, public information only, < 1 s

// Errors (RVW-011): functions are total over valid inputs; invalid inputs are rejected at the
// boundary with a typed `RuleError` thrown, rather than producing silent wrong state — e.g.
// dealRound with roundNumber outside 1..3 or an exhausted deck, compareCards given two cards
// with an identical (value, suit), meanValue given an empty set, and scoreRound/scoreMatch
// rejecting an alias outside the duel.
// TypeScript types still catch most misuse at compile time.
```

**The interactive session** (`src/game/session.ts`, DES-005/DEC-017; re-exported from `index.ts`):

```
type Phase = 'playerTurn' | 'botTurn' | 'roundOver' | 'matchOver'

type MatchSession = {
  readonly human: PlayerId          // the alias the page acts for (default: Player1)
  readonly bot: PlayerId            // the alias the bot acts for (default: Player2)
  readonly round: 1 | 2 | 3
  readonly roundFirstLeader: PlayerId
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>   // PRIVATE — the bot's hand is never rendered
  readonly trick: Trick | null      // the in-progress trick, if any
  readonly phase: Phase
  readonly history: readonly Round[]           // completed rounds
  readonly result: MatchResult | null           // set when phase = 'matchOver'
  readonly deck: readonly Card[]               // undealt cards for rounds 2–3
  readonly roundTricks: readonly Trick[]       // the in-progress round's tricks
}

startMatch(rng: Rng, human?: PlayerId): MatchSession       // shuffle, deal round 1, draw the match first leader
playerPlay(s: MatchSession, card: Card): MatchSession      // the human plays for the current turn (leads or follows)
botStep(s: MatchSession): MatchSession                     // the bot plays (decideCard) for the current turn

// Pure selectors the UI reads (it derives no rule itself — REQ-007 AC5)
actingSide(session: MatchSession): PlayerId | null          // the single turn selector: the alias to act, or null at matchOver
isLeading(session: MatchSession): boolean                   // a NEW trick is being led (no open trick) — the bot's role, the "…leads" text
tricksWon(session: MatchSession): Record<PlayerId, number>  // the live trick tally: completed rounds + the round in progress
lastResolvedTrick(session: MatchSession): Trick | null      // the trick the result line shows, or null before the first trick

// Boundary convention: playerPlay/botStep throw a typed RuleError when called out of phase
// (not the acting side's turn) or with a card not in the acting hand. The session is total over
// in-phase inputs and always returns a FRESH immutable MatchSession (no mutation).
```

## Data Model

_Carried over from sprint 3 (the delivered play page + session)._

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
| `Rng` | `() => number` in `[0,1)` | injected; seedable (DEC-002). In production the page passes fresh entropy (`Math.random`); tests inject a seeded RNG. |
| `BotInput` | `{ hand: readonly Card[]; unseen: readonly Card[]; playedCard?: Card }` | the bot's view — its hand, the public unseen set, and (when playing second) the card just played; `playedCard` absent ⇒ the bot leads (REQ-006, DEC-013). |
| `Phase` | `'playerTurn' \| 'botTurn' \| 'roundOver' \| 'matchOver'` | the interactive session's state (DES-005) |
| `MatchSession` | see Interface Contracts | the interactive match state (DES-005). `hands` holds **both** hands; the bot's is PRIVATE and must never reach the DOM (REQ-007 AC6). |

## Shared State

_Carried over from sprint 3 (completed for the play page)._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `match_view` | `PlayPage` (`src/play/`) and its child components | a single React `useReducer` in the container; children receive values as props | the hand, the current trick, whose turn and the scoreboard must agree at all times — one source of truth prevents drift | REQ-007 |

No state is shared across pages: the app is a single screen. The only other state is per-component UI (the
card currently focused), which is intentionally local. The **session itself is immutable** (DES-005) — the
reducer swaps in the freshly returned `MatchSession` rather than mutating it.

## Technology Choices

_Carried over from sprint 3._

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** for tests. No new dependency.
- The module is **framework-free** (DEC-001); a policy test asserts no `react`/DOM import inside `src/game/` (TST-018).
- The bot is **local and rule-based** — no network, no model (REQ-006 AC4; TST-029 extends the scan to `bot.ts`).
- Coverage: `@vitest/coverage-v8`, `npm run test:coverage`, floor ≥ 60 % lines scoped to `src/game/**` (REQ-102); `src/play/**` is now included with a modest floor (RVW-114).
- The sprint feature doc renders Markdown→HTML with a dependency-free pure-Node script (`tools/render-features.mjs`, DEC-010).
- **The UI:** React 19 + Vite; UI tests use **`@testing-library/react` + jsdom** (already dev-dependencies) — no new dependency is added for the play page (DES-006/DEC-018).
- **Colour tokens:** the page's colours live in **`src/theme.ts`** as named tokens so REQ-103's contrast test reads one declared artefact instead of inline hex (DES-009).
- **Accessibility checks:** contrast via an in-repo WCAG-luminance unit test; keyboard reachability via Testing Library; focus **visibility** is a documented **manual** checklist item, because jsdom does not compute CSS (DES-006/DEC-018).

## Open Questions

_Open **design** questions needing resolution. Only `status: pending` questions are carried from the previous sprint._

_None pending._
