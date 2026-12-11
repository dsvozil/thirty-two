---
gse:
  type: design
  sprint: 5
  branch: gse/sprint-05/integration
  carried_from: 4
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015]
    tested_by: []
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 5

> Two kinds of sections (deliberate split). The six **system overview** sections below are **carried over sprint to sprint** and updated in place, so the latest design.md is always complete. **DES- decisions** stay in the sprint where they were taken and are not carried.
>
> _Carried from `docs/sprints/sprint-04/design.md` (`carried_from: 4`) — system overview only. Sprint 5 is a **rules revision**: the deck becomes ranks 7–A, the engine generalises to 2–5 players, a bidding phase and a points model are added, and the table gains a history panel and a points panel. The carried overview is reconciled below (DEC-027/028/029)._

## Architecture Overview

_Carried from sprint 4; **revised in sprint 5** for the rank deck, the N-player engine, the bidding phase and the points model._

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick resolution, turn order, prediction and the points scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session** (`session.ts` — DES-005/DEC-017/DEC-029). It has no UI, no DOM, no network, no storage and no dependency on React.

Sprint 5 changes three things inside that module:
- the deck is the **common 7–A deck**, modelled as a numeric **rank 7..14** with a `rankLabel` for display (DEC-027);
- the engine generalises **in place to 2–5 players** — a deal is a per-seat map, a trick records the played cards in turn order, and turn order rotates (DEC-028);
- a **bidding phase** precedes each round and the match is scored by **points** (a hit = 10 + tricks), retiring the old rounds/tricks scoring (DEC-029).

The **UI** (`src/play/`) stays **view-only** and dispatches intents; it gains the bidding controls, a cleared table, a history panel and a points panel (REQ-010/013/014). The menu (REQ-008) gains a **player-count selector** and a **bidding-difficulty selector** (REQ-015). The **serving layer is unchanged** from sprint 4 (static-only express, DES-011) — the revision adds no server surface.

## Component Diagram

_Carried from sprint 4; **updated in sprint 5** with the bidding phase and the table/panel components._

```mermaid
graph TD
  APP["App (src/App.tsx) — owns the overlay state (menu | help | gameplay) + match settings"] --> MENU
  APP --> HELP
  APP --> PP
  MENU["Menu (src/play/Menu.tsx) — overlay: player count + bidding difficulty"] --> PP
  HELP["HelpScreen (src/play/HelpScreen.tsx) — overlay"]
  PP["PlayPage (src/play/) — view-only: hands, bidding controls, table, history, points panel"] --> S
  S["src/game/session.ts — phase machine: bidding · playerTurn · othersTurn · roundOver · matchOver"] --> RE
  T["Tests: engine + bot (s1+2), session + UI (s3), screens + policy (s4), rules revision (s5)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free: deck (rank 7..14) + N-player engine + prediction + points + bot"]
  SRV["server/ — express, static-only (unchanged, DES-011)"]
```

Dependencies flow one way only: **UI → session → engine** (`src/game/` never imports the UI — TST-018; the engine core never imports the bot — seam policy; the session never imports React — REQ-007 AC6). The screens live under `src/play/` so the structural scans cover them (DES-012).

## Interface Contracts

_Revised in sprint 5. Module `src/game/` (re-exported from `index.ts`):_

```
// --- the deck (DEC-027) ---
type Rank = 7|8|9|10|11|12|13|14        // 10=10, J=11, Q=12, K=13, A=14
type Card = { suit: Suit; rank: Rank }  // unique id = rankLabel(rank) + suit ("7H","JH","AH")
rankLabel(rank: Rank): string           // '7'|'8'|'9'|'10'|'J'|'Q'|'K'|'A' — the display label
createDeck(): Card[]                    // 4 suits × 8 ranks = 32 cards
shuffle(deck, rng): Card[]              // Fisher–Yates (DEC-002)
dealRound(deck, round, players): Record<PlayerId, Card[]>   // r cards per seat (DEC-028)
compareCards(a, b): 1 | -1              // rank, then suit rank — never equal for distinct cards

// --- the trick and the match (DEC-028) ---
type Trick = { leader: PlayerId; plays: { player: PlayerId; card: Card }[]; winner?: PlayerId }
resolveTrick(plays): PlayerId           // the highest card (rank, then suit) wins
roundFirstLeader(round, matchFirstLeader, players): PlayerId  // ROTATES around the table (REQ-005)
nextLeader(trick): PlayerId             // the winner leads the next trick

// --- prediction + points (REQ-010/011, DEC-029) ---
biddingOrder(leader, players): PlayerId[]        // from the leader's left, the leader LAST
legalBids(r, bidsSoFar): number[]                // 0..r minus the equalising value for the last bidder
validateBid(r, bidsSoFar, bid, isLast): void     // throws RuleError on the no-total-hits value when last [RVW-561]
scoreRound(bids, tricksWon): Record<PlayerId, number>  // hit → 10 + tricks, miss → tricks
scoreMatch(rounds: readonly Round[]): MatchResult   // points → tricks → draw (REQ-011) [RVW-560]

// --- the bot (REQ-006/015, DEC-013/DEC-030) ---
meanRank(cards): number                          // mean of the unseen ranks; throws RuleError on empty
decideCard(input: BotInput): Card                // legal, public information only, < 1 s
decideBid(input: BidInput): number               // legal + no-total-hits; policy = difficulty (REQ-015)

// Errors: total over valid inputs; invalid inputs rejected at the boundary with a typed RuleError (RVW-011).
```

**The interactive session** (`src/game/session.ts`, DES-005/DEC-017, **revised** DEC-029):

```
type Phase = 'bidding' | 'playerTurn' | 'othersTurn' | 'roundOver' | 'matchOver'
type Bid = { player: PlayerId; amount: number }
type MatchSession = {
  readonly players: readonly PlayerId[]                 // 2..5 (DEC-028)
  readonly human: PlayerId
  readonly round: number; readonly roundFirstLeader: PlayerId
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>   // PRIVATE — no bot hand is rendered
  readonly bids: readonly Bid[]                         // this round's bids, in order
  readonly trick: Trick | null; readonly phase: Phase
  readonly history: readonly Round[]; readonly result: MatchResult | null
  readonly roundScores: Readonly<Record<PlayerId, number>>
  readonly deck: readonly Card[]
}
startMatch(rng, playerCount, human?, difficulty?): MatchSession
placeBid(s, amount): MatchSession          // human bids (engine validates)
botStep(s): MatchSession                   // advances one bot (bid or play) per call
// Pure selectors the UI reads (it derives no rule — REQ-007 AC6):
actingSide(session): PlayerId | null       // whose turn to bid or play, or null at matchOver
legalBids(session): number[]               // the human's legal bid values (UI never offers the equalising one)
tricksWon(session): Record<PlayerId, number>
scoredPoints(session): Record<PlayerId, number>
```

**Sprint 5 — the screens / menu** (`src/App.tsx` + `src/play/`, DES-010/REQ-008):
The `<App/>` overlay state (`Screen = 'menu' | 'help' | null`) is unchanged in shape; the **match settings** — player count (2–5) and bidding difficulty (REQ-015) — are held alongside it and passed into `startMatch`.

## Data Model

_Carried from sprint 4; **revised in sprint 5** (rank, N players, bids, points)._

| Type | Shape | Notes |
|------|-------|-------|
| `Suit` | `'H' \| 'D' \| 'S' \| 'C'` | rank: ♥=1 < ♦=2 < ♠=3 < ♣=4 |
| `Rank` | `7..14` | **sprint 5** — 10=10, J=11, Q=12, K=13, A=14 (DEC-027); display via `rankLabel` |
| `Card` | `{ suit: Suit; rank: Rank }` | unique id `rankLabel+suit` e.g. `"7H"`, `"JH"` |
| `PlayerId` | `string` (alias) | role-agnostic `Player1`…`Player5` (DEC-009/DEC-028) |
| `Deal` | `Record<PlayerId, Card[]>` | **sprint 5** — per-seat hands (DEC-028) |
| `Trick` | `{ leader; plays: {player;card}[]; winner? }` | **sprint 5** — ordered plays, 2–5 cards |
| `Bid` | `{ player: PlayerId; amount: number }` | **sprint 5** — 0..*r* (REQ-010) |
| `Round` | `{ number; tricks: Trick[]; bids: Bid[]; scores: Record<PlayerId, number> }` | |
| `MatchResult` | `{ points; tricksWon; result }` | **sprint 5** — points → tricks → draw (REQ-011) |
| `Difficulty` | `'expected' \| 'simple'` | **sprint 5** — the bidding difficulty (REQ-015) |
| `Rng` | `() => number` in `[0,1)` | injected; seedable (DEC-002) |
| `BotInput` / `BidInput` | `{ hand; unseen; played? }` / `{ hand; unseen; r; bidsSoFar; difficulty; isLast }` | the bot's view — public info only (REQ-006) [RVW-561] |
| `Phase` | `'bidding' \| 'playerTurn' \| 'othersTurn' \| 'roundOver' \| 'matchOver'` | **sprint 5** — adds `bidding`; `othersTurn` replaces `botTurn` |
| `MatchSession` | see Interface Contracts | **sprint 5** — N players + bids + round scores |
| `Screen` | `'menu' \| 'help' \| null` | unchanged (DES-010) |

## Shared State

_Carried from sprint 4; **extended in sprint 5** with the match settings._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `overlay` | `App` owns it; `Menu`/`HelpScreen` receive it as props | a single `useState<Screen>` (DES-010) | one source of truth for which layer covers the board | REQ-008, REQ-009 |
| `match_settings` | `App` owns it; `Menu` sets it; passed into `startMatch` | a small `useState` (`{ playerCount, difficulty }`) beside `overlay` | the match must start with the chosen player count and difficulty | REQ-008, REQ-012, REQ-015 |
| `match_view` | `PlayPage` and its children | a single React `useReducer` in the container | the hands, the bids, the current trick, whose turn, the history and the points must agree | REQ-007, REQ-010, REQ-013, REQ-014 |

The `match_view` sits **below** the overlay and is not remounted when the overlay opens/closes, so a live match is preserved (REQ-008). The session remains **immutable** (DES-005).

## Technology Choices

_Carried from sprint 4; **extended in sprint 5**._

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest**. **No new dependency** (DEC-018).
- The engine stays **framework-free** (DEC-001; TST-018); the bot stays **local and rule-based** (REQ-006 AC4; TST-029).
- Coverage floor ≥ 60 % lines on `src/game/**` (REQ-102) and `src/play/**` (RVW-114).
- **The UI:** React 19 + Vite; `@testing-library/react` + jsdom. **No router** and **no new dependency** (DEC-018); the rank labels (incl. `10`, `J`, `Q`, `K`, `A`) render as text in `cardFace.ts`.
- **Sprint 5 — deck:** no card asset or font; ranks render as their label (`rankLabel`), so **no new dependency** (DEC-027).
- **Accessibility:** unchanged approach — contrast via the in-repo WCAG test (declared + composed pairs), keyboard reachability via Testing Library, focus **visibility** a manual check (no axe-core — DEC-018). The new bidding controls are keyboard-operable (REQ-103).

## Design Decisions

_Sprint 5 decisions (DES-013..DES-017). Earlier sprints' DES- stay in their own sprint folders._

### DES-013 — The deck is a numeric rank 7..14 with a `rankLabel` (DEC-027)

- **Decision:** `CardValue 1..8` → `Rank = 7..14` (J=11…A=14); card ids are `rankLabel+suit`; comparison and the bot mean stay numeric.
- **Rationale:** the model matches the common deck; the comparison rule is unchanged, so only the representation and labels move.
- **Traces:** implements REQ-001, REQ-002; decided_by DEC-027; impacts TASK-019. **Gate-tier.**

### DES-014 — The engine generalises in place to 2–5 players (DEC-028)

- **Decision:** a deal is a per-seat `Record<PlayerId, Card[]>`; a `Trick` records the ordered plays; `resolveTrick` returns the highest card's owner; turn order rotates; the session tracks every seat.
- **Rationale:** one engine, one rule set (DEC-001); the two-player case is N=2.
- **Traces:** implements REQ-001, REQ-002, REQ-005, REQ-007, REQ-012; decided_by DEC-028; impacts TASK-025. **Gate-tier.**

### DES-015 — A bidding phase precedes each round; the match is scored by points (DEC-029)

- **Decision:** `Phase` gains `bidding`; bidding runs from the leader's left to the leader (last); the last bidder cannot equalise the total (UI-unselectable + engine `RuleError`); scoring is points (hit = 10 + tricks); `MatchResult` is by points → tricks → draw. REQ-003 retired.
- **Rationale:** one scoring model; the bidding phase is a small extension of the existing phase machine (DES-005).
- **Traces:** implements REQ-010, REQ-011; decided_by DEC-029; impacts TASK-007. **Gate-tier.**

### DES-016 — Two bot bid policies behind a bidding-difficulty setting (DEC-030)

- **Decision:** `decideBid` implements **expected-tricks** (cards whose rank strictly beats the unseen mean) and **simple** (⌊*r*/2⌋), selected by a `Difficulty`; both clamp to 0..*r* and adjust off an equalising total when last. The menu gains the selector (REQ-015).
- **Rationale:** reuses the bot's "beats the mean" signal; a player-facing difficulty is a small, testable addition.
- **Traces:** implements REQ-006 AC8, REQ-015; decided_by DEC-030; impacts TASK-007. **Inform-tier.**

### DES-017 — The table UX: a cleared table, a history panel and a points panel (REQ-013/014)

- **Decision:** after a trick resolves, `PlayPage` clears the table and appends the trick to a **history panel**; the **trick count** shows behind a **labelled, `aria-expanded` disclosure** ("Tricks ▾", collapsed by default); a **points panel** shows the running points and the current bids, replacing the round-winner display. View-only; the session exposes `history`, `tricksWon`, `scoredPoints`, `roundResults`.
- **Rationale:** the table stays readable and the prediction outcome is visible; no rule logic moves into the view (REQ-007 AC6).
- **Traces:** implements REQ-007, REQ-013, REQ-014; impacts TASK-026, TASK-027. **Inform-tier.**

## Security Notes

_Design-layer security pass (Step 5.5 — security-auditor)._

**Verdict: no new surface.** Sprint 5 is a **client-only rules revision** — it adds no network call, no persistence, no server route and no new dependency (the serving layer is unchanged from DES-011; DEC-018 holds). The deck model, the N-player engine, the bidding phase and the two panels all run in the browser over in-memory state.

- The bot's hidden information rule is **preserved**: no bot hand or bid secret crosses into the DOM beyond what is public (REQ-007 AC7; the bids themselves are public by REQ-010 AC1).
- No user input reaches a filesystem path, a subprocess or a server; the only new input is a bid integer, validated by the engine (`validateBid` → `RuleError`) and clamped to `0..r`.
- **[Inform]** The security pass is run inline for this sprint (no new trust boundary; spawning a dedicated auditor adds no signal — a deliberate, recorded lightweight pass). Any residual item is captured at the code review.

## Inform-tier Decisions

- **Rank labels render as text** (`rankLabel`), not images or a card font — no new dependency (DEC-018/027).
- **`othersTurn` replaces `botTurn`** in `Phase` — with N players the generic name is honest.
- **The no-total-hits value is UI-unselectable _and_ engine-rejected** (defence in depth, RVW-304).
- **The bidding-difficulty default is "expected"** (the smarter bid), so a first match is not trivially easy.
- **The points panel's trick count sits behind a labelled, `aria-expanded` disclosure** ("Tricks ▾"), collapsed by default; **the history panel lists the finished tricks and is always visible** (corrected at FIX, RVW-563).

## Open Questions

_Open **design** questions needing resolution. Only `status: pending` questions are carried from the previous sprint._

_None pending. (OQ-005 and OQ-006 — raised in REQS — are **resolved at DESIGN**: DEC-030 fixes the two bid policies + the difficulty setting (REQ-015); DEC-027 fixes the rank 7..14 model. Both resolutions are recorded in place in `docs/sprints/sprint-05/reqs.md`.)_
