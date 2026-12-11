---
gse:
  type: design
  sprint: 4
  branch: gse/sprint-04/integration
  carried_from: 3
  traces:
    derives_from: [TASK-020, TASK-021, TASK-022, TASK-023]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-101, REQ-102, REQ-103, REQ-105]
    tested_by: []
    decided_by: [DEC-023, DEC-024]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-11"
---

# Design — Sprint 4

> Two kinds of sections (deliberate split). The six **system overview** sections below are **carried over sprint to sprint** and updated in place, so the latest design.md is always complete. **DES- decisions** stay in the sprint where they were taken and are not carried.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/design.md` (`carried_from: 3`): system overview only. `/gse:design` (sprint 4) sets `status: draft`, reconciles the carried overview for the new screens (OQ-004) and adds this sprint's DES- decisions._

## Architecture Overview

_Carried over from sprint 3; **extended in sprint 4** with the two overlay screens and a rebuilt serving layer._

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick
resolution, turn order, scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session**
(`session.ts` — DES-005/DEC-017). It has no UI, no DOM, no network, no storage and no dependency on React.
The **UI** (`src/play/`) imports it and is a **view-only** layer that dispatches intents.

Sprint 4 turns the app into **three views over one board** (DES-010): the play page stays mounted, and the
**menu** and the **help screen** render as an **overlay on top of it** — a *pause* menu. The match is
**preserved** behind the overlay and resumes unchanged when it closes (REQ-008 AC5). The overlay state
lives in the app entry (`src/App.tsx`); **no router and no new dependency** are added (DEC-018).

Sprint 4 also **strips the unauthenticated starter API** (DES-011): the `/api/*` routes and the sqlite
database are gone, `src/api.ts` is deleted, and **express stays only as the static host** (a static-only
`server/app.ts`) serving the built SPA. The deploy contract (`npm start`, port 3000, the course Dockerfile)
is unchanged.

## Component Diagram

_Carried over from sprint 3; **updated in sprint 4** to add the app entry, the two overlay screens and the static server._

Primary (Mermaid — renders on GitHub and in the REQ-004 HTML page):

```mermaid
graph TD
  APP["App (src/App.tsx) — owns the overlay state (menu | help | gameplay)"] --> MENU
  APP --> HELP
  APP --> PP
  APP --> SRV
  MENU["Menu (src/play/Menu.tsx) — overlay"] --> PP
  HELP["HelpScreen (src/play/HelpScreen.tsx) — overlay"]
  PP["PlayPage (src/play/) — view-only, dispatches intents"] --> S
  S["src/game/session.ts — interactive state machine: startMatch · playerPlay · botStep"] --> RE
  T["Tests: engine + bot (s1+2), session + UI (s3), screens + policy (s4)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free — engine + bot"]
  SRV["server/ — express, static-only: serves dist/client + SPA fallback (no API/db — DES-011)"]
```

Fallback (ASCII):

```
        ┌───────────────────────────────────────────────────────┐
        │  App (src/App.tsx)  — overlay state: menu|help|gameplay│
        └───┬───────────────┬───────────────────┬───────────────┘
            │               │                   │
     ┌──────▼─────┐  ┌──────▼──────┐   ┌────────▼────────────┐
     │ Menu       │  │ HelpScreen  │   │ PlayPage (src/play/)│  view-only
     │ (overlay)  │  │ (overlay)   │   │                     │
     └────────────┘  └─────────────┘   └────────┬────────────┘
                                                 │ imports
                                                 ▼
                              ┌──────────────────────────────────┐
                              │  src/game/session.ts             │  interactive state machine
                              └───────────────┬──────────────────┘
                                              ▼
                              ┌──────────────────────────────────┐
                              │  src/game/  (pure)  engine + bot │
                              └──────────────────────────────────┘

   server/  —  express, static-only: serves dist/client (SPA fallback) on :3000
                (no /api routes, no db — DES-011 / REQ-105)
```

Dependencies flow one way only: **UI → session → engine**. `src/game/` never imports the UI (DEC-001,
TST-018); the engine core never imports the bot (seam policy test, RVW-070); the session imports the engine
but never React/DOM (import policy test, REQ-007 AC5). The overlay screens live under `src/play/` so the
same structural scans cover them (DES-012).

## Interface Contracts

_Carried over from sprint 3. Reconciled with the delivered session shape; the screens and the server contracts are new in sprint 4._

Module `src/game/` (re-exported from `index.ts`):

```
createDeck(): Card[]                                   // the 32 distinct cards
shuffle(deck: readonly Card[], rng: Rng): Card[]       // Fisher–Yates, deterministic given rng (DEC-002)
dealRound(deck: readonly Card[], round: number): Deal  // { Player1: Card[], Player2: Card[], remaining: Card[] } (DEC-009)
compareCards(a: Card, b: Card): 1 | -1                 // value, then suit rank — never equal for distinct cards
resolveTrick(leader, leaderCard, followerCard): PlayerId    // the winner's alias (DEC-008/DEC-009)
removeCard(hand: Card[], card: Card): Card[]           // pure per-trick bookkeeping
firstLeader(state: MatchState, rng: Rng): PlayerId     // random for the match (DEC-002)
roundFirstLeader(round: number, matchFirstLeader: PlayerId): PlayerId  // ALTERNATES each round (REQ-005 AC2)
nextLeader(trick: Trick): PlayerId                     // winner of the trick leads the next
scoreRound(tricks: Trick[]): PlayerId | 'draw'         // most tricks wins; equal tricks = drawn
scoreMatch(rounds: Round[]): MatchResult               // rounds, then tricks, then draw
playRound(deck, round, matchFirstLeader, policy?): RoundPlay   // full-round composition (auto-play)
playMatch(rng, policy?): MatchOutcome                  // full-match composition (auto-play)

// --- the bot (REQ-006, DES-004/DEC-013) ---
meanValue(cards: readonly Card[]): number              // mean of card values (leading rule); throws RuleError on empty
decideCard(input: BotInput): Card                      // legal, public information only, < 1 s

// Errors: functions are total over valid inputs; invalid inputs are rejected at the boundary with a
// typed `RuleError` thrown (RVW-011), never producing silent wrong state. TypeScript catches the rest.
```

**The interactive session** (`src/game/session.ts`, DES-005/DEC-017):

```
type Phase = 'playerTurn' | 'botTurn' | 'roundOver' | 'matchOver'
type MatchSession = {
  readonly human: PlayerId; readonly bot: PlayerId
  readonly round: 1 | 2 | 3; readonly roundFirstLeader: PlayerId
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>   // PRIVATE — the bot's hand is never rendered
  readonly trick: Trick | null; readonly phase: Phase
  readonly history: readonly Round[]; readonly result: MatchResult | null
  readonly deck: readonly Card[]; readonly roundTricks: readonly Trick[]
}
startMatch(rng: Rng, human?: PlayerId): MatchSession
playerPlay(s: MatchSession, card: Card): MatchSession
botStep(s: MatchSession): MatchSession
// Pure selectors the UI reads (it derives no rule itself — REQ-007 AC5):
actingSide(session): PlayerId | null      // the single turn selector, or null at matchOver
isLeading(session): boolean               // a NEW trick is being led (the bot's role / the "…leads" text)
tricksWon(session): Record<PlayerId, number>   // the live trick tally (completed rounds + in progress)
lastResolvedTrick(session): Trick | null  // the trick the result line shows, or null before the first
```

**Sprint 4 — the overlay screens** (`src/App.tsx` + `src/play/`, DES-010/REQ-008/REQ-009):

```
type Screen = 'menu' | 'help' | null      // null = no overlay (gameplay). Held by <App/>.
// <App/> renders <PlayPage/> plus, when screen !== null, exactly one overlay on top:
//   'menu' → <Menu onStart onHelp />   'help' → <HelpScreen onBack />
// Closing the overlay (its control or Esc) sets screen = null; the match inside <PlayPage/> is
// PRESERVED (it is not remounted on overlay open/close). No router, no new dependency (DEC-018).
// The overlay is a modal surface: focus is trapped inside it while open and returned to the
// control that opened it on close (REQ-103).
```

**Sprint 4 — the serving layer** (`server/index.ts` + `server/app.ts`, DES-011/REQ-105):

```
// express, STATIC-ONLY — the starter API is removed in sprint 4:
//   · createApp() returns an express app with NO routes (no /api, no express.json(), no database)
//   · serves the files under dist/client            (express.static)
//   · SPA fallback: a non-/api GET → dist/client/index.html
//   · listens on 0.0.0.0:$PORT (default 3000)
// server/db.ts and src/api.ts are DELETED. `npm start` is unchanged (the course Dockerfile's
// START_CMD; the deploy's port-3000 health check), so the change carries no deploy risk.
```

## Data Model

_Carried over from sprint 3, **extended in sprint 4** with `Screen`._

| Type | Shape | Notes |
|------|-------|-------|
| `Suit` | `'H' \| 'D' \| 'S' \| 'C'` | rank: ♥=1 < ♦=2 < ♠=3 < ♣=4 |
| `Value` | `1..8` | card value |
| `Card` | `{ suit: Suit; value: Value }` | unique id e.g. `"7H"`; comparison key `(value, suitRank)` (DEC-003) |
| `PlayerId` | `string` (alias) | role-agnostic `Player1`…`PlayerN` (DEC-009); display names are a later layer |
| `Deal` | `{ Player1: Card[]; Player2: Card[]; remaining: Card[] }` | one round's hands (DEC-009) |
| `Trick` | `{ leader; leaderCard; followerCard?; winner? }` | sequential play |
| `Round` | `{ number: 1\|2\|3; tricks: Trick[]; winner: PlayerId \| 'draw' }` | |
| `MatchState` | `{ deck: Card[]; round: number; history: Round[] }` | prospective — reserved for the match context |
| `MatchResult` | `{ roundsWon; tricksWon; result }` | |
| `Rng` | `() => number` in `[0,1)` | injected; seedable (DEC-002) |
| `BotInput` | `{ hand; unseen; playedCard? }` | the bot's view — public information only (REQ-006, DEC-013) |
| `Phase` | `'playerTurn' \| 'botTurn' \| 'roundOver' \| 'matchOver'` | the interactive session state (DES-005) |
| `MatchSession` | see Interface Contracts | the interactive match state (DES-005); the bot's hand is PRIVATE (REQ-007 AC6) |
| `Screen` | `'menu' \| 'help' \| null` | **sprint 4** — which overlay (if any) covers the play page (DES-010) |

## Shared State

_Carried over from sprint 3; **reconciled in sprint 4** — the app is no longer a "single screen"._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `overlay` | `App` owns it; `Menu` / `HelpScreen` receive it as props | a single `useState<Screen>` in the app entry (DES-010) | the overlay is app-level, above the play page — one source of truth for which layer is showing | REQ-008, REQ-009 |
| `match_view` | `PlayPage` and its children | a single React `useReducer` in the container; children receive values as props | the hand, the current trick, whose turn and the scoreboard must agree at all times | REQ-007 |

The **`match_view` lives one level below the overlay and is not remounted when the overlay opens or
closes**, so the match is preserved (REQ-008 AC5) — the two pieces of state have different scopes and never
need to be synchronised. The **session itself is immutable** (DES-005): the reducer swaps in the freshly
returned `MatchSession` rather than mutating it.

## Technology Choices

_Carried over from sprint 3; **extended in sprint 4**._

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** for tests. **No new dependency** (DEC-018).
- The engine is **framework-free** (DEC-001); a policy test asserts no `react`/DOM import inside `src/game/` (TST-018).
- The bot is **local and rule-based** — no network, no model (REQ-006 AC4; TST-029).
- Coverage: `@vitest/coverage-v8`, floor ≥ 60 % lines on `src/game/**` (REQ-102) and `src/play/**` (RVW-114).
- The sprint feature doc renders Markdown→HTML with a dependency-free pure-Node script (`tools/render-features.mjs`, DEC-010).
- **The UI:** React 19 + Vite; UI tests use **`@testing-library/react` + jsdom** (already dev-dependencies).
- **Colour tokens:** the colours live in **`src/theme.ts`**; the **new screens reuse those tokens** and export any per-screen style helper so REQ-103's contrast test reads them too (DES-009, DES-012).
- **Accessibility checks:** contrast via an in-repo WCAG-luminance unit test (declared **and composed** pairs); keyboard reachability via Testing Library; focus **visibility** is a **manual** checklist item (jsdom computes no CSS; no axe-core — DEC-018).
- **Sprint 4 — screens/overlay:** **no router**; the app entry holds the overlay state; the overlay is a modal surface (focus trap + Esc) — no new dependency (DES-010).
- **Sprint 4 — serving:** the unauthenticated starter **API is stripped** — the `/api/*` routes and the sqlite database are removed, `server/db.ts` and `src/api.ts` deleted; **express stays as the static host** (a static-only `server/app.ts`). No new dependency; the deploy contract (port 3000, `npm start`) is unchanged (DES-011, REQ-105).

## Design Decisions

_Sprint 4 decisions (DES-010..DES-012). Earlier sprints' DES- stay in their own sprint folders._

### DES-010 — The menu and help are overlays over a preserved board (DEC-023)

- **Decision:** `src/App.tsx` owns a single `Screen = 'menu' | 'help' | null` state; `Menu` and `HelpScreen` (under `src/play/`) render as an **overlay** on top of a mounted `PlayPage`. The match is **preserved** behind the overlay and resumes on close; the overlay is a modal surface (focus trap + Esc). **No router**, no new dependency.
- **Rationale:** the board keeps its state (a pause menu), the UI stays view-only, and the zero-new-technology rule holds. Removing the match on menu-open would also make the "return to the menu" AC destructive for no gain.
- **Traces:** implements REQ-008, REQ-009, REQ-103; decided_by DEC-023; impacts TASK-020, TASK-021. **Gate-tier** (the overlay semantics were validated with the user; the excluded alternative — a screen swap — is recorded in DEC-023).

### DES-011 — The starter API is stripped; express stays as the static host (DEC-024)

- **Decision:** delete `server/db.ts`, `src/api.ts` and `tests/api.test.ts`; remove the `/api/*` routes **and their follow-throughs** (`openDb(...)` in `server/index.ts`, `express.json()` and the db import in `server/app.ts`) so `server/app.ts` is **static-only**; `server/index.ts` keeps serving `dist/client` with a **specified SPA fallback** — an explicit **404 for every `/api/*` path**, `index.html` **only for HTML navigations** (never for asset-looking requests), and `Cache-Control` (hashed assets immutable; `index.html` no-cache) plus **`X-Content-Type-Options: nosniff`** via `express.static(…, { setHeaders })` (RVW-146/147). **express stays** as the static file server and the only runtime dependency; `npm start`, the Dockerfile and the deploy contract are unchanged.
- **Rationale:** the smallest change that removes the unauthenticated write surface (RVW-096/REQ-105) — `express.static` + its SPA fallback are already path-safe, the deploy is untouched (zero deploy risk), and no new code owns static-file serving.
- **Traces:** implements REQ-105; decided_by DEC-024; impacts TASK-022, TASK-006. **Gate-tier.**

### DES-012 — The new screens live under `src/play/` and reuse the declared tokens

- **Decision:** `Menu.tsx` and `HelpScreen.tsx` live under `src/play/` and use `src/theme.ts`'s tokens (exporting any per-screen style helper), so the existing structural policy scans (TST-034/045) and the contrast test (TST-038) cover them with no new scan.
- **Rationale:** keeps the DEC-001 boundary and REQ-103's measurement honest for the new screens (RVW-136/RVW-145).
- **Traces:** implements REQ-008, REQ-009, REQ-103; impacts TASK-020, TASK-021. **Inform-tier.**

## Security Notes

_Design-layer security review (Step 5.5 — security-auditor, 2026-12-11; **re-scoped to approach B**)._

**Verdict: no HIGH, no MEDIUM.** Under B, `express.static` owns static-file safety (traversal, dotfiles, directory listing, per-file MIME), so the earlier hand-written-server objections were **withdrawn**; the deploy contract is untouched and the client API removal is complete. Three **LOW** hardening items are recorded for PRODUCE/REVIEW.

- **RVW-146 (LOW) — SPA fallback semantics.** With the `/api/*` routes gone, the `req.path.startsWith("/api/")` guard is dead code; unspecified, an unknown `/api/*` path or a missing asset would answer **index.html with 200** (`text/html`) — a soft-404 / MIME mismatch that muddies REQ-105's "no API surface". **Action (now in DES-011):** explicitly **404 every `/api/*`** so the removed API is provably gone; fall back to `index.html` **only for HTML navigations** (never for asset-looking requests); set `Cache-Control` (hashed assets immutable, `index.html` no-cache) and **`X-Content-Type-Options: nosniff`** via `express.static(…, { setHeaders })`. One design sentence + a small test.
- **RVW-147 (LOW) — API-removal completeness.** The removal set must include the follow-throughs, or the **build-stage test** breaks: `tests/api.test.ts` imports the deleted `../server/db`, and the Dockerfile runs `npm run test:run` **before** the build → the image build would fail. Also `server/index.ts` must stop calling `openDb(...)`, `server/app.ts` must drop `express.json()`/the db import, and the `DB_FILE`/`DATA_DIR` Dockerfile bits, the `data/` mount and the now-unused `supertest` dev-deps become vestigial. **Action:** the full removal set is named in DES-011/DEC-024; REQ-105's policy scan asserts no `/api/` or `fetch` under `src/`, no express **routes**, and no reference to `server/db`.
- **RVW-148 (LOW) — modal containment.** DES-010's focus trap covers Tab, but the background `PlayPage` stays pointer-reachable and visible to a screen reader. **Action:** at PRODUCE, mark the background **`inert`** (or `aria-hidden` + blocked pointer events) while `screen !== null`, and add a background-inert assertion to the REQ-103 keyboard test. (Independent of the A→B change.)

_Confirmed sound: no traversal by construction (`express.static`); the client API removal is complete in `src/`; the overlay adds no data-exposure path (the bot's hand stays count-only in the DOM — REQ-007 AC6); supply chain unchanged (express is pre-existing; DEC-018 holds); deploy integrity holds (`START_CMD`, port 3000, the `/` health check untouched)._

## Inform-tier Decisions

- **No router** — the overlay mechanism (DES-010) was chosen over a screen-state swap or a router; the user's own proposal, recorded as the decision.
- **The overlay is a modal surface** (focus trap + Esc to close) rather than a non-modal layer — the strongest reading of REQ-103 for an overlay.
- **express stays as the static host** (rather than a hand-written server) — the deploy contract (port 3000, `npm start`) is unchanged and no new code owns static-file serving.
- **`server/index.ts` keeps its name** (rather than a new `serve.ts`) so the course `tsconfig.server.json` and the Dockerfile keep working.
- **The SPA-fallback contract is specified** (from RVW-146) — an explicit `404` for every `/api/*` path, `index.html` only for HTML navigations, `Cache-Control` (hashed assets immutable, `index.html` no-cache) and `X-Content-Type-Options: nosniff`, rather than the starter's permissive fallback.
- **The new screens reuse `src/theme.ts` tokens** (DES-012) rather than introducing a second palette, so the existing contrast test covers them.

## Open Questions

_Open **design** questions needing resolution. Only `status: pending` questions are carried from the previous sprint._

_None pending. (OQ-004 — the carried "single screen" claim — is **resolved at DESIGN**: the Architecture Overview, Component Diagram and Shared State above now describe the three views and the overlay, and DES-010 records the mechanism. The stale "single screen" wording is gone.)_
