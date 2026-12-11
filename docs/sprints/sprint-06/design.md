---
gse:
  type: design
  sprint: 6
  branch: gse/sprint-06/integration
  carried_from: 5
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015]
    tested_by: []
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 6

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 5. It holds the **six system overview sections only** (carried over sprint to sprint and updated in place, so the latest design.md is always complete), carried from `docs/sprints/sprint-05/design.md` (`carried_from: 5`). **No `DES-` decisions are carried** — they stay in the sprint where they were taken. The next `/gse:design` reconciles this overview to the delivered system.
>
> _Sprint 5 was a **rules revision**: the deck became ranks 7–A, the engine generalised to 2–5 players, a bidding phase and a points model were added, and the table gained a history panel and a points panel. The overview below reflects that delivered state._

## Architecture Overview

One **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick resolution, turn order, prediction and the points scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session** (`session.ts` — DES-005/DEC-017/DEC-029). It has no UI, no DOM, no network, no storage and no dependency on React.

Sprint 5 changed three things inside that module:
- the deck is the **common 7–A deck**, modelled as a numeric **rank 7..14** with a `rankLabel` for display (DEC-027);
- the engine generalises **in place to 2–5 players** — a deal is a per-seat map, a trick records the played cards in turn order, and turn order rotates (DEC-028);
- a **bidding phase** precedes each round and the match is scored by **points** (a hit = 10 + tricks), retiring the old rounds/tricks scoring (DEC-029).

The **UI** (`src/play/`) stays **view-only** and dispatches intents; it gains the bidding controls, a cleared table, a history panel and a points panel (REQ-010/013/014). The menu (REQ-008) gains a **player-count selector** and a **bidding-difficulty selector** (REQ-015). The **serving layer is unchanged** from sprint 4 (static-only express, DES-011) — the revision adds no server surface.

## Component Diagram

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

_Module `src/game/` (re-exported from `index.ts`):_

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

**The screens / menu** (`src/App.tsx` + `src/play/`, DES-010/REQ-008):
The `<App/>` overlay state (`Screen = 'menu' | 'help' | null`) shape is unchanged; the **match settings** — player count (2–5) and bidding difficulty (REQ-015) — are held alongside it and passed into `startMatch`.

## Data Model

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

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `overlay` | `App` owns it; `Menu`/`HelpScreen` receive it as props | a single `useState<Screen>` (DES-010) | one source of truth for which layer covers the board | REQ-008, REQ-009 |
| `match_settings` | `App` owns it; `Menu` sets it; passed into `startMatch` | a small `useState` (`{ playerCount, difficulty }`) beside `overlay` | the match must start with the chosen player count and difficulty | REQ-008, REQ-012, REQ-015 |
| `match_view` | `PlayPage` and its children | a single React `useReducer` in the container | the hands, the bids, the current trick, whose turn, the history and the points must agree | REQ-007, REQ-010, REQ-013, REQ-014 |

The `match_view` sits **below** the overlay and is not remounted when the overlay opens/closes, so a live match is preserved (REQ-008). The session remains **immutable** (DES-005).

## Technology Choices

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest**. **No new dependency** (DEC-018).
- The engine stays **framework-free** (DEC-001; TST-018); the bot stays **local and rule-based** (REQ-006 AC4; TST-029).
- Coverage floor ≥ 60 % lines on `src/game/**` (REQ-102) and `src/play/**` (RVW-114).
- **The UI:** React 19 + Vite; `@testing-library/react` + jsdom. **No router** and **no new dependency** (DEC-018); the rank labels (incl. `10`, `J`, `Q`, `K`, `A`) render as text in `cardFace.ts`.
- **Deck:** no card asset or font; ranks render as their label (`rankLabel`), so **no new dependency** (DEC-027).
- **Accessibility:** unchanged approach — contrast via the in-repo WCAG test (declared + composed pairs), keyboard reachability via Testing Library, focus **visibility** a manual check (no axe-core — DEC-018). The bidding controls are keyboard-operable (REQ-103).


## Design Decisions

### DES-018 — A stateful online server, server-authoritative (DEC-032)

- **Decision:** `server/` gains an online layer (`server/online/`): an SSE endpoint (`GET /api/online/rooms/{code}/events`) pushing each client its own filtered view, and intent endpoints (`POST /api/online/rooms/{code}/play|bid`). The rule engine (`src/game/`) runs **server-side** on the authoritative state, unchanged. The local-match mode keeps the sprint-5 static host path.
- **Rationale:** only the server can hide the opponent's hand (REQ-016 AC5) and persist the match (REQ-106); the engine is already pure and portable (DEC-001).
- **Traces:** implements REQ-016, REQ-106; decided_by DEC-032; impacts TASK-028, TASK-037. **Gate-tier.**

### DES-019 — The trust model: per-player filtered views, no hidden state crosses

- **Decision:** the server holds the full `MatchSession`; each SSE push carries a **per-player projection** (that player's hand + the public table/bids/history) — the opponent's hand is never serialised to a client. Intents are validated server-side with the engine's `RuleError`. Rooms are keyed by an unguessable code; a reconnect token reseats a player.
- **Rationale:** minimises the attack surface (no client trust) and satisfies REQ-016 AC5.
- **Traces:** implements REQ-016; decided_by DEC-032/DEC-033; impacts TASK-028. **Gate-tier (security).**

### DES-020 — The menu gains a separate "Play online" mode (REQ-017)

- **Decision:** the menu offers **Play online** alongside **Start match**; it opens a small lobby (create a room → show its code; or join by code), then the online match view (a thin client over the SSE stream). The local match is untouched.
- **Rationale:** the online mode is a distinct feature; the menu is the entry (REQ-008).
- **Traces:** implements REQ-017, REQ-008; impacts TASK-038. **Inform-tier.**

## Security Notes

_Design-layer pass (Step 5.5). **HIGH-scrutiny** — this sprint reverses the client-only posture._ The new surface: an SSE endpoint, intent endpoints, a room registry, and a SQLite store. Focus for the security review: **room-code guessability** (use a CSPRNG code), **identity** (a room-scoped token, not a global account), **input validation** (bids/cards through the engine's `RuleError`), **hidden-state leakage** (the per-player projection — the single most important invariant), **DoS** (bound rooms + SSE connections), and **SQL** (parameterised statements only).
