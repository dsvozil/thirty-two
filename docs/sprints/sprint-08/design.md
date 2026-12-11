---
gse:
  type: design
  sprint: 8
  branch: gse/sprint-08/integration
  carried_from: 7
  traces:
    derives_from: [TASK-037, TASK-028, TASK-038, TASK-009, TASK-035, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046]
    implements: [REQ-016, REQ-017, REQ-106, REQ-018, REQ-019, REQ-020, REQ-107, REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-105]
    tested_by: []
    decided_by: [DEC-034, DEC-035]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 8

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 7. It holds the **six system overview sections only** (carried over sprint to sprint and updated in place, so the latest design.md is always complete), carried from `docs/sprints/sprint-07/design.md` (`carried_from: 7`). **No `DES-` decisions are carried** — they stay in the sprint where they were taken (sprint 7's are DES-021..023). The next `/gse:design` reconciles this overview to the delivered system.
>
> _Sprint 7 (the final sprint) delivered **v0.7.0**: the **online-multiplayer epic** (sprint 6) is unchanged, and on top of it sit the **mobile UI**, the **LLM opponent** (a client-side adapter), the **pyramid rounds** (per-round reshuffle; `1..M, M..1`), the **blind round 1**, the **online lobby** (seats + bots) and the hardening (CSP + non-root). The overview below describes the delivered system — the local game, the sprint-6 online layer, **and** the sprint-7 client LLM adapter (the architecture note the LLM adapter must appear in)._

## Architecture Overview

The system has **two modes** sharing one pure rule core, plus a **client-side LLM opponent policy**.

**The core** — one **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick resolution, turn order, prediction and the points scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session** (`session.ts` — DES-005/DEC-017/DEC-029). It has no UI, no DOM, no network, no storage and no dependency on React; the deck is the common **rank 7..14** model (DEC-027) and the engine generalises to **2–5 players** (DEC-028), with a **bidding phase** and **points** scoring (DEC-029). Since sprint 7 a match plays a **pyramid** of rounds — the deck is **reshuffled each round** so round *r* deals *r* cards per seat from a full deck, and the round card counts run `1..M, M..1` (the peak twice) with **`M = min(8, ⌊32/players⌋)`** (a per-round reshuffle relaxes "no card twice across the match" to **per-round** distinctness).

**The local mode** — `src/play/` (view-only) over `<App/>`'s overlay state; the match lives entirely in the browser; the **serving layer is static** (express serves `dist/client`, DES-011). `REQ-105`'s client-only rule applies to it, with **two** listed exceptions in `src/`: the online client (DEC-032) and the sprint-7 LLM adapter `src/game/llm.ts` (a second `src/` network module not yet enumerated by REQ-105 — RVW-809). Round 1 shows the **left neighbour's hand** before bidding (REQ-020/DES-023), then reverts to the player's own hand for play. The UI gained a **mobile breakpoint** (< 480 px; one responsive breakpoint, CSS only — DES-021).

**The online mode (sprint 6)** — a **stateful, server-authoritative** layer `server/online/` (`db.ts`, `room.ts`, `router.ts`) holds the full `MatchSession`. The **same pure engine runs server-side, unchanged** (DEC-001): intents (`play` / `bid`) are validated against it, and its `RuleError` is the rejection boundary. The server pushes each client **only that player's projection** over **Server-Sent Events** — a player's hand is **never** serialised to the opponent's client (the hidden-state invariant, DES-019). Match state is persisted in a **`node:sqlite`** store (REQ-106), with a TTL sweep reclaiming stale rooms (the store is **ephemeral in the container** — an open item → open-questions.md OQ-008). The client side is thin: `src/online/` (`client.ts`, `protocol.ts`) POSTs intents and renders the pushed view; the menu (REQ-008) gains a separate **"Play online"** mode (REQ-017/DES-020). Since sprint 7 the lobby lets the creator pick the **seat count (2–5) and the bot count** (TASK-046).

**The LLM opponent (sprint 7)** — a **client-side adapter** `src/game/llm.ts` (DES-022) sits **behind the existing bot seam**: it exposes the same card-choice signature as `decideCard`, calls the model provider **directly from the browser** with a **player-supplied key held in memory only** (never stored, logged, rendered, put in a URL, or proxied through the project's server — REQ-107), and on **any** failure (no key / network error / non-2xx / unparsable / out-of-hand) **falls back to the rule-based bot**. The outgoing prompt carries **public information only** (never the human's hand). The browser-direct call requires the served **CSP** to allow the provider origin (`connect-src … https://api.openai.com`) — and the provider's **CORS** policy is the remaining gate (open-questions.md OQ-007).

## Component Diagram

```mermaid
graph TD
  APP["App (src/App.tsx) — overlay state (menu | help | gameplay) + match settings + mode"] --> MENU
  APP --> HELP
  APP --> PP
  APP --> OL
  MENU["Menu (src/play/Menu.tsx) — overlay: player count + bidding difficulty + 'Play online'"] --> PP
  MENU --> OL
  HELP["HelpScreen (src/play/HelpScreen.tsx) — overlay"]
  PP["PlayPage (src/play/) — view-only local: hands, bidding, table, history, points panel; mobile breakpoint"] --> S
  S --> LLM
  LLM["src/game/llm.ts — client-side LLM adapter: player key in memory; browser to provider direct; falls back to decideCard (REQ-019/107)"] --> PROVIDER["api.openai.com (CORS)"]
  LLM --> RE
  OL["src/online/ (client.ts, protocol.ts) — thin online client: POST intents, render the pushed projection; lobby (seats + bots)"] --> SRV
  S["src/game/session.ts — phase machine: bidding · playerTurn · othersTurn · roundOver · matchOver"] --> RE
  SRV["server/online/ (db.ts, room.ts, router.ts) — server-authoritative: SSE push, create/join, intents"] --> RE
  SRV --> STORE
  STORE["node:sqlite store (rooms table; TTL sweep) — ephemeral in the container"]
  T["Tests: engine + bot (s1+2), session + UI (s3), screens + policy (s4), rules revision (s5), online (s6), mobile + LLM + pyramid (s7)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free: deck (rank 7..14) + N-player engine + prediction + points + pyramid rounds + bot (runs both client- and server-side)"]
  SRV --> STATIC["server/ — express: static host (dist/client, DES-011) + the online API + the CSP (DEC-032)"]
  STATIC --> RE
```

Dependencies flow one way only: **UI → session → engine**, **online client → server → engine**, and **the LLM adapter → provider** (`src/game/` never imports the UI — TST-018; the engine core never imports the bot — seam policy; the session never imports React — REQ-007 AC6; the online layer imports rules only from `src/game/` and never re-implements one — TST-085). The screens live under `src/play/` so the structural scans cover them (DES-012).

## Interface Contracts

_Module `src/game/` (re-exported from `index.ts`):_

```
// --- the deck (DEC-027) ---
type Rank = 7|8|9|10|11|12|13|14        // 10=10, J=11, Q=12, K=13, A=14
type Card = { suit: Suit; rank: Rank }  // unique id = rankLabel(rank) + suit ("7H","JH","AH")
rankLabel(rank: Rank): string           // '7'|'8'|'9'|'10'|'J'|'Q'|'K'|'A' — the display label
createDeck(): Card[]                    // 4 suits × 8 ranks = 32 cards
shuffle(deck, rng): Card[]              // Fisher–Yates (DEC-002); RE-RUN after each round (pyramid reshuffle)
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
validateBid(r, bidsSoFar, bid, isLast): void     // throws RuleError on the no-total-hits value when last
scoreRound(bids, tricksWon): Record<PlayerId, number>  // hit → 10 + tricks, miss → tricks
scoreMatch(rounds: readonly Round[]): MatchResult   // points → tricks → draw (REQ-011)

// --- the pyramid rounds (sprint 7, REQ-001) ---
roundCardCounts(players): number[]      // 1..M, M..1 (peak twice); M = min(8, floor(32/players))  e.g. 4 players -> 16 rounds

// --- the bot (REQ-006/015, DEC-013/DEC-030) ---
meanRank(cards): number                          // mean of the unseen ranks; throws RuleError on empty
decideCard(input: BotInput): Card                // legal, public information only, < 1 s
decideBid(input: BidInput): number               // legal + no-total-hits; policy = difficulty (REQ-015)

// --- the LLM adapter (sprint 7, REQ-019/107 — DES-022) ---
decideCardWithLlm(input: BotInput, key: string): Promise<Card>   // browser→provider; on any failure -> decideCard(input); key memory-only
visibleHandFor(session, player): Card[]          // round 1 -> the seat to the left's hand; rounds 2+ -> own hand (REQ-020/DES-023)

// Errors: total over valid inputs; invalid inputs rejected at the boundary with a typed RuleError.
```

**The interactive session** (`src/game/session.ts`, DES-005/DEC-017/DEC-029): the phase machine (`bidding | playerTurn | othersTurn | roundOver | matchOver`), the N-player `MatchSession` (players, human, hands — PRIVATE, bids, trick, history, result, roundScores, deck), and the steps `startMatch` / `placeBid` / `botStep` with the pure selectors (`actingSide`, `legalBids`, `tricksWon`, `scoredPoints`, `visibleHandFor`). **The server reuses this exact module** — there is no server-side rule copy.

**The online layer** (`server/online/`, DES-018/019, DEC-032/033):

```
POST /api/online/rooms                 // create (carries playerCount + bots) → { code }   (CSPRNG code)
POST /api/online/rooms/{code}/join     // join → { token }             (room-scoped, sha-256 hashed at rest)
GET  /api/online/rooms/{code}/events   // SSE stream → THIS player's projection only (no opponent hand)
POST /api/online/rooms/{code}/play     // an intent — validated through src/game/ (RuleError → 400)
POST /api/online/rooms/{code}/bid      // an intent — no-total-hits enforced by the engine
// projection = { yourHand, table, bids, history, phase, points } — never the opponent's cards
// a TTL sweep reclaims stale rooms (default 30 min); a max-rooms cap + a per-room SSE cap bound DoS
```

**The online client** (`src/online/client.ts` — one of the two network modules in `src/`): opens the SSE stream, POSTs intents with `Authorization: Bearer`, and renders the server's projection. `protocol.ts` declares the shared projection type (a compile-time contract test guards drift). The **lobby** (sprint 7) sends `playerCount` + `bots` on room create and shows the free human seats + the room code.

**The LLM adapter** (`src/game/llm.ts` — the other `src/` network module, sprint 7): the browser calls the provider directly with the in-memory key and returns a card choice like `decideCard`; on any failure it delegates to `decideCard`. The key is never persisted or proxied (REQ-107). The served **CSP** must allow the provider origin (`connect-src`).

**The screens / menu** (`src/App.tsx` + `src/play/`, DES-010/DES-020/REQ-008/REQ-017): the overlay state is `Screen = 'menu' | 'help' | null`; the match settings (player count 2–5, bidding difficulty — REQ-015, and an LLM-key field / display names — sprint 7) are held alongside it. The menu also offers **Play online**, which opens the online lobby (create/join by code) → the online match view; the local-match mode is untouched.

## Data Model

| Type | Shape | Notes |
|------|-------|-------|
| `Suit` | `'H' \| 'D' \| 'S' \| 'C'` | rank: ♥=1 < ♦=2 < ♠=3 < ♣=4 |
| `Rank` | `7..14` | 10=10, J=11, Q=12, K=13, A=14 (DEC-027); display via `rankLabel` |
| `Card` | `{ suit: Suit; rank: Rank }` | unique id `rankLabel+suit` e.g. `"7H"`, `"JH"` |
| `PlayerId` | `string` (alias) | role-agnostic `Player1`…`Player5` (DEC-009/DEC-028) |
| `Deal` | `Record<PlayerId, Card[]>` | per-seat hands (DEC-028) |
| `Trick` | `{ leader; plays: {player;card}[]; winner? }` | ordered plays, 2–5 cards |
| `Bid` | `{ player: PlayerId; amount: number }` | 0..*r* (REQ-010) |
| `Round` | `{ number; tricks: Trick[]; bids: Bid[]; scores: Record<PlayerId, number> }` | |
| `MatchResult` | `{ points; tricksWon; result }` | points → tricks → draw (REQ-011) |
| `Difficulty` | `'expected' \| 'simple'` | the bidding difficulty (REQ-015) |
| `Rng` | `() => number` in `[0,1)` | injected; seedable (DEC-002); re-seeded per round for the pyramid reshuffle |
| `BotInput` / `BidInput` | `{ hand; unseen; played? }` / `{ hand; unseen; r; bidsSoFar; difficulty; isLast }` | the bot's view — public info only (REQ-006) |
| `Phase` | `'bidding' \| 'playerTurn' \| 'othersTurn' \| 'roundOver' \| 'matchOver'` | the session state machine |
| `MatchSession` | see Interface Contracts | N players + bids + round scores + history + the pyramid round list |
| `LlmKey` | `string` (**in memory only**) | **sprint 7** — the player-supplied provider key; never persisted/logged/rendered/proxied (REQ-107) |
| `Room` | `{ code; state (serialised session); updatedAt; tokenHashes }` | **sprint 6** — the server-authoritative match row; `updatedAt` drives the TTL sweep; tokens stored **hashed** (SHA-256, never plaintext — TST-084) |
| `Projection` | `{ yourHand; table; bids; history; phase; points }` | **sprint 6** — the per-player view pushed over SSE; the opponent's cards are **never** included (DES-019) |
| `Screen` | `'menu' \| 'help' \| null` | overlay state (DES-010) |

## Shared State

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `overlay` | `App` owns it; `Menu`/`HelpScreen` receive it as props | a single `useState<Screen>` (DES-010) | one source of truth for which layer covers the board | REQ-008, REQ-009 |
| `match_settings` | `App` owns it; `Menu` sets it; passed into `startMatch` | a small `useState` (`{ playerCount, difficulty, displayNames, llmKey }`) beside `overlay` | the match must start with the chosen player count, difficulty, names and opponent mode | REQ-008, REQ-012, REQ-015, REQ-019 |
| `match_view` | `PlayPage` and its children | a single React `useReducer` in the container | the hands, the bids, the current trick, whose turn, the history and the points must agree | REQ-007, REQ-010, REQ-013, REQ-014 |
| **`llm_key`** | `src/game/llm.ts` holds it **in memory for the match**; never reaches storage or the project's server | a component/page-scoped value passed to the adapter per call | **sprint 7** — the key must never be persisted or proxied (REQ-107) | REQ-019, REQ-107 |
| **`room_state`** | the **server** (`server/online/`) is the single owner; online clients hold only a read-only projection | the authoritative `MatchSession` serialised in the `node:sqlite` `Room` row; each client receives its own **Projection** over SSE | **sprint 6** — the server is authoritative over the hidden state; the client must never see another player's hand (REQ-016 AC5, DES-019) | REQ-016, REQ-106 |

The local `match_view` sits **below** the overlay and is not remounted when the overlay opens/closes, so a live match is preserved (REQ-008). The session remains **immutable** (DES-005). In the online mode the server holds the state; the browser is a view. The **LLM key** is the one piece of state that must stay in memory only (REQ-107).

## Technology Choices

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** (+ `@testing-library/react`, `supertest`). **No new dependency** (DEC-018/DEC-033).
- The engine stays **framework-free** (DEC-001; TST-018) and is reused **server-side unchanged**; the bot stays **local and rule-based** (REQ-006 AC4; TST-029) and is the **fallback** for the LLM adapter.
- Coverage floor ≥ 60 % lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), and `server/online/**` (extended at sprint 6).
- **The UI:** React 19 + Vite; `@testing-library/react` + jsdom. **No router** and **no new dependency** (DEC-018); the rank labels render as text in `cardFace.ts`; the **mobile layout is one CSS breakpoint** (`< 480 px`, DES-021).
- **The online channel:** **Server-Sent Events** (express-native) for server→client pushes + plain `POST` for intents — **no new dependency** (DEC-033).
- **The store:** **`node:sqlite`** (Node 22 built-in) — the rooms table + per-room state; **experimental**, on a floating `node:22-alpine`; the DB is **ephemeral in the container** (→ open-questions.md OQ-008).
- **The LLM call (sprint 7):** a browser `fetch` to the provider (OpenAI-compatible), the key sent only as an `Authorization` header; **no server proxy** and **no new dependency**; the served **CSP** allows the pinned provider origin (`connect-src`). The provider's **CORS** policy is the remaining gate (open-questions.md OQ-007).
- **The host:** express serves `dist/client` (DES-011) **and** the online API (REQ-016); a restrictive **CSP** is set on served documents, and the container runs as a **non-root user** (sprint 7, TASK-031/032); the starter's unauthenticated `/api/*` surface remains gone (REQ-105).
- **Accessibility:** unchanged approach — contrast via the in-repo WCAG test (declared + composed pairs), keyboard reachability via Testing Library, focus **visibility** a manual check (no axe-core — DEC-018); mobile adds a ≥ 44 px touch-target target (REQ-018).
