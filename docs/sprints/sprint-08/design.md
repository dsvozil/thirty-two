---
gse:
  type: design
  sprint: 8
  branch: gse/sprint-08/integration
  carried_from: 7
  traces:
    derives_from: [TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060, TASK-061, TASK-062, TASK-037, TASK-028, TASK-038, TASK-009, TASK-035, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046]
    implements: [REQ-007, REQ-008, REQ-013, REQ-014, REQ-016, REQ-020, REQ-001, REQ-002, REQ-005, REQ-006, REQ-009, REQ-010, REQ-011, REQ-012, REQ-015, REQ-017, REQ-018, REQ-019, REQ-105, REQ-106, REQ-107]
    tested_by: []
    decided_by: [DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 8

> **Reconciled at sprint 8** (`/gse:design`, 2026-12-11). The six system-overview sections below are carried from sprint 7 (`carried_from: 7`) and **updated in place** for the sprint-8 changes: a **trick-result overlay**, a **compact blind-hand pane**, **seat-colour** marking, the **blind view extended to the final round** (round 1 + the pyramid's last deal), the **history pane** order/scroll, an **in-match help control**, and **online view parity** (the online mode reuses the local view components). The sprint-8 `DES-` decisions live in `## Design Decisions` below.
>
> _Sprint 7 (the final sprint) delivered **v0.7.0**: the **online-multiplayer epic** (sprint 6) is unchanged, and on top of it sit the **mobile UI**, the **LLM opponent** (a client-side adapter), the **pyramid rounds** (per-round reshuffle; `1..M, M..1`), the **blind round 1**, the **online lobby** (seats + bots) and the hardening (CSP + non-root). The overview below describes the delivered system — the local game, the sprint-6 online layer, **and** the sprint-7 client LLM adapter (the architecture note the LLM adapter must appear in)._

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

## Design Decisions (sprint 8)

### DES-024 — The trick-result overlay (REQ-007 AC9)

- **Decision:** a trick's result is shown as a dismissible **overlay** over the board — not a separate screen or route (the app has no router — DEC-018/DEC-023).
- **Interface:** the overlay reads **existing** session selectors only (the played cards, the trick winner, per-player round points + tricks); it holds **no rule logic** (REQ-007 AC6 / the "no rule logic in the view" custom-check). Seat tints come from `theme.seatColors`.
- **Traces:** REQ-007, REQ-011; decided_by DEC-039.

### DES-025 — The blind-view rule lives at the session seam (REQ-020)

- **Decision:** `isBlindRound(roundIndex, totalRounds): boolean` in `src/game/session.ts` is the single source of the blind-round rule — **true for round 1 and the final round**. `visibleHandFor(session, player)` returns the seat's **left neighbour's** hand — the rule-based bot's blind-bid input (REQ-020 AC3). The **human's** all-opponents reveal (REQ-020 AC1) is rendered by the view reading every seat's hands; the two are deliberately different information sets, and AC3 pins the bot's policy.
- **Indexing / boundary (RVW-911):** rounds are **0-based** (`roundIndex ∈ 0..2M−1`); the final round is `roundIndex === 2M − 1` where `M = min(8, ⌊32/players⌋)` (the pyramid's last, 1-card deal). A **table-driven boundary test** at TESTS must cover the last non-blind round and the first blind final round, for 2–5 players.
- **Reveal window (RVW-912):** the reveal applies **during bidding only**; once bidding ends the view reverts to the player's own hand for play — for **both** blind rounds. The reveal is **not** persisted past the bidding phase.
- **Bot policy (RVW-910):** the blind-round "visible hands" feed the **rule-based** bot's bid only. The **LLM adapter's prompt is masked to public information in every round** (REQ-019 AC4/REQ-107) — see DES-031.
- **Rationale:** keeps the rule out of the view (REQ-007 AC6) and extends DES-023 without a new engine concept.
- **Traces:** REQ-020, REQ-007, REQ-019.

### DES-026 — Seat colour is a shared theme mapping, always with a non-colour cue (REQ-014 AC4)

- **Decision:** `theme.seatColors` (sprint-7 TASK-051) is the **single** seat→tint mapping; the trick-result overlay (DES-024) and the points panel both read it. Every tint is paired with the seat **label** (REQ-103 — never colour alone). The points panel drops the "winner" column and the green marker; rows sort by points; the winner is **named at match end**.
- **Seat identity is single-sourced — permanent invariant (user directive, sprint 8, "mark this down for ever").** The seat **colour** and the seat **identifier** (the player name, or the compact **`(P1)`–`(P5)`** tag used on phone) are both derived from the **same seat index** — they cannot diverge by construction. A **test** (TESTS, sprint 8) asserts, for every seat index 1–5, that the rendered colour and the rendered tag/name come from that one mapping (no hard-coded colour↔name pair anywhere). The points panel optimises for phone width with a **colour swatch + `(Pn)` tag** (the name shrinks/hides at ≤ 480 px). Recorded here so it survives all future sprints.
- **Traces:** REQ-014, REQ-103, REQ-018.

### DES-027 — The online mode reuses the local view components (REQ-016 AC6)

- **Decision:** the online match view **imports the same play-page components** as the local game (overlay, bidding step, history panel, points panel); there is **no separate "minimal" online view**. Parity is asserted per component (same roles / accessible names).
- **Traces:** REQ-016; decided_by DEC-040.

### DES-028 — The history pane is view-only (REQ-013 AC2)

- **Decision:** the history is rendered **newest-first** in a **scrollable pane showing ≤5 records at once**; the full match history is retained in the session; **no engine change**.
- **Traces:** REQ-013.

### DES-029 — An in-match help control (REQ-008 AC8)

- **Decision:** a **"How to play"** control of the same control type/role as **"New match"**, adjacent in the same header, opens the help overlay (REQ-009).
- **Traces:** REQ-008, REQ-009.

### DES-030 — The online blind reveal is a scoped, server-owned projection (RVW-909)

- **Decision:** online, a blind round is satisfied by a **server-computed blind-reveal payload**: each client receives the **other players' hands** (the reveal *is* the rule) **only during the bidding/reveal window**; the payload is **never persisted**, is **dropped when bidding ends**, and is **not** produced by serialising the local `visibleHandFor` selector. The **server owns blind-round authority** online; the `Projection` type gains an optional `blindReveal` field valid only in the blind bidding window.
- **Rationale:** preserves the sprint-6 hidden-state invariant (DES-019/REQ-016 AC5) **structurally** — the reveal is an explicit, scoped server decision, not a projection collapse. Outside a blind bidding window no client ever receives another hand.
- **Traces:** REQ-016, REQ-020, REQ-007; decided_by DEC-041.

### DES-031 — The LLM prompt carries public information only, in every round (RVW-910)

- **Decision:** the blind-round bid policy (DES-025) applies to the **rule-based** bot only. The **LLM adapter's `BotInput`/prompt builder masks non-public cards in every round** — the provider never receives another player's hand, blind round or not (REQ-019 AC4/REQ-107 unchanged). A **policy test** asserts no hand array reaches the LLM prompt in any round.
- **Rationale:** a game-rule extension must not silently create a key/PII-egress exception; REQ-107's "public information only" is absolute.
- **Traces:** REQ-019, REQ-107, REQ-020; decided_by DEC-042.

### DES-032 — The bid-vs-max indicator is an engine selector (REQ-010 AC7)

- **Decision:** `bidVsMax(session)` / `bidVsMaxFromBids(bids, r)` in `src/game/selectors.ts` is the **single home** of the total-vs-r computation (direction + gap); `BidVsMaxBadge.tsx` only renders it (blue "+" below, red "−" above, neutral "=" while bids are still being placed). The view re-implements no rule (REQ-007 AC6). The help explains it (REQ-009 AC6).
- **Traces:** REQ-010, REQ-009.

### DES-033 — Suit colour is a single theme helper (REQ-007, REQ-103)

- **Decision:** `theme.cardColor(suit)` is the **single** suit→colour decision (♥/♦ red, ♣/♠ the dark text colour); `cardFace(suit)` applies it on every card face (hand, table, revealed blind hand, trick-result overlay, online). The suit **glyph** stays the non-colour cue; the red pair keeps ≥4.5:1.
- **Traces:** REQ-007, REQ-103.

### DES-034 — The sorted, split hand (REQ-007, REQ-002)

- **Decision:** the human's hand is ordered by `sortByValueDescending` and split by `beatsCurrentTrick` / `currentTrickBest` — all in `src/game/`, never the view. The splitter is **advisory** (every card stays playable — REQ-002); it is hidden when the player leads or when nothing beats, and left-aligned so the split position is stable.
- **Traces:** REQ-007, REQ-002, REQ-103.

## Security Notes (sprint 8)

_Security design pass (Step 5.5, `security-auditor` sub-agent, 2026-12-11). 5 findings — **2 HIGH, 2 MEDIUM, 1 LOW**; both HIGHs and both MEDIUMs resolved in the design before Persist. (The sub-agent assigned provisional ids `RVW-901..905` that **collide** with the requirements-analyst's `[REQ-QUALITY]` findings already recorded in `reqs.md`; recorded here as **RVW-909..913**.)_

| Finding | Severity | Surface | Resolution |
|---------|----------|---------|------------|
| RVW-909 | HIGH | Blind reveal (all opponents' hands) × the online hidden-state invariant (DES-025/DES-027 vs DES-019/REQ-016 AC5) | **DES-030 + DEC-041** — the online reveal is a scoped, server-computed payload, sent only during the blind bidding window, never persisted, never produced by the local selector. |
| RVW-910 | HIGH | Blind-round bot policy can feed the human's hand to the LLM provider (REQ-020 AC3 vs REQ-019 AC4/REQ-107) | **DES-031 + DEC-042** — the blind-round policy applies to the rule-based bot only; the LLM prompt is masked to public information in every round; a policy test asserts it. |
| RVW-911 | MEDIUM | `isBlindRound` final-round boundary is an off-by-one leak surface | **DES-025 amended** — 0-based indexing pinned (`roundIndex === 2M−1`), with a table-driven boundary test required at TESTS. |
| RVW-912 | MEDIUM | Final-round reveal-window persistence into play unspecified | **DES-025 amended / DES-030** — the reveal applies during bidding only and reverts for play (both blind rounds); the online payload is dropped when bidding ends. |
| RVW-913 | LOW | Player-supplied display names on new surfaces (overlay / seat tints / history) — encoding not stated | **Technology Choices line added** — all player-supplied strings render as React text nodes (never raw HTML); no new component uses `dangerouslySetInnerHTML`. |

**Rendering-safety (RVW-913):** every player-supplied string (display names, seat labels) renders as a **text node** — React escapes by default; **no `dangerouslySetInnerHTML`** in any sprint-8 component (asserted by a check). This matters because the LLM key is in memory on the same page and the CSP allows one `connect-src` egress origin.

## Inform-tier Decisions (sprint 8)

- The blind-view selector is placed in `src/game/session.ts` (not a new module) — a small pure predicate beside the existing selectors.
- Seat colours **reuse** the sprint-7 `theme.seatColors` set rather than introduce a new palette.
- The history pane caps **visibility** at five records (not the stored history).
- The trick-result overlay reuses the existing modal/overlay shell rather than a new component primitive.
