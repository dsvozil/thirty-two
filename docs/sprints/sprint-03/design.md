---
gse:
  type: design
  sprint: 3
  branch: gse/sprint-03/integration
  carried_from: 2
  traces:
    derives_from: [TASK-005, TASK-017]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    tested_by: []
    decided_by: [DEC-017, DEC-018, DEC-019]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 3

> Two kinds of sections (deliberate split). The six **system overview** sections below are **carried over sprint to sprint** and updated in place, so the latest design.md is always complete. **DES- decisions** stay in the sprint where they were taken and are not carried.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/design.md` (`carried_from: 2`): system overview only. `/gse:design` (sprint 3) set `status: draft` and added the DES-005..009 decisions for the play page (REQ-007, REQ-103)._

## Architecture Overview

_Carried over from sprint 2; **extended in sprint 3** with the play page and its interactive session._

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick
resolution, turn order, scoring) **and the bot strategy** (`bot.ts` — `decideCard`/`meanValue`,
DEC-013, delivered in sprint 2). It has no UI, no DOM, no network, no storage, and no dependency on React. The **play page**
(TASK-005) is sprint 3 and imports it. The bot is a **peer of the engine's functions inside the module**, not a
separate component.

Sprint 3 adds the **interactive session** `src/game/session.ts` (DES-005, DEC-017): a pure, framework-free state
machine (`startMatch` / `playerPlay` / `botStep`) built on the existing engine functions. The whole interactive
path therefore stays inside the DEC-001 boundary, and the React page is a **view-only** layer that dispatches
intents. `src/game/` still imports no UI; the UI imports only `src/game/`.

## Component Diagram

_Carried over from sprint 2; **updated in sprint 3** to add the play page (`PlayPage`, `src/play/`) and the session module._

Primary (Mermaid — renders on GitHub and in the REQ-004 HTML page):

```mermaid
graph TD
  UI["PlayPage (src/play/) — sprint 3: view-only, dispatches intents"] --> S
  S["src/game/session.ts — interactive state machine (sprint 3): startMatch · playerPlay · botStep"] --> RE
  T["Tests: engine + bot (sprint 1+2), session + UI (sprint 3)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free — engine (sprint 1) + bot (sprint 2)"]
```

Fallback (ASCII — renders anywhere, including plain terminals):

```
                        (sprint 3)
                      ┌──────────────┐
                      │  PlayPage    │  view-only; dispatches intents
                      │  (src/play/) │
                      └──────┬───────┘
                             │ imports
                             ▼
            ┌────────────────────────────────────┐
            │  src/game/session.ts   (sprint 3)   │  interactive state machine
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
        tests (sprint 1+2 engine; sprint 3 session/UI) import directly
```

Dependencies flow one way only: **UI → session → engine**. `src/game/` never imports the UI (DEC-001, enforced by
TST-018), and the engine's core files never import the bot policy (enforced by the seam policy test added at
FIX, RVW-070). The session imports the engine but never React/DOM (enforced by the sprint-3 import policy test,
REQ-007 AC5).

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
playRound(deck, round, matchFirstLeader, policy?): RoundPlay   // full-round composition (auto-play, added at FIX, RVW-025)
playMatch(rng, policy?): MatchOutcome                  // full-match composition (auto-play, added at FIX, RVW-025)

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

**Sprint 3 — the interactive session** (`src/game/session.ts`, DES-005/DEC-017; re-exported from `index.ts`):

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
  readonly deck: readonly Card[]               // undealt cards for rounds 2–3  (added at PRODUCE — DES-005 shape amendment)
  readonly roundTricks: readonly Trick[]       // the in-progress round's tricks (added at PRODUCE)
}

startMatch(rng: Rng, human?: PlayerId): MatchSession       // shuffle, deal round 1, draw the match first leader
playerPlay(s: MatchSession, card: Card): MatchSession      // the human plays for the current turn (leads or follows)
botStep(s: MatchSession): MatchSession                     // the bot plays (decideCard) for the current turn

// Pure selectors the UI reads (it derives no rule itself — REQ-007 AC5; RVW-113/RVW-119)
actingSide(session: MatchSession): PlayerId | null          // the single turn selector: the alias to act, or null at matchOver
isLeading(session: MatchSession): boolean                   // a NEW trick is being led (no open trick) — the bot's role, the "…leads" text
tricksWon(session: MatchSession): Record<PlayerId, number>  // the live trick tally: completed rounds + the round in progress
lastResolvedTrick(session: MatchSession): Trick | null      // the trick the result line shows, or null before the first trick

// Boundary convention (RVW-071): playerPlay/botStep throw a typed RuleError when called out of phase
// (not the acting side's turn) or with a card not in the acting hand. The session is total over
// in-phase inputs and always returns a FRESH immutable MatchSession (no mutation).
```

## Data Model

_Carried over from sprint 2, **extended in sprint 3** with `MatchSession` and `Phase`. Reconciled with DEC-009 (role-agnostic aliases) at sprint-2 FIX (RVW-027)._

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
| `BotInput` | `{ hand: readonly Card[]; unseen: readonly Card[]; playedCard?: Card }` | the bot's view — its hand, the public unseen set, and (when playing second) the card just played; `playedCard` absent ⇒ the bot leads (REQ-006, DEC-013). `hand` made `readonly` at sprint-2 FIX (RVW-077). |
| `Phase` | `'playerTurn' \| 'botTurn' \| 'roundOver' \| 'matchOver'` | sprint 3 — the interactive session's state (DES-005) |
| `MatchSession` | see Interface Contracts | sprint 3 — the interactive match state (DES-005). `hands` holds **both** hands; the bot's is PRIVATE and must never reach the DOM (REQ-007 AC6). |

## Shared State

_Carried over from sprint 2; **completed for sprint 3** (the play page)._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `match_view` | `PlayPage` (`src/play/`) and its child components | a single React `useReducer` in the container; children receive values as props | the hand, the current trick, whose turn and the scoreboard must agree at all times — one source of truth prevents drift | REQ-007 |

No state is shared across pages: the app is a single screen. The only other state is per-component UI (the
card currently focused), which is intentionally local. The **session itself is immutable** (DES-005) — the
reducer swaps in the freshly returned `MatchSession` rather than mutating it.

## Technology Choices

_Carried over from sprint 2; **extended in sprint 3**._

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** for tests. No new dependency.
- The module is **framework-free** (DEC-001); a policy test asserts no `react`/DOM import inside `src/game/` (TST-018).
- The bot is **local and rule-based** — no network, no model (REQ-006 AC4; TST-029 extends the scan to `bot.ts`).
- Coverage: `@vitest/coverage-v8`, `npm run test:coverage`, floor ≥ 60 % lines scoped to `src/game/**` (REQ-102).
- The sprint feature doc renders Markdown→HTML with a dependency-free pure-Node script (`tools/render-features.mjs`, DEC-010).
- **Sprint 3 — the UI:** React 19 + Vite; UI tests use **`@testing-library/react` + jsdom** (already dev-dependencies) — no new dependency is added for the play page (DES-006/DEC-018).
- **Sprint 3 — colour tokens:** the page's colours move into **`src/theme.ts`** as named tokens so REQ-103's contrast unit test reads one declared artefact instead of inline hex (DES-009).
- **Sprint 3 — accessibility checks:** contrast via an in-repo WCAG-luminance unit test; keyboard reachability via Testing Library; focus **visibility** is a documented **manual** checklist item, because jsdom does not compute CSS (DES-006/DEC-018).

## Design Decisions

_Sprint 3 decisions (DES-005..DES-009). Earlier sprints' DES- stay in their own sprint folders._

### DES-005 — Interactive match orchestration as a pure session module (DEC-017)

- **Decision:** `src/game/session.ts` holds the interactive state machine (`startMatch` / `playerPlay` / `botStep`), built on the existing engine functions; the React page is view-only and dispatches intents.
- **Rationale:** keeps the DEC-001 boundary (UI → engine only); the interactive path is unit-testable without the DOM; the import-graph policy test enforces REQ-007 AC5 structurally.
- **Shape amendment (PRODUCE, TASK-005):** `MatchSession` carries two more fields than first drafted — `deck` (undealt cards for rounds 2–3) and `roundTricks` (the in-progress round's tricks). The declared shape could not deal later rounds or score a round without them; the Interface Contracts block above is updated to match (reconciled at PRODUCE closure — the "artefacts lag the code" check).
- **Traces:** implements REQ-007 AC5; decided_by DEC-017; impacts TASK-005.

### DES-006 — No new dependency for the accessibility checks (DEC-018)

- **Decision:** keyboard reachability via Testing Library; contrast via an in-repo WCAG-luminance unit test over the tokens; focus visibility documented as a manual check.
- **Rationale:** honest about what jsdom can observe; preserves "zero new technology" and the 4/4 budget.
- **Traces:** implements REQ-103; decided_by DEC-018; impacts TASK-005.

### DES-007 — The play page replaces the starter App entry (DEC-019)

- **Decision:** `src/App.tsx` renders the play page; the `GamePreview` scaffold retires; the starter `api.ts`/server are left in place but unreferenced until the deploy sprint.
- **Rationale:** smallest change that makes the game the app; starter cleanup folds into TASK-006.
- **Traces:** implements REQ-007; decided_by DEC-019; impacts TASK-005, TASK-006.

### DES-008 — Accessibility structure of the play page

- **Decision:** a **single polite `role="status"` region** carries the live match status — **whose turn it is** (REQ-007 AC1) and then the trick **result** (AC2) — so turn and result never double-announce (RVW-100); the scoreboard is a `<table>` with an accessible name and `You`/`Bot` as `<th scope="row">` row headers plus a `Tricks` column (RVW-102); each card is a `<button>` with an accessible name (`7♥`, or `face-down card` for the bot); the bot's face-down cards expose only a **count** (no value/suit id in the DOM or any accessible name); selection uses `aria-pressed`; the focus ring is independent of the selection highlight (RVW-013) and **coexists** with the selection cue, distinguished by shape not colour (RVW-105).
- **Rationale:** gives every REQ-007/REQ-103 assertion a stable role/name to query; keeps hidden information out of the DOM; one live region avoids duplicate announcements.
- **Error path (RVW-097):** the UI catches a `RuleError` and renders a **fixed generic message** in a `role="alert"` region (RVW-104); session/hand state is never interpolated into user-visible text, so a caught error cannot leak a card id and violate AC6.
- **Traces:** implements REQ-007 AC1/AC2/AC6/AC7, REQ-103; impacts TASK-005. Inform-tier.

### DES-009 — Declared colour tokens

- **Decision:** the page's colours move into `src/theme.ts` as named tokens (body text on background; **card border on the page background *and* on the table surface**; selection cue ring [the browser's default focus outline is a UA style, left untokenised — RVW-110]; bot-card pattern) — the artefact REQ-103's contrast test reads. The card-border token must clear **≥ 3:1 against both surfaces** (the mockup's `#949494` is 3.03:1 on white but only **2.76:1** on the table grey `#f4f4f5` — RVW-101 — so the token is darkened, e.g. ≈ `#8a8a8a`).
- **Rationale:** REQ-103's measurement needs declared pairs, not inline hex; the played cards sit on the table, so the border must be checked against that surface too.
- **Traces:** implements REQ-103; impacts TASK-005. Inform-tier.

## Security Notes

_Design-layer security review (Step 5.5 — security-auditor, 2026-12-10)._

**Verdict: no HIGH, no MEDIUM.** The sprint's security-relevant core is sound — fail-closed boundaries, no new dependency, client-only with no persistence or secrets, and a hidden-hand contract that is *sufficient for a single-player game*. Four **LOW** findings are recorded here for visibility at PRODUCE and REVIEW.

- **RVW-096 (LOW) — deferred unauthenticated starter server kept in the build/ship path.** `server/` (express 5 + node:sqlite) is still compiled by `npm run build` and started by `npm start`, exposing an unauthenticated `POST /api/items` write route the game never calls. *Action:* TASK-006's acceptance criteria now require removing `server/`, `src/api.ts` and the build's server step (or documenting that they are never built/started/exposed).
- **RVW-097 (LOW) — error-surfacing policy was unspecified.** The session boundary is fail-closed, but the UI's error path was undefined (the starter's pattern renders `error.message` into the DOM), so a future message stringifying `MatchSession` (both hands) could defeat AC6. *Action:* DES-008 pins the policy — catch `RuleError`, render a **fixed generic message**, never interpolate session/hand state; a UI test asserts no `\d[HDSC]` token appears on the error path.
- **RVW-098 (LOW, forward) — TASK-009 player-entered LLM key has no invariants in the artefact.** *Action — mandatory constraints for the TASK-009 sprint:* the key lives in **memory only** (no `localStorage`/`sessionStorage`; INT-001 already forbids persistence), is never logged, never placed in error text or the URL, and never forwarded through the project's own (deferred) server — the browser calls the provider **directly**; the outgoing prompt carries **public information only** (never the human player's hand — preserves REQ-006 AC3 fairness); the 512 MB / no-secret-on-server rule holds. This is the dedicated key-handling review OQ-003 promised; it is now anchored in TASK-009's acceptance criteria.
- **RVW-099 (LOW) — no CSP / explicit "no network" invariant.** *Action — standing invariants:* the play page issues **no `fetch`/XHR** (reinforces REQ-101); `dangerouslySetInnerHTML` stays out of the codebase (already absent); a restrictive CSP `connect-src` is planned for the TASK-009 provider origin.

_Checked and clean (on record): no secrets in `src/` or `.env*`; no `localStorage`/`sessionStorage`; no `dangerouslySetInnerHTML`; no network calls in the game path; `Record<PlayerId, …>` keyed only by the controlled constants `Player1`/`Player2` (re-check if display names ever key an object); `Math.random` is acceptable for this non-security-sensitive randomness (no tokens)._

## Inform-tier Decisions

- Replaced the carried system overview in place (the design.md file is always the full current state) rather than opening a new document.
- Kept the **Mermaid + ASCII** dual diagram convention (carried from sprint 1) for the updated component diagram.
- Passed `match_view` down as **props** (not React context) — one page, shallow tree; context would add indirection without benefit.
- Chose the session's phase enum (`playerTurn` / `botTurn` / `roundOver` / `matchOver`) as the single discriminator the UI renders from.
- Left `GamePreview.tsx`'s inline styles behind `src/theme.ts` rather than introducing a CSS framework.

## Open Questions

_Open **design** questions needing resolution. Only `status: pending` questions are carried from the previous sprint._

_None pending._
