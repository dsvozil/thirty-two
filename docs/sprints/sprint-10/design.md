---
gse:
  type: design
  sprint: 10
  branch: gse/sprint-10/integration
  carried_from: 9
  traces:
    derives_from: [PLN-009]
    implements: []
    tested_by: []
    decided_by: [DEC-045, DEC-046, DEC-048, DEC-050]
  status: seeded
  created: "2026-12-12"
  updated: "2026-12-12"
---

# Design — Sprint 10

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the
> close of sprint 9. It holds the **six system-overview sections only** (carried over sprint to
> sprint and **updated in place**, so the latest design.md is always complete), carried from
> `docs/sprints/sprint-09/design.md` (`carried_from: 9`) and reconciled to the **v0.9.0** system.
> **No `DES-` decisions are carried** — they stay in the sprint where they were taken (sprint 9's
> are DES-035/036). Sprint 9 ran `/gse:design`: it reconciled this overview and appended the
> "Leave a like" guestbook (DES-035/036; DEC-045/046); its content is now folded into the six
> sections below.

## Architecture Overview

The system has **two modes** sharing one pure rule core, plus a **client-side LLM opponent policy**,
and — since sprint 9 — a **server-side public guestbook**.

**The core** — one **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick resolution, turn order, prediction and the points scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session** (`session.ts` — DES-005/DEC-017/DEC-029). It has no UI, no DOM, no network, no storage and no dependency on React; the deck is the common **rank 7..14** model (DEC-027) and the engine generalises to **2–5 players** (DEC-028), with a **bidding phase** and **points** scoring (DEC-029). A match plays a **pyramid** of rounds — the deck is **reshuffled each round** so round *r* deals *r* cards per seat from a full deck, and the round card counts run `1..M, M..1` (the peak twice) with **`M = min(8, ⌊32/players⌋)`**.

**The local mode** — `src/play/` (view-only) over `<App/>`'s overlay state; the match lives entirely in the browser; the **serving layer is static** (express serves `dist/client`, DES-011). `REQ-105`'s client-only rule applies to it, with **three** listed exceptions in `src/`: the online client (`src/online/client.ts`, DEC-032), the LLM adapter (`src/game/llm.ts`, REQ-019/DEC-042) and the likes client (`src/likes/client.ts`, REQ-021/DEC-045). **Round 1 and the final round** are **blind**: during bidding the player sees **all opponents' hands** face-up (REQ-020/DES-025) and not their own, reverting to their own hand for play; the rule-based bot's blind bid reads the seat's **left neighbour's** hand (`visibleHandFor`). The UI gained a **mobile breakpoint** (< 480 px; one responsive breakpoint, CSS only — DES-021).

**The online mode (sprint 6)** — a **stateful, server-authoritative** layer `server/online/` (`db.ts`, `room.ts`, `router.ts`) holds the full `MatchSession`. The **same pure engine runs server-side, unchanged** (DEC-001): intents (`play` / `bid`) are validated against it, and its `RuleError` is the rejection boundary. The server pushes each client **only that player's projection** over **Server-Sent Events** — a player's hand is **never** serialised to the opponent's client (the hidden-state invariant, DES-019). Match state is persisted in a **`node:sqlite`** store (REQ-106), with a TTL sweep reclaiming stale rooms (the store is **ephemeral in the container** — REQ-016/DEC-038). The client side is thin: `src/online/` (`client.ts`, `protocol.ts`) POSTs intents and renders the pushed view; the menu (REQ-008) gains a separate **"Play online"** mode (REQ-017/DES-020). The lobby lets the creator pick the **seat count (2–5) and the bot count** (TASK-046).

**The LLM opponent (sprint 7)** — a **client-side adapter** `src/game/llm.ts` (DES-022) sits **behind the existing bot seam**: it exposes the same card-choice signature as `decideCard`, calls the model provider **directly from the browser** with a **player-supplied key held in memory only** (never stored, logged, rendered, put in a URL, or proxied through the project's server — REQ-107), and on **any** failure (no key / network error / non-2xx / unparsable / out-of-hand) **falls back to the rule-based bot**. The outgoing prompt carries **public information only** (never the human's hand). The browser-direct call requires the served **CSP** to allow the provider origin (`connect-src … https://api.openai.com`) — and the provider's **CORS** policy is the remaining gate (OQ-007 **resolved** at sprint 8: keep browser-direct, verify at TESTS — DEC-037).

**The view layer (sprints 8–9)** — sprint 8 added a **trick-result overlay** (REQ-007 AC9), a **compact pane** for hands hidden from the viewer (REQ-007 AC10), a **newest-first scrollable history** (REQ-013 AC2), an **in-match "How to play"** control (REQ-008 AC8), **seat-coloured points** (REQ-014 AC4), and extended the **blind rule** to round 1 **and the final round** (REQ-020); the online view reuses the local `src/play/` components (REQ-016 AC6). Sprint 9 made **parity structural**: a shared **`BoardChrome`** (header / progress line / How-to-play / New match) and a shared **`phrases.ts`**, the round-boundary overlay shown **online** too, an **`inert`** board + focus discipline under the overlay, and a **live region** that announces the bid and the trick result online (REQ-016 AC6). The in-match UI was made **lean**: the turn/bid/result lines are **sr-only** (only "Round N of M" is visible — TASK-071), the **history** colours every player by their seat colour (TASK-072), the **points panel** became a lean **leaderboard** (seat identity + total points — TASK-073/DEC-048), the **bid/tricks pane** is shown in **every** round incl. blind with a seat-coloured background (TASK-076/DEC-050), a small yellow marker identifies the current round's leader, the human's own bid/tricks show in the **hand pane** (TASK-075) and the **bid-vs-max** badge shows during play (TASK-077).

**The guestbook (sprint 9)** — a public, unauthenticated **"Leave a like"** overlay (`src/play/LikesDialog.tsx` + `src/likes/client.ts`) POSTs to a same-origin **`/api/likes`** served by `server/likes/` (`store.ts`, `router.ts`, on a now-shared `server/http/origin.ts` same-origin guard). Entries `{name, hearts, date}` are stored as a **JSON file on a persistent volume** (`LIKES_FILE`, default `/data/likes.json`) — the project's first **persistent** server data (DEC-045; the online rooms stay ephemeral), capped at the last **60** and served newest-first (the last **10**). It is **bounded**: server-authoritative validation, a 4 KB body cap, a per-IP token bucket and text-node rendering (DEC-046/REQ-108).

## Component Diagram

```mermaid
graph TD
  APP["App (src/App.tsx) — overlay state (menu | help | gameplay) + match settings + mode"] --> MENU
  APP --> HELP
  APP --> PP
  APP --> OL
  MENU["Menu (src/play/Menu.tsx) — overlay: player count + bidding difficulty + 'Play online' + 'Leave a like'"] --> PP
  MENU --> OL
  MENU --> LIKES
  HELP["HelpScreen (src/play/HelpScreen.tsx) — overlay"]
  PP["PlayPage (src/play/) — view-only local: hands, bidding, table, history, leaderboard; shared BoardChrome; mobile breakpoint"] --> S
  PP --> CHROME["src/play/BoardChrome.tsx + phrases.ts — shared header/badge/phrase builder (sprint 9, parity)"]
  S --> LLM
  LLM["src/game/llm.ts — client-side LLM adapter: player key in memory; browser to provider direct; falls back to decideCard (REQ-019/107)"] --> PROVIDER["api.openai.com (CORS)"]
  LLM --> RE
  OL["src/online/ (client.ts, protocol.ts) — thin online client: POST intents, render the pushed projection; shares BoardChrome"] --> SRV
  LIKES["src/likes/client.ts + src/play/LikesDialog.tsx — the guestbook client (a listed network module, DEC-045)"] --> SRV
  S["src/game/session.ts — phase machine: bidding · playerTurn · othersTurn · roundOver · matchOver"] --> RE
  SRV["server/ — express: static host + online API + the likes API + the CSP"] --> RE
  SRV --> STORE
  SRV --> LSTORE["server/likes/{store,router}.ts — JSON file on the persistent volume (LIKES_FILE), atomic writes, fail-closed; last 60"]
  SRV --> ORIGIN["server/http/origin.ts — shared same-origin guard (online + likes)"]
  STORE["node:sqlite store (rooms table; TTL sweep) — ephemeral in the container"]
  T["Tests: engine + bot (s1+2), session + UI (s3), screens + policy (s4), rules revision (s5), online (s6), mobile + LLM + pyramid (s7), UX polish + parity (s8), guestbook + parity (s9)"] --> RE
  T --> S
  RE["src/game/ — pure, framework-free: deck (rank 7..14) + N-player engine + prediction + points + pyramid rounds + bot (runs both client- and server-side)"]
  SRV --> STATIC["server/ — express: static host (dist/client, DES-011) + the CSP (DEC-032)"]
  STATIC --> RE
```

Dependencies flow one way only: **UI → session → engine**, **online client → server → engine**, **likes client → server**, and **the LLM adapter → provider** (`src/game/` never imports the UI — TST-018; the engine core never imports the bot — seam policy; the session never imports React — REQ-007 AC6; the online layer imports rules only from `src/game/` and never re-implements one — TST-085). Since sprint 8 the **online view reuses the local `src/play/` components** (DES-027) — an `src/online → src/play` edge — so parity is structural. The screens live under `src/play/` so the structural scans cover them (DES-012).

## Interface Contracts

_Module `src/game/` (re-exported from `index.ts`):_

```
// --- the deck (DEC-027) ---
type Rank = 7|8|9|10|11|12|13|14        // 10=10, J=11, Q=12, K=13, A=14
type Suit = 'D'|'H'|'C'|'S'             // strength order: ♦ < ♥ < ♣ < ♠
RANKS = [7,8,9,11,12,13,10,14]          // low-to-high strength; used for deck order
RANK_STRENGTH: 7<8<9<J<Q<K<10<A         // ordinal strength for comparison and bot averages
SUITS = ['D','H','C','S']                // low-to-high suit strength
type Card = { suit: Suit; rank: Rank }  // unique id = rankLabel(rank) + suit ("7H","JH","AH")
rankLabel(rank: Rank): string           // '7'|'8'|'9'|'10'|'J'|'Q'|'K'|'A' — the display label
createDeck(): Card[]                    // 4 suits × 8 ranks = 32 cards
shuffle(deck, rng): Card[]              // Fisher–Yates (DEC-002); RE-RUN after each round (pyramid reshuffle)
dealRound(deck, round, players): Record<PlayerId, Card[]>   // r cards per seat (DEC-028)
compareCards(a, b): 1 | -1              // rank strength, then suit strength — never equal for distinct cards

// --- the trick and the match (DEC-028) ---
type Trick = { leader: PlayerId; plays: { player: PlayerId; card: Card }[]; winner?: PlayerId }
resolveTrick(plays): PlayerId           // the highest card (rank strength, then suit strength) wins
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

// --- the blind view (sprint 8, REQ-020 — DES-025) ---
isBlindRound(roundIndex, totalRounds): boolean   // a SESSION selector: true for round 1 AND the final round; the view reads it, holds no rule (REQ-007 AC6)
visibleHandFor(session, player): Card[]          // a blind round: the seat's LEFT NEIGHBOUR's hand — the rule-based bot's blind-bid input (REQ-020 AC3)

// --- sprint-9 engine selectors + shared view seams (DEC-048/DEC-050; REQ-007 AC6) ---
trickStatus(bid, tricks): "on-track"|"over"|"under"|"done"   // the hit/over/under rule lives in the ENGINE (was re-derived in TrickResultOverlay — RVW-1011)
orderedSeats(session): PlayerId[]                // the leaderboard's ordering (points → tricks → seat) — ONE comparator (was duplicated in Scoreboard — RVW-1012)
roundComplete(session): boolean                  // a round-LEVEL fact (was inferred per-seat via .some() — RVW-1027)
displayedRound(session): Round                   // resolves the round being DISPLAYED at a roundOver/matchOver boundary (the non-final boundary bug — RVW-1036)

// Errors: total over valid inputs; invalid inputs rejected at the boundary with a typed RuleError.
```

**The interactive session** (`src/game/session.ts`, DES-005/DEC-017/DEC-029): the phase machine (`bidding | playerTurn | othersTurn | roundOver | matchOver`), the N-player `MatchSession` (players, human, hands — PRIVATE, bids, trick, history, result, roundScores, deck), and the steps `startMatch` / `placeBid` / `botStep` with the pure selectors (`actingSide`, `legalBids`, `tricksWon`, `scoredPoints`, `visibleHandFor`). **The server reuses this exact module** — there is no server-side rule copy.

**The shared view seams** (`src/play/`, sprint 9 — parity, REQ-016 AC6): `BoardChrome.tsx` (the header + progress line + How-to-play + New match, shared by the local `PlayPage` and the online view) and `phrases.ts` (the shared turn/summary phrase builder — no copy-pasted wording). Shared components also include `SeatPane`, `BlindHand`, `CardLabel`/`SuitGlyph`/`SuitText` and `SeatChip`.

**The online layer** (`server/online/`, DES-018/019, DEC-032/033):

```
POST /api/online/rooms                 // create (carries playerCount + bots) → { code }   (CSPRNG code)
POST /api/online/rooms/{code}/join     // join → { token }             (room-scoped, sha-256 hashed at rest)
GET  /api/online/rooms/{code}/events   // SSE stream → THIS player's projection only (no opponent hand)
POST /api/online/rooms/{code}/play     // an intent — validated through src/game/ (RuleError → 400)
POST /api/online/rooms/{code}/bid      // an intent — no-total-hits enforced by the engine
// projection = { yourHand, handCounts, bids, table, trick, history, roundTricks, roundScores, result, roundSize, rounds, isLastBidder, bidEqualiser, roundResults, tricksWon, lastResolvedTrick, phase, points }
// the viewer's own hand + public state only. The ONLY opponent cards ever serialised are the scoped,
// never-persisted `blindReveal`, present solely during a blind bidding window (DES-030 / DEC-041).
// a TTL sweep reclaims stale rooms (default 30 min); a max-rooms cap + a per-room SSE cap bound DoS
```

**The online client** (`src/online/client.ts` — the first of three network modules in `src/`): opens the SSE stream, POSTs intents with `Authorization: Bearer`, and renders the server's projection. `protocol.ts` declares the shared projection type (a compile-time contract test guards drift). The **lobby** (sprint 7) sends `playerCount` + `bots` on room create and shows the free human seats + the room code. Since sprint 9 the online view renders through the **shared `BoardChrome`/`phrases.ts`** and the shared seat/pane components (parity, REQ-016 AC6).

**The LLM adapter** (`src/game/llm.ts` — the second `src/` network module): the browser calls the provider directly with the in-memory key and returns a card choice like `decideCard`; on any failure it delegates to `decideCard`. The key is never persisted or proxied (REQ-107). The served **CSP** must allow the provider origin (`connect-src`).

**The likes API** (`server/likes/` — sprint 9, DES-035/036, DEC-045/046):

```
GET  /api/likes      // → { likes: Like[] }   the LAST 10, newest first
POST /api/likes      // body { name, hearts } → 201 { like }
                     //   | 400 { error }  invalid payload (server-authoritative validation)
                     //   | 413           request body > 4 KB
                     //   | 429           per-IP rate limit (≤ 5 writes / minute), nothing stored
                     //   | 403           cross-site request rejected (the shared requireSameOrigin)
// Like = { name: string (trimmed 1..40); hearts: 1|2|3; date: string (ISO-8601 UTC, SERVER-set) }
// the store keeps AT MOST the last 60; writes are ATOMIC (temp file + rename) and serialised;
// the write FAILS CLOSED — memory is committed only after a successful persist (RVW-1035, fixed at FIX).
```

**The likes client** (`src/likes/client.ts` — the third `src/` network module, DEC-045) posts via `fetch` (not a navigating form) and renders stored text as **text nodes** (never HTML). The overlay is `src/play/LikesDialog.tsx`, reachable only from the **entry menu** (not the in-match pause overlay — REQ-021 AC1).

**The screens / menu** (`src/App.tsx` + `src/play/`, DES-010/DES-020/REQ-008/REQ-017): the overlay state is `Screen = 'menu' | 'help' | null`; the match settings (player count 2–5, bidding difficulty — REQ-015, and an LLM-key field / display names — sprint 7) are held alongside it. The menu also offers **Play online** (the online lobby, create/join by code) and, since sprint 9, **Leave a like** (the guestbook overlay); the local-match mode is untouched.

## Data Model

| Type | Shape | Notes |
|------|-------|-------|
| `Suit` | `'D' \| 'H' \| 'C' \| 'S'` | strength order: ♦ < ♥ < ♣ < ♠ |
| `Rank` | `7..14` | strength order: 7 < 8 < 9 < J < Q < K < 10 < A; display via `rankLabel` |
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
| `LlmKey` | `string` (**in memory only**) | sprint 7 — the player-supplied provider key; never persisted/logged/rendered/proxied (REQ-107) |
| `Room` | `{ code; state (serialised session); updatedAt; tokenHashes }` | sprint 6 — the server-authoritative match row; `updatedAt` drives the TTL sweep; tokens stored **hashed** (SHA-256, never plaintext — TST-084) |
| `Projection` | `{ yourHand; table; bids; history; phase; points; … }` | sprint 6 — the per-player view pushed over SSE; the opponent's cards are **never** included outside a blind bidding window (DES-019/DEC-041) |
| `Screen` | `'menu' \| 'help' \| null` | overlay state (DES-010) |
| `seatColors` | `readonly string[]` + `seatColor(index): string` (`theme.ts`) | sprint 8 — the single seat-**index**→tint mapping; always paired with a seat tag/name (REQ-103, never colour alone); read by the trick-result overlay and the leaderboard. Identity is by seat **index**, not keyed by `PlayerId` (DES-026). |
| `seatTextColors` | `readonly string[]` + `seatTextColor(index): string` (`theme.ts`) | sprint 9 — the text-safe DARKER per-seat variants (TASK-072). **Alignment invariant:** `seatTextColors[index]` must stay the readable-on-tint partner of `seatColors[index]` (asserted by TST-038). |
| `Like` | `{ name: string; hearts: 1\|2\|3; date: string }` | **sprint 9** — one guestbook entry; `date` is **server-set** (ISO-8601, UTC) so it cannot be forged (DES-035) |
| `LikesFile` | `Like[]` (newest last) | **sprint 9** — the JSON on the volume (`LIKES_FILE`, default `/data/likes.json`; locally `data/likes.json`); capped at **60** |

## Shared State

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|--------------------|-----------|-----------|--------|
| `overlay` | `App` owns it; `Menu`/`HelpScreen`/`LikesDialog` receive it as props | a single `useState<Screen>` (DES-010) | one source of truth for which layer covers the board | REQ-008, REQ-009, REQ-021 |
| `match_settings` | `App` owns it; `Menu` sets it; passed into `startMatch` | a small `useState` (`{ playerCount, difficulty, displayNames, llmKey }`) beside `overlay` | the match must start with the chosen player count, difficulty, names and opponent mode | REQ-008, REQ-012, REQ-015, REQ-019 |
| `match_view` | `PlayPage` and its children | a single React `useReducer` in the container | the hands, the bids, the current trick, whose turn, the history and the points must agree | REQ-007, REQ-010, REQ-013, REQ-014 |
| **`llm_key`** | `src/game/llm.ts` holds it **in memory for the match**; never reaches storage or the project's server | a component/page-scoped value passed to the adapter per call | sprint 7 — the key must never be persisted or proxied (REQ-107) | REQ-019, REQ-107 |
| **`room_state`** | the **server** (`server/online/`) is the single owner; online clients hold only a read-only projection | the authoritative `MatchSession` serialised in the `node:sqlite` `Room` row; each client receives its own **Projection** over SSE | sprint 6 — the server is authoritative over the hidden state; the client must never see another player's hand (REQ-016 AC5, DES-019) | REQ-016, REQ-106 |
| **`likes_store`** | the **server** (`server/likes/store.ts`) is the single writer; the overlay reads via `GET /api/likes` | the in-memory array loaded once at boot + the JSON file on the volume; `addLike` persists atomically and commits memory only after a successful write | sprint 9 — the guestbook is **server-authoritative**; the browser is UX only (REQ-021/REQ-108, DEC-046) | REQ-021, REQ-108 |

The local `match_view` sits **below** the overlay and is not remounted when the overlay opens/closes, so a live match is preserved (REQ-008). The session remains **immutable** (DES-005). In the online mode the server holds the state; the browser is a view. The **LLM key** is the one piece of state that must stay in memory only (REQ-107); the **likes store** is the one piece of **persistent** user data on the server (DEC-045).

## Technology Choices

- **TypeScript (strict)** on the course `webapp-ts` stack; **Vitest** (+ `@testing-library/react`, `supertest`). **No new dependency** (DEC-018/DEC-033).
- The engine stays **framework-free** (DEC-001; TST-018) and is reused **server-side unchanged**; the bot stays **local and rule-based** (REQ-006 AC4; TST-029) and is the **fallback** for the LLM adapter.
- Coverage floor ≥ 60 % lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), `server/online/**` (sprint 6) and `server/likes/**` + `src/likes/**` (sprint 9).
- **The UI:** React 19 + Vite; `@testing-library/react` + jsdom. **No router** and **no new dependency** (DEC-018); the rank labels render as text in `cardFace.ts`; the **mobile layout is one CSS breakpoint** (`< 480 px`, DES-021).
- **The online channel:** **Server-Sent Events** (express-native) for server→client pushes + plain `POST` for intents — **no new dependency** (DEC-033).
- **The online store:** **`node:sqlite`** (Node 22 built-in) — the rooms table + per-room state; **experimental**, on a floating `node:22-alpine`; the DB is **ephemeral in the container** (DEC-038, ~30-min TTL).
- **The likes store (sprint 9):** a **JSON file** on a **persistent volume** (DEC-045) — `LIKES_FILE` (default `/data/likes.json`); atomic writes (temp file + rename, mode 0600), **fail-closed** reads and writes, **no new dependency**; `gse:deploy` declares the volume mount.
- **The likes endpoint (sprint 9):** `express` + a small in-process per-IP token bucket — **no new dependency**; the client `src/likes/client.ts` is a listed `src/` network module (REQ-105).
- **The LLM call (sprint 7):** a browser `fetch` to the provider (OpenAI-compatible), the key sent only as an `Authorization` header; **no server proxy** and **no new dependency**; the served **CSP** allows the pinned provider origin (`connect-src`). The provider's **CORS** policy is the remaining gate (DEC-037).
- **The host:** express serves `dist/client` (DES-011) **and** the online API (REQ-016) **and** the likes API (REQ-021); a restrictive **CSP** is set on served documents, and the container runs as a **non-root user** (sprint 7); the starter's unauthenticated `/api/*` surface remains gone (REQ-105). Since sprint 9 `TRUST_PROXY` is an explicit env (default safe) and the Dockerfile provisions/chowns `/data` (RVW-1019/1020/1040).
- **Accessibility:** unchanged approach — contrast via the in-repo WCAG test (declared + composed pairs), keyboard reachability via Testing Library, focus **visibility** a manual check (no axe-core — DEC-018); mobile adds a ≥ 44 px touch-target target (REQ-018).
- **Rendering safety:** every player-supplied string (display name, seat label, **guestbook name**) renders as a React **text node**; no `dangerouslySetInnerHTML` (REQ-103/REQ-108, DEC-046).

## Open Questions

_Open **design** questions still `status: pending`, carried into sprint 10. Structured entries are auto-consumed by the activity-entry scan (spec P6)._

_None pending._ (OQ-009 — the online live verification — is a `resolves_in: TESTS` question, carried in `reqs.md`.)
