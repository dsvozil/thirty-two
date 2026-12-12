---
gse:
  type: design
  sprint: 9
  branch: gse/sprint-09/integration
  carried_from: 8
  traces:
    derives_from: [TASK-065]
    implements: [REQ-021, REQ-108, REQ-008, REQ-105]
    decided_by: [DEC-045, DEC-046]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 9

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 8. It holds the **six system-overview sections only** (carried over sprint to sprint and **updated in place**, so the latest design.md is always complete), carried from `docs/sprints/sprint-08/design.md` (`carried_from: 8`) and reconciled to the **v0.8.0** system. **No `DES-` decisions are carried** — they stay in the sprint where they were taken (sprint 8's are DES-024..034). **Sprint 9 ran `/gse:design`**: it reconciled this overview and appended a **Sprint 9 additions** section at the end (the "Leave a like" guestbook — DES-035/036; DEC-045/046).
>
> _Carried from sprint 8: the local UX-polish view changes (trick-result overlay, compact blind-hand pane, seat-coloured points, newest-first scrollable history, in-match "How to play", the blind rule extended to the final round, online view parity) plus the sprint-7 client-side LLM adapter and the sprint-6 server-authoritative online layer._
## Architecture Overview

The system has **two modes** sharing one pure rule core, plus a **client-side LLM opponent policy**.

**The core** — one **framework-free pure TypeScript module** (`src/game/`) holds the whole rule set (deck, deal, trick resolution, turn order, prediction and the points scoring), the **bot strategy** (`bot.ts` — DEC-013) and the **interactive session** (`session.ts` — DES-005/DEC-017/DEC-029). It has no UI, no DOM, no network, no storage and no dependency on React; the deck is the common **rank 7..14** model (DEC-027) and the engine generalises to **2–5 players** (DEC-028), with a **bidding phase** and **points** scoring (DEC-029). Since sprint 7 a match plays a **pyramid** of rounds — the deck is **reshuffled each round** so round *r* deals *r* cards per seat from a full deck, and the round card counts run `1..M, M..1` (the peak twice) with **`M = min(8, ⌊32/players⌋)`** (a per-round reshuffle relaxes "no card twice across the match" to **per-round** distinctness).

**The local mode** — `src/play/` (view-only) over `<App/>`'s overlay state; the match lives entirely in the browser; the **serving layer is static** (express serves `dist/client`, DES-011). `REQ-105`'s client-only rule applies to it, with **two** listed exceptions in `src/`: the online client (DEC-032) and the sprint-7 LLM adapter `src/game/llm.ts` (a second `src/` network module not yet enumerated by REQ-105 — RVW-809). **Round 1 and the final round** are **blind**: during bidding the player sees **all opponents' hands** face-up (REQ-020/DES-025) and not their own, reverting to their own hand for play; the rule-based bot's blind bid reads the seat's **left neighbour's** hand (`visibleHandFor`). The UI gained a **mobile breakpoint** (< 480 px; one responsive breakpoint, CSS only — DES-021).

**The online mode (sprint 6)** — a **stateful, server-authoritative** layer `server/online/` (`db.ts`, `room.ts`, `router.ts`) holds the full `MatchSession`. The **same pure engine runs server-side, unchanged** (DEC-001): intents (`play` / `bid`) are validated against it, and its `RuleError` is the rejection boundary. The server pushes each client **only that player's projection** over **Server-Sent Events** — a player's hand is **never** serialised to the opponent's client (the hidden-state invariant, DES-019). Match state is persisted in a **`node:sqlite`** store (REQ-106), with a TTL sweep reclaiming stale rooms (the store is **ephemeral in the container** — an open item → open-questions.md OQ-008). The client side is thin: `src/online/` (`client.ts`, `protocol.ts`) POSTs intents and renders the pushed view; the menu (REQ-008) gains a separate **"Play online"** mode (REQ-017/DES-020). Since sprint 7 the lobby lets the creator pick the **seat count (2–5) and the bot count** (TASK-046).

**The LLM opponent (sprint 7)** — a **client-side adapter** `src/game/llm.ts` (DES-022) sits **behind the existing bot seam**: it exposes the same card-choice signature as `decideCard`, calls the model provider **directly from the browser** with a **player-supplied key held in memory only** (never stored, logged, rendered, put in a URL, or proxied through the project's server — REQ-107), and on **any** failure (no key / network error / non-2xx / unparsable / out-of-hand) **falls back to the rule-based bot**. The outgoing prompt carries **public information only** (never the human's hand). The browser-direct call requires the served **CSP** to allow the provider origin (`connect-src … https://api.openai.com`) — and the provider's **CORS** policy is the remaining gate (OQ-007 **resolved** at sprint 8: keep browser-direct, verify at TESTS — DEC-037).

**The sprint-8 view changes (v0.8.0)** — the local play UI gains a **trick-result overlay** (played cards tinted by **seat colour**, the trick winner, and each player's round points + tricks; REQ-007 AC9), a **compact pane** for hands hidden from the viewer (REQ-007 AC10), a **scrollable newest-first history** (REQ-013 AC2), an **in-match "How to play"** control (REQ-008 AC8) and **seat-coloured points** with no "winner" column (REQ-014 AC4). The **blind rule** now covers **round 1 and the final round** of the pyramid (REQ-020), driven by a **session selector** (`isBlindRound`) so no rule lives in the view (REQ-007 AC6). The **online mode reuses the same view components** as the local game (REQ-016 AC6) — no separate minimal view.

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

Dependencies flow one way only: **UI → session → engine**, **online client → server → engine**, and **the LLM adapter → provider** (`src/game/` never imports the UI — TST-018; the engine core never imports the bot — seam policy; the session never imports React — REQ-007 AC6; the online layer imports rules only from `src/game/` and never re-implements one — TST-085). Since sprint 8 the **online view reuses the local `src/play/` components** (DES-027) — an `src/online → src/play` edge — so parity is structural. The screens live under `src/play/` so the structural scans cover them (DES-012).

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

// --- the blind view (sprint 8, REQ-020 — DES-025) ---
isBlindRound(roundIndex, totalRounds): boolean   // a SESSION selector: true for round 1 AND the final round (the pyramid's last deal); the view reads it, holds no rule (REQ-007 AC6)
visibleHandFor(session, player): Card[]          // a blind round: the seat's LEFT NEIGHBOUR's hand — the rule-based bot's blind-bid input (REQ-020 AC3). The HUMAN's all-opponents reveal (AC1) is drawn by the view reading every seat's hands.

// --- sprint-8 selectors + display helpers (DES-032/033/034) ---
bidVsMax(session): BidVsMax                        // { direction: "below"|"above"|"equal", gap } — the single home of the total-vs-r rule (REQ-010 AC7)
beatsCurrentTrick(card, currentBest): boolean      // total predicate (identical card -> false); the hand splitter's rule (REQ-002)
sortByValueDescending(hand): Card[]                // rank then suit, descending — the hand order (view-only consumer)
currentTrickBest(session): Card | null             // the open trick's best card; null when leading / resolved
cardColor(suit): string                            // ♥/♦ red, ♣/♠ dark — via cardFace(suit) on every card face (REQ-103)

// --- the trick-result overlay data (sprint 8, REQ-007 AC9 — DES-024) ---
// the overlay reads EXISTING selectors only (no new engine rule): the played cards (session.trick / history),
// the trick winner, and per-player round points + tricks (scoreRound / roundResults). Seat tints come from theme.seatColors.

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
// projection = { yourHand, handCounts, bids, table, trick, history, roundTricks, roundScores, result, roundSize, rounds, isLastBidder, bidEqualiser, roundResults, tricksWon, lastResolvedTrick, phase, points }
// the viewer's own hand + public state only. The ONLY opponent cards ever serialised are the scoped,
// never-persisted `blindReveal`, present solely during a blind bidding window (DES-030 / DEC-041).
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
| `seatColors` | `readonly string[]` + `seatColor(index): string` (`theme.ts`) | **sprint 8** — the single seat-**index**→tint mapping; always paired with a seat tag/name (REQ-103, never colour alone); read by the trick-result overlay (DES-024) and the points panel (DES-026). Identity is by seat **index**, not keyed by `PlayerId` (DES-026). |
| `seatTextColors` | `readonly string[]` + `seatTextColor(index): string` (`theme.ts`) | **sprint 9** — the text-safe DARKER per-seat variants (TASK-072). **Alignment invariant:** `seatTextColors[index]` must stay the readable-on-tint partner of `seatColors[index]` (asserted by TST-038). |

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
- **The store:** **`node:sqlite`** (Node 22 built-in) — the rooms table + per-room state; **experimental**, on a floating `node:22-alpine`; the DB is **ephemeral in the container** (OQ-008 **resolved**, sprint 8: accepted ephemeral + the ~30-min TTL — DEC-038).
- **The LLM call (sprint 7):** a browser `fetch` to the provider (OpenAI-compatible), the key sent only as an `Authorization` header; **no server proxy** and **no new dependency**; the served **CSP** allows the pinned provider origin (`connect-src`). The provider's **CORS** policy is the remaining gate (OQ-007 **resolved**, sprint 8: keep browser-direct, verify at TESTS — DEC-037).
- **The host:** express serves `dist/client` (DES-011) **and** the online API (REQ-016); a restrictive **CSP** is set on served documents, and the container runs as a **non-root user** (sprint 7, TASK-031/032); the starter's unauthenticated `/api/*` surface remains gone (REQ-105).
- **Accessibility:** unchanged approach — contrast via the in-repo WCAG test (declared + composed pairs), keyboard reachability via Testing Library, focus **visibility** a manual check (no axe-core — DEC-018); mobile adds a ≥ 44 px touch-target target (REQ-018).
- **Visual style (RVW-949, recorded):** the delivered play page keeps the **plain white surface** with seat tints; the green-felt board in the approved preview (`preview_ui_now.html`) is **illustrative** rather than a binding style guide — flagged for a user decision; a cosmetic restyle is out of sprint-8 scope.
- **Rendering safety (sprint 8):** every player-supplied string (display name, seat label) renders as a React **text node**; no `dangerouslySetInnerHTML` (RVW-913 / REQ-103).

## Sprint 9 additions — the "Leave a like" guestbook

> **Overview delta (sprint 9).** The app gains a **public guestbook**: a menu overlay ("Leave a like") that POSTs to a same-origin `/api/likes` and lists the last 10. Entries are stored as a **JSON file on a persistent volume** (**DEC-045**) — the project's first **persistent** user data (the online rooms stay ephemeral, DEC-038). `src/likes/client.ts` is a **third** listed `src/` network module (REQ-105).

### Interface: the likes API (`server/likes/`)

```
GET  /api/likes      // → { likes: Like[] }   the LAST 10, newest first
POST /api/likes      // body { name, hearts } → 201 { like }
                     //   | 400 { error }  invalid payload (server-authoritative validation)
                     //   | 413           request body > 4 KB
                     //   | 429           per-IP rate limit (≤ 5 writes / minute), nothing stored
//   | 403           cross-site request rejected (requireSameOrigin)
// Like = { name: string (trimmed 1..40); hearts: 1|2|3; date: string (ISO-8601 UTC, SERVER-set) }
// the store keeps AT MOST the last 60; writes are atomic (temp file + rename) and serialised.
```

### Data model (sprint 9)

| Type | Shape | Notes |
|------|-------|-------|
| `Like` | `{ name: string; hearts: 1\|2\|3; date: string }` | **sprint 9** — one guestbook entry; `date` is **server-set** (ISO-8601, UTC) so it cannot be forged |
| `LikesFile` | `Like[]` (newest last) | the JSON on the volume (`LIKES_FILE`, default `/data/likes.json` locally `data/likes.json`); capped at **60** |

### DES-035 — The likes store is a JSON file on the persistent volume (REQ-021)

- **Decision:** a single JSON file, `LIKES_FILE` (default `/data/likes.json` on the mounted volume; `data/likes.json` locally), holding an array of `{ name, hearts, date }` newest-last. Writes are **atomic and serialised**: serialise with `JSON.stringify`; write to `${LIKES_FILE}.tmp` **in the same directory** (so `rename` cannot fail with `EXDEV`), then `fs.rename` over the target, mode `0600` (RVW-966). `readLikes()` **fails closed** — a missing, truncated or corrupt file yields `[]` and is **never re-initialised/truncated at boot** (RVW-966/969). The store keeps **at most the last 60** (oldest dropped on write). `date` is **server-set** (ISO-8601 UTC).
- **Interface:** `readLikes(): Like[]`, `recentLikes(n): Like[]`, `addLike({name, hearts}): Like` in `server/likes/store.ts`; the retained set is held **in memory** (loaded once at boot) so reads never hit disk (RVW-967).
- **Retention / privacy (RVW-968):** the rolling **last-60** *is* the retention statement; self-supplied names persist on the volume until overwritten; the file is **operator-purgeable** (delete `LIKES_FILE`); the public-board / impersonation risk (anyone may post any name) is an **accepted, disclosed** decision on REQ-021.
- **Traces:** REQ-021, REQ-108; decided_by DEC-045.

### DES-036 — The public likes endpoint is validated, rate-limited and text-safe (REQ-108)

- **Decision:** `server/likes/router.ts` exposes `GET /api/likes` (the last 10, served from the in-memory array) and `POST /api/likes` (create). Defences, in order:
  - **trust proxy (RVW-962, HIGH):** `app.set("trust proxy", 1)` so `req.ip` is the real client IP behind Traefik/Coolify — without it the per-IP bucket collapses to **one global bucket**. An integration test asserts two distinct `X-Forwarded-For` values get **independent** buckets.
  - **same-origin (RVW-963):** reuse `requireSameOrigin` (Origin + `Sec-Fetch-Site`) on `POST /api/likes` → **403** cross-site.
  - **body cap (RVW-964):** `express.json({ limit: "4kb", type: "application/json" })` mounted **before** the routes; express's `entity.too.large` mapped to a JSON **413** (never a client `Content-Length` check).
  - **validation, server-authoritative (RVW-965/970):** construct the entry **explicitly** `{ name, hearts, date: new Date().toISOString() }` — **never** spread `req.body`; reject/ignore every other key; `Number.isInteger(hearts) && hearts >= 1 && hearts <= 3`; the name is trimmed to 1..40 **after stripping C0/C1 controls and bidi-format chars and collapsing internal whitespace**; the posted name/body is **never logged**. Invalid → **400** with a machine-readable reason.
  - **rate limit (RVW-967):** a per-IP token bucket — **≤ 5 writes / minute** (429, nothing stored), and a **read-appropriate** limit on `GET /api/likes`.
  - **rendering (RVW-971):** the client renders stored text as **text nodes** (never HTML) and posts via `fetch` (not a navigating form). The **CSP is unchanged** (same-origin `connect-src 'self'` covers it).
  - The client is `src/likes/client.ts` — a listed `src/` network module (REQ-105/DEC-045); the network-free policy scan's allow-list must include it (RVW-971).
- **Traces:** REQ-021, REQ-108, REQ-105; decided_by DEC-046.

### Security Notes (sprint 9)

_Security design pass (`security-auditor`, 2026-12-11). 1 HIGH + 6 MEDIUM + 3 LOW — all folded into DES-035/036 before Persist (no HIGH blocks the architecture)._

| Finding | Sev | Resolution |
|---------|-----|------------|
| RVW-962 | HIGH | `app.set("trust proxy", 1)` + a per-IP-independence test (DES-036) — else the rate limit is global behind Traefik |
| RVW-963 | MED | reuse `requireSameOrigin` on the POST (DES-036) |
| RVW-964 | MED | `express.json({limit:"4kb"})` before the routes → 413 (DES-036) |
| RVW-965 | MED | explicit entry construction; strict integer hearts; server-set date; ignore extra keys (DES-035/036) |
| RVW-966 | MED | temp file in the same dir; `JSON.stringify`; fail-closed parse; mode 0600 (DES-035) |
| RVW-967 | MED | GET behind a read rate limit; serve from the in-memory array (DES-035/036) |
| RVW-968 | MED | retention policy stated; operator purge path; public-board/impersonation risk accepted + disclosed (DES-035) |
| RVW-969 | LOW | never re-initialise/truncate the file at boot (DES-035) |
| RVW-970 | LOW | strip control/bidi chars; collapse whitespace; never log the name (DES-036) |
| RVW-971 | LOW | keep the client a `fetch`; add `src/likes/client.ts` to the policy-scan allow-list (DES-036) |

**Clean surfaces (verified):** stored-XSS closed by text-node rendering; no SQL/shell injection (none present); no secret introduced; the CSP needs no change.

### Technology Choices (sprint 9)

- **The likes store:** a **JSON file** on a **persistent volume** (DEC-045) — `LIKES_FILE` (default `/data/likes.json`); atomic writes; **no new dependency**; `gse:deploy` declares the volume mount.
- **The likes endpoint:** `express` + a small in-process per-IP token bucket — **no new dependency**; the client `src/likes/client.ts` is a listed `src/` network module (REQ-105).

### Sprint-9 UI reconciliation (v0.9.0) — carried-overview note

> The six carried overview sections above still describe the v0.8.0 UI. Sprint 9 changed the **in-match UI**: the points panel is a lean **leaderboard** (seat identity + total points; TASK-073/DEC-048), the turn/bid/result lines are **sr-only** (only "Round N of M" is visible; TASK-071), the **history** shows per-seat colours (TASK-072), the **bid/tricks pane** is shown in **every** round incl. blind with a **seat-coloured background** (TASK-076/DEC-050), the suit glyphs are **red** in prose too (`CardLabel`; TASK-067), and the **bid-vs-max badge** shows during play (TASK-077). The new shared view seams — **`SeatPane`**, **`BlindHand`**, **`CardLabel`/`SuitGlyph`/`SuitText`**, **`SeatChip`** — carry the DES-026 seat identity and the DES-027 online parity. The likes guestbook adds the server nodes **`server/likes/{store,router}.ts`**, **`server/http/origin.ts`** (the now-shared same-origin guard, used by both write surfaces), **`src/likes/client.ts`** and **`src/play/LikesDialog.tsx`**.
