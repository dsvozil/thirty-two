---
gse:
  type: requirement
  sprint: 10
  branch: gse/sprint-10/integration
  carried_from: 9
  elicitation_summary: "Seeded by /gse:compound Step 4.5 at the close of sprint 9 — the complete current requirements state carried into sprint 10. Sprint 10's /gse:reqs has not run yet."
  traces:
    derives_from: [PLN-009]
    decided_by: [DEC-045, DEC-046, DEC-048, DEC-050]
  status: seeded
  created: "2026-12-12"
  updated: "2026-12-12"
---

# Requirements — Sprint 10

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the
> close of sprint 9. This is the **complete current requirements state** (every REQ, active and
> retired, with `Feature` / `Status` / `Since` / `Changed` filled). **Sprint 9 ran REQS**: it added
> **REQ-021** (the "Leave a like" guestbook — functional) and **REQ-108** (the public-write-endpoint
> security NFR); **no REQ was retired**. Sprint-9 changes: **REQ-007** (the bid/tricks pane in every
> round incl. blind — AC10 de-scoped, AC11 added; DEC-050), **REQ-008** (the entry menu gains the
> "Leave a like" control), **REQ-014** (the points panel reduced to a lean leaderboard — DEC-048,
> which **supersedes REQ-013 AC3**), **REQ-105** (a **third** listed `src/` network client,
> `src/likes/client.ts` — DEC-045). **Only pending Open Questions are carried (OQ-009).**
>
> **Sprint 9 (the last completed)** delivered **v0.9.0** — the **"Leave a like" guestbook**
> (REQ-021/REQ-108): a menu control opening an overlay (Name + a 1–3 hearts selector + Send) that
> stores `{name, hearts, date}` **server-side as a JSON file** (the project's first **persistent**
> server data, DEC-045) and lists the last 10; plus a set of **ad-hoc UI/UX fixes** (the round-sumup
> +10 gate fixed, a sumup Bid column, lean sr-only status lines, seat-coloured history, a lean points
> leaderboard, the human-hand pane, the pane in every round, the bid-vs-max badge during play) and an
> **end-to-end online-parity verification** (TASK-074). 12 tasks; **541/541 tests** (78 files);
> typecheck 0; build 0; coverage ~96 %. Review **8 HIGH / 21 MEDIUM / 13 LOW** — the devil's advocate
> **FALSIFIED the parity claim** (the online view suppressed the round-boundary overlay) and found a
> **fail-open likes store write** and a **round-boundary sumup** bug; all resolved at FIX, the two DA
> bugs regression-tested. **20 pts vs a 4-pt budget** (an ad-hoc work queue — DEC-047/049).
>
> ID convention: REQ-001..REQ-099 functional, REQ-101..REQ-199 non-functional. IDs are project-unique and never reused.
>
> `Since` = sprint that created a REQ (never changes); `Changed` = last sprint that modified it.
>
> **Sprint 7** closed the backlog and delivered **v0.7.0**. It added: a **mobile-responsive UI** (REQ-018, one breakpoint, ≥44 px targets, no horizontal scroll at ≤480 px); an **LLM opponent** (REQ-019) with a **player-supplied key held in memory only** and the provider call made **browser-direct** (REQ-107), with a rule-based fallback on every failure; **pyramid rounds** (REQ-001) — the deck is **reshuffled each round** and the round card counts run `1..M, M..1` (the peak twice) with `M = min(8, ⌊32/players⌋)` — a **blind round 1** (REQ-020, the seat to the left's hand is shown before bidding); plus bot difficulty, display names, a sorted green-winner scoreboard and a configurable **online lobby** (seats + bots). It also shipped the **CSP + non-root container**, the online hardening, a docs checker, and the sprint-1..5 LOW residue. Delivered by **two parallel streams** merged by hand (DEC-035); **37 pts vs a 4-pt budget** (DEC-034); the review found 22 findings (6 HIGH · 10 MEDIUM · 6 LOW, **0 rejected**) — the headline catch was a **CSP × browser-direct-LLM composition defect** (a Must REQ unmet in production while the suite stayed green; fixed, and the served CSP now carries `connect-src … https://api.openai.com`).
>
> **Sprint 6** was the **online-multiplayer epic**: a **stateful, server-authoritative** online mode (REQ-016) served by `server/online/` (SSE + intent endpoints) over a **`node:sqlite`** store (REQ-106), entered from the menu as a separate **"Play online"** mode (REQ-017). The pure rule engine (`src/game/`) runs **server-side unchanged** (DEC-001); each client receives only **its own** projection (no opponent hand crosses the wire). REQ-105's client-only clause is **scoped to the local mode** (the online client is the one listed exception). Delivered as **v0.6.0** (230 tests) and **deployed live**.
>
> **Sprint 5 (the rules revision)** was: the deck relabelled 7→A (REQ-001/002), a match of 2–5 players (REQ-012), round prediction with a points model (REQ-010/011), and two table-UX features (REQ-013/014) plus a bot bidding-difficulty setting (REQ-015). REQ-003 (the old round/match scoring) is **retired** — replaced by REQ-011 (points).
>
> **INT-001 reconciliation (RVW-307 / DEC-032).** Two revisions supersede clauses of `docs/intent.md` (INT-001): **sprint 5** — "Two-player card duel" → **2–5 players** (REQ-012); "values 1–8" → **ranks 7–A** (REQ-001/002); "match winner: most rounds → most tricks → draw" → **most points → most tricks → draw** (REQ-011); **sprint 6** — "no server, no persistence" → **superseded for the online mode only** by a stateful server + a database (REQ-016/REQ-106, DEC-032). INT-001's own text is not edited (it is the approved root); this note is the reconciliation pointer the intent→requirement trace needs.

## Functional Requirements

### REQ-001 — Deal a match

- **Feature:** game-setup
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — the deck is the common ranks **7–A** (was abstract values 1–8); a match deals to **2–5 players**
- **Type:** functional
- **Actor:** player
- **Capability:** start a match whose hands are dealt correctly each round, for 2 to 5 players
- **Rationale:** the duel needs a fair, repeatable deal from the 32-card deck
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a new match with N players (2 ≤ N ≤ 5), when round *r* begins, then each player holds exactly *r* cards (round 1→1, 2→2, 3→3).
  2. Given a full 3-round match with N players, when all rounds have been dealt, then the 6N cards dealt are distinct (no card id dealt twice) and 6N ≤ 32.
  3. Given a full match played to the end, when it finishes, then each player has played exactly 6 distinct cards.
  4. Given 1 000 simulated matches (across the player counts 2–5), when dealt and played, then every hand size is *r* and zero duplicate card ids occur.
  5. Given the deck, then it is the 32 common cards — ranks **7, 8, 9, J, Q, K, 10, A** across the four suits **♦ ♥ ♣ ♠** (the comparison order is in REQ-002).
- **Traces:** derives_from (TASK-001, TASK-019, TASK-025) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-015, TST-017, TST-061, TST-062) | supersedes (—) | superseded_by (—)

### REQ-002 — Resolve a trick (rank, then suit)

- **Feature:** trick-resolution
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — comparison is by rank then suit, for **2–5** played cards; sprint 10 — explicit rank/suit strength order
- **Type:** functional
- **Actor:** player
- **Capability:** have the strongest card take the trick — higher rank first, higher suit between equal ranks — when the other players play after seeing the cards already played
- **Rationale:** the core rule of the duel
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the leader plays `8♥` and a player plays `7♣`, when the trick resolves, then `8♥` takes it (the higher rank wins).
  2. Given equal ranks, when their suits are compared, then the higher suit wins for **every** suit pair (♦<♥<♠<♣) — checked table-driven over all equal-rank pairs.
  3. Given ranks `10` and `K`, when compared, then `10` is higher; the complete rank order is 7<8<9<J<Q<K<10<A.
  4. Given a trick whose played cards number 2–5 (one per player), when it resolves, then the single highest card by (rank strength, then suit strength) takes the trick.
  5. Given a trick, when a player chooses, then its card is chosen **with the cards already played known**, and afterwards every player's hand has shrunk by exactly one card.
  6. Given any two distinct cards, when compared, then exactly one is stronger — a comparison is never a tie.
- **Traces:** derives_from (TASK-002, TASK-019, TASK-025) | tested_by (TST-005, TST-006, TST-007, TST-008, TST-016, TST-017, TST-063, TST-114) | supersedes (—) | superseded_by (—)

### REQ-004 — Per-sprint feature document

- **Feature:** documentation
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** maintainer
- **Capability:** read a per-sprint summary of the features implemented, each with one small image
- **Rationale:** show, sprint after sprint, what was built and how it works — a recurring artefact required by the trainer (project.md sprint slicing; backlog TASK-010)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a completed sprint, when the document is produced, then a Markdown file contains one named section per feature implemented in that sprint, each explaining how the feature works.
  2. Given that Markdown, when rendered to HTML, then the HTML page contains those same sections and **exactly one `<img>` element per feature**.
  3. Given the images, when inspected, then each is a PNG or SVG file committed in the repository and referenced with a relative path.
- **Traces:** derives_from (TASK-010) | tested_by (TST-019) | supersedes (—) | superseded_by (—)

### REQ-005 — Determine the leader (turn order)

- **Feature:** turn-order
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — generalised to 2–5 players (the round's leader **rotates** instead of alternating between two)
- **Type:** functional
- **Actor:** player
- **Capability:** know who plays first on each trick, since the later players exploit what they see
- **Rationale:** turn order decides who plays with more information and who leads the next trick
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a new match, when it starts, then the first leader of the match is chosen at random among the players.
  2. Given a new round, when it starts, then the round's first leader **rotates** around the table relative to the previous round (round 2 the next player, round 3 the next, …).
  3. Given a trick, when it ends, then the winner of that trick leads the next trick.
- **Traces:** derives_from (TASK-002, TASK-003, TASK-025) | tested_by (TST-012, TST-013, TST-014, TST-017, TST-064) | supersedes (—) | superseded_by (—)

### REQ-006 — The bot plays legally and quickly (R4)

- **Feature:** bot-opponent
- **Status:** approved
- **Since:** sprint 2
- **Changed:** sprint 5 — the mean is over card ranks and the bot also bids; sprint 10 — rank strength follows 7<8<9<J<Q<K<10<A
- **Type:** functional
- **Actor:** player
- **Capability:** face a rule-based opponent that always plays a legal card, decides from public information only, bids legally, and answers in under one second
- **Rationale:** the duel needs opponents that answer immediately and do not cheat — local, rule-based, no network, no model
- **Priority:** Must
- **Definitions:**
  - **Card order** — "lowest"/"highest" mean smallest/largest under the engine's `compareCards` order (7<8<9<J<Q<K<10<A, then ♦<♥<♠<♣).
  - **Unseen set** — the 32 cards **minus the bot's own hand**. It is the public set the bot can enumerate; it does **not** reveal how the unseen cards split between the other players' hands and the undrawn deck. *(Marked for a later version: also subtracting the cards already played — the bot-difficulty setting, TASK-015.)*
  - **Beats the average** — a card beats the average when its ordinal rank-strength value is **strictly greater** than the arithmetic mean of the unseen set's rank-strength values; equal does not beat; suit strength is not used against the mean.
- **Acceptance Criteria:**
  1. Given the bot plays after at least one card has been played to the current trick, when it chooses, then it plays the lowest card that beats the **strongest card played so far in the trick** (by `compareCards`); if none beats it, it plays its lowest card.
  2. Given the bot **leads**, when it chooses, then it plays the lowest card whose rank strictly beats the average rank of the unseen set; if none beats that average, it plays its lowest card.
  3. Given any hand and either role, when the bot chooses, then (a) the returned card is **in the bot's hand**, and (b) the choice is a pure function of the bot's hand + the unseen set (+ the cards already played when not leading) — it is never given, and never reads, another player's hand array.
  4. Given the bot module, when statically scanned, then it makes no network call and imports no model/HTTP client (local, rule-based).
  5. Given an empty hand, when the bot chooses, then it raises the engine's `RuleError`; and when leading the unseen set is always non-empty (another player holds ≥ 1 card), so the average is always defined.
  6. Given the reference environment (the course Node 22 container), when 10 000 bot decisions are run, then they complete in **under 1 second total**.
  7. Given the bot used as a player's policy, when a seeded 3-round match runs, then it leads and plays in turn correctly and a valid `MatchResult` is produced.
  8. Given a round's bidding (REQ-010), when it is the bot's turn to bid, then the bot returns a legal bid (an integer 0..*r*) and, when it bids last, respects the no-total-hits constraint. **The bid-selection policy is one of two deterministic policies chosen by the bidding-difficulty setting (REQ-015; DESIGN DEC-030)**, so a value-pinning test is writable at TESTS time.
- **Traces:** derives_from (TASK-004, TASK-007, TASK-019) | tested_by (TST-020, TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-029, TST-068, TST-069) | supersedes (—) | superseded_by (—)

### REQ-007 — Play a match in the browser (2–5 players)

- **Feature:** play-page
- **Status:** approved
- **Since:** sprint 3
- **Changed:** sprint 8 — a **trick-result overlay** after each trick (cards tinted by seat colour, the trick winner, the round's tricks+bonus) and a **compact blind-hand pane** (hidden hands as "seat ncards tricks/bid" instead of face-down cards). *(Prior: sprint 5 — generalised to 2–5 players; the bidding phase precedes each round; the table clears between tricks (REQ-013); the panel shows points (REQ-014).)*
- **Changed (sprint 9):** the bid/tricks pane is shown in **every** round incl. blind (AC11; TASK-076).
- **Type:** functional
- **Actor:** player
- **Capability:** play a full 3-round match against the bots in the browser, with 2–5 players, including the per-round bidding
- **Rationale:** the duel must be startable, playable and finishable in a coffee break; this is the game's core screen
- **Priority:** Must
- **Test layer:** Vitest + **Testing Library** (jsdom) component tests — the page is rendered with a fixture deal and asserted by role/accessible name; the bot's move and bid are pinned by the fixture. Playwright/E2E stays deferred (`testing.visual.enabled: false`).
- **Acceptance Criteria:**
  1. Given the play page is shown (after **Start match**, REQ-008), when a match starts, then the player sees their own hand as playable cards and each bot's hand face-down as exactly *r* cards (*r* = the round number). With N players, N hands are shown.
  2. Given a round starts, when the bidding phase runs (REQ-010), then each player bids in seat order from the leader's left to the leader; the human is prompted in their seat — any bots that bid before them reveal their bids first — and every bid is public once placed.
  3. Given the player leads, when they play a card, then it appears on the table, the other players answer in turn order with the cards the engine returns for that fixture input, and the trick result is reported in a `role="status"` line.
  4. Given the bot leads, when it plays, then the player sees the played cards and their hand becomes interactive to answer. *(Guarded:* before the bot has led, the player's hand is non-interactive — sequential play, REQ-002.)
  5. Given the match ends, when it finishes, then the **final result** (points per player, winner or draw — REQ-011) is shown in a `role="status"` summary, and a `New match` button starts a fresh match (REQ-005).
  6. Given the page, when it renders, then **all rule logic comes from `src/game/`**: an import-graph policy test asserts the play-page modules import game behaviour only from `src/game/` and contain no local `compareCards`/`resolveTrick`/`decideCard` reimplementation; the page holds view state only.
  7. Given a bot's hand is rendered face-down, then **no bot card rank or suit appears anywhere in the rendered DOM or an accessible name** — only the card *count* is exposed (the bot relies on public information, REQ-006).
  8. Given the player uses only the **keyboard**, when they navigate the hand, the bidding controls and the buttons, then every interactive control is reachable and operable — per **REQ-103**.
  9. Given a trick resolves (the last card is played), when the result is shown, then a **trick-result overlay** presents the cards played (each tinted by the player's **seat colour** — the `theme.seatColors` set, confirmed at DESIGN), **who won the trick**, and, per player, the **points this round (REQ-011 scoring) and the tricks taken**; it is dismissible and keyboard-operable (REQ-103). *(sprint 8 — TASK-053)*
  10. Given a hand **hidden from the viewer**, when it is shown, then it is represented by a **compact pane** naming the seat, its card count and its tricks/bid — **no face-down card row** is rendered — and the layout stays within a phone-width viewport (REQ-018). *(sprint 8 — TASK-055)*
  11. Given **any** round — including the **blind rounds** (REQ-020) — then each seat's **bid/tricks pane** is shown: in a blind round it appears **alongside** the face-up reveal (not instead of it). It is a **live** indicator (neutral until the round is scored — it never implies the +10 bonus) and its background is that seat's colour tint. *(sprint 9 — TASK-076; DEC-050)*
- **Traces:** derives_from (TASK-005, TASK-025, TASK-007, TASK-053, TASK-055) | tested_by (TST-030..033, TST-034, TST-045, TST-072, TST-073, TST-077, TST-097, TST-098, TST-099, TST-100, TST-101, TST-113, TST-114) | supersedes (—) | superseded_by (—)

### REQ-008 — Start, resume and pause a match from a menu overlay

- **Feature:** navigation
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 9 — the entry menu gains a **Leave a like** control (REQ-021). *(Prior: sprint 8 — an in-match **"How to play"** control beside **"New match"**; sprint 5 — the **2–5 player selector**.)*
- **Type:** functional
- **Actor:** player
- **Capability:** start a match (choosing 2–5 players), pause it and return to it, open the help screen, or knowingly start a new match — from a menu overlay
- **Rationale:** a menu makes the rules reachable and the app self-explanatory, and a **pause** menu lets the player check the rules without losing the game (DEC-023 — the board is preserved)
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) component tests, rendering `<App/>`; the screens live under `src/play/` so the structural policy scans cover them.
- **Acceptance Criteria:**
  1. Given the app is rendered (`<App/>`, no match in progress), when it loads, then it shows the menu with a button accessible-named **Start match**, a control named **How to play**, a **player-count selector** offering 2–5 players (default 2), a **bidding-difficulty selector** (REQ-015) and a **Leave a like** control (REQ-021, **entry menu only** — not the pause overlay); it renders **no hand** and **no `role="status"` turn line**.
  2. Given the menu with no match in progress, when the player picks a player count and activates **Start match**, then the play page appears and a match with that many players begins (REQ-012).
  3. Given a match in progress, when the player activates the **Menu** control on the play page, then the menu overlay appears **over** the play page with a **Resume** control and the match is **preserved**.
  4. Given the menu overlay over a live match, when the player activates **Resume** (or presses `Esc`), then the overlay closes and the **same** match resumes — not a new one.
  5. Given the menu overlay, when the player activates **How to play**, then the help overlay appears (REQ-009); **Back to menu** returns (the cycle is tested both ways).
  6. Given the menu overlay over a live match, when the player activates **New match**, then a **confirmation** is required first and, once confirmed, a **fresh** match begins (never silently).
  7. Given any screen, when the player uses only the keyboard, then every control is reachable and operable — per **REQ-103**.
  8. Given a match in progress, when the play page renders, then a **How to play** control of the **same control type/role as New match**, **adjacent to New match in the same header**, opens the help overlay (REQ-009); keyboard-operable (REQ-103). *(sprint 8 — TASK-056)*
- **Traces:** derives_from (TASK-020, TASK-025, TASK-056) | tested_by (TST-046, TST-047, TST-048, TST-049, TST-053, TST-058, TST-071, TST-078, TST-102) | supersedes (—) | superseded_by (—)

### REQ-009 — Learn the rules on a help screen

- **Feature:** help
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 8 — also explains the **bid-vs-max indicator** (REQ-010 AC7). *(Prior: sprint 5 — covers the common deck (ranks 7–A), 2–5 players, round prediction and the points model; the old round-winner wording is replaced.)*
- **Type:** functional
- **Actor:** player
- **Capability:** read how to play — the cards, the players, the rounds, who wins a trick, how prediction and points work — with worked examples
- **Rationale:** the card order and the prediction/points rules are otherwise undiscoverable on screen
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) — render `<HelpScreen/>` and assert the **rendered text** contains the strings named below.
- **Acceptance Criteria:**
  1. Given the help screen, when it renders, then its rendered text contains the card order — the ranks `7 8 9 J Q K 10 A` (A highest) and the suit order `♦ < ♥ < ♠ < ♣` — and a statement that a match deals a **pyramid** of rounds — ascending 1..M then descending M..1 (M = min(8, floor(32/players)); e.g. 4 players -> 16 rounds) — and can have **2–5 players**.
  2. Given the help screen, then its rendered text explains **who takes a trick** (rank first, then suit) and includes at least two worked examples (`8♥ vs 7♣ → 8♥ wins`; `8♣ vs 8♠ → 8♣ wins`, equal rank → higher suit).
  3. Given the help screen, then its rendered text explains **round prediction and points**: bidding before each round, the no-total-hits rule, and the scoring (a hit = 10 + tricks, a miss = tricks; the match is won by points).
  4. Given the help screen, when the player activates a control whose accessible name is **Back to menu**, then the menu appears (REQ-008).
  5. Given any control on the help screen, when the player uses only the keyboard, then it is reachable and operable — per **REQ-103**.
  6. Given the help screen, then its rendered text explains the **bid-vs-max indicator** (REQ-010 AC7): a blue **+** means the table has bid **fewer** tricks than the round offers, a red **−** means **more**; the total never equals the round's tricks. *(sprint 8 — TASK-060)*
- **Traces:** derives_from (TASK-021, TASK-007, TASK-025, TASK-029, TASK-060) | tested_by (TST-052, TST-053, TST-075, TST-078, TST-110) | supersedes (—) | superseded_by (—)

### REQ-010 — Predict the round's tricks (bidding)

- **Feature:** prediction
- **Status:** approved
- **Since:** sprint 5
- **Changed:** sprint 8 — adds the **bid-vs-max indicator** (AC7), a blue/red +/- badge for the total bids vs *r*. *(Prior: unchanged since sprint 5.)*
- **Type:** functional
- **Actor:** player
- **Capability:** before each round, bid how many tricks I will take, seeing my own hand, under the no-total-hits constraint
- **Rationale:** binding a plan to the round turns the trick count into points (REQ-011)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a round is about to start, when bidding begins, then each player bids an integer 0..*r* (*r* = the round's cards = the tricks available); a player sees **their own hand** before bidding, and the bids are **public** once placed.
  2. Given the bidding order, when it runs, then it starts with the player to the **leader's left** and ends with the **leader** (the leader bids last).
  3. Given the last bidder, when they bid, then the value that would make the sum of all bids equal *r* (the tricks available) — the **no-total-hits** constraint (as in Oh Hell / Wizard) — is **not selectable in the UI**, and the **engine rejects it** with a `RuleError` (as in REQ-006 AC5); a different legal value must be chosen.
  4. Given all bids are placed, then the round is played and each player's trick count is compared with their bid (REQ-011).
  5. Given a bot, then it bids a legal value (REQ-006 AC8); the bid policy is fixed in DESIGN.
  6. Given the boundary *r* = 1 (round 1), when the first bidder bids 0 then the leader (the last bidder) is forced to bid 0, and when the first bidder bids 1 the leader is forced to bid 1 — the constraint always leaves at least one legal value for the last bidder.
  7. Given the bidding in progress, then a **bid-vs-max indicator** shows the total of the bids against *r*: a **blue “+”** badge with the gap when the total is **below** *r*, a **red “−”** badge with the gap when **above** *r*; while bids are still being placed the running total may **equal** *r* (a neutral **“=”** badge), but once all bids are in the total can never equal *r* (AC3). The **sign** is the non-colour cue (REQ-103). *(sprint 8 — TASK-060)*
- **Traces:** derives_from (TASK-007, TASK-060) | tested_by (TST-065, TST-066, TST-111) | supersedes (—) | superseded_by (—)

### REQ-011 — Score the match by prediction points

- **Feature:** scoring
- **Status:** approved
- **Since:** sprint 5
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** see the points scored each round and the final match result
- **Rationale:** the prediction model rewards an accurate bid with points (this replaces the round/match scoring of the retired REQ-003)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a player bids *b* and takes *t* tricks in a round, when the round is scored, then the player scores **10 + *t*** if *b* = *t* (a **hit**), otherwise ***t*** (a **miss**).
  2. Given a match ends, when scored, then the winner has the most **points** summed over the rounds; among the players tied on points, the one with the most **total tricks** (summed over the rounds, compared only among those tied); if still tied, those players **draw**.
  3. Given recorded rounds (a player bids 1, takes 1 → 11; then bids 0, takes 2 → 2), when scored, then that player has 13 points.
  4. Given three players tied on points, when scored, then the one with the most total tricks wins; if two remain tied, those two draw and the third ranks below.
- **Traces:** derives_from (TASK-007) | tested_by (TST-067) | supersedes (REQ-003) | superseded_by (—)

### REQ-012 — A match of 2 to 5 players

- **Feature:** multi-player
- **Status:** approved
- **Since:** sprint 5
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** play a match with 2–5 players (me plus up to four bots)
- **Rationale:** the duel generalises to a table of up to five
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the app, when a match is started, then the player count may be 2–5, chosen in the menu (REQ-008), and **exactly one seat is the human** (the rest are bots, REQ-006); each seat has its own hand (the deal mechanism is REQ-001).
  2. Given N players and round *r*, when dealt, then each holds *r* cards and the round has exactly *r* tricks (REQ-001).
  3. Given a trick with N played cards, when it resolves, then the highest card (rank then suit, REQ-002) wins and its player leads the next trick (REQ-005).
  4. Given a full match, when it ends, then the points (REQ-011) decide the winner.
  5. Given the seats, then every bot hand is face-down (REQ-007) — no bot card is revealed.
- **Traces:** derives_from (TASK-025) | tested_by (TST-070) | supersedes (—) | superseded_by (—)

### REQ-013 — A trick history panel and a cleared table

- **Feature:** table
- **Status:** approved
- **Since:** sprint 5
- **Changed:** sprint 8 — the history lists **newest first** in a **scrollable pane that shows at most five records at once** (the full match history is retained). *(Prior: unchanged since sprint 5.)*
- **Type:** functional
- **Actor:** player
- **Capability:** see each finished trick recorded in a history panel, with the table cleared between tricks
- **Rationale:** the table stays readable and the play history is reviewable
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given a trick resolves, when the next trick begins, then the played cards are **cleared** from the table and the finished trick is recorded in a **history panel** (the cards played and the winner).
  2. Given the history panel, then it lists the finished tricks **newest first**, **retaining the full match history**, in a **scrollable pane that shows at most five records at once** (the page does not grow with the history). *(sprint 8 — TASK-057)*
  3. Given a round is in progress, then each player's **trick count for the round is shown in the compact hand pane** (REQ-007 AC10) — a distinct value from the predicted-tricks row — **not** in the points panel (which is a lean leaderboard: seat + total points, REQ-014 AC4; DEC-048).
- **Traces:** derives_from (TASK-026, TASK-057) | tested_by (TST-073, TST-103) | supersedes (—) | superseded_by (—)

### REQ-014 — A points panel

- **Feature:** scoreboard
- **Status:** approved
- **Since:** sprint 5
- **Changed:** sprint 9 — reduced to a lean **leaderboard** (seat identity + total points only; DEC-048). *(Prior: sprint 8 — players marked by seat colour; the "winner" column + green marker removed.)*
- **Type:** functional
- **Actor:** player
- **Capability:** see each player's points and predicted tricks
- **Rationale:** the panel shows the running points (the prediction model's outcome) instead of round winners
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given the **points panel**, when it renders, then it is a lean **leaderboard**: each player's seat identity (seat colour + `(Pn)` tag + name) and their **total points** (the running total, REQ-011), sorted by points (winner-first). The per-round bid/tricks live in the compact pane (REQ-007 AC10) and the trick-result sumup — **not** in this panel. *(sprint 9 — TASK-073; DEC-048)*
  2. Given a round ends, when the panel updates, then the points are updated and the **round-winner display is removed**.
  3. Given the match ends, then the final points and the winner are shown.
  4. Given the points panel at any time, then each player's row is marked by that player's **seat colour** (a light tint from `theme.seatColors`, confirmed at DESIGN) **with a non-colour cue** (the seat's name/label); there is **no "winner" column** and no green winner marker; rows are sorted by points ("winner-first") throughout, and the winner is **named only at match end** (REQ-011 AC2) — mid-match no winner cue is shown — REQ-103 (never colour alone). *(sprint 8 — TASK-054)*
- **Traces:** derives_from (TASK-027, TASK-007, TASK-054) | tested_by (TST-074, TST-104, TST-105, TST-128) | supersedes (—) | superseded_by (—)

### REQ-015 — Select the bot's bidding difficulty

- **Feature:** prediction
- **Status:** approved
- **Since:** sprint 5
- **Changed:** — *(added during DESIGN, sprint 5 — a lightweight REQ amendment, DEC-030: the user asked for **both** bid policies, player-selectable)*
- **Type:** functional
- **Actor:** player
- **Capability:** choose how the bots pick their bids
- **Rationale:** two deterministic bid policies exist (an **expected-tricks** bid and a **simple** heuristic); a difficulty setting lets the player pick the challenge
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given the menu before a match, when it renders, then it offers a **bidding difficulty** selector with at least two options (an **expected-tricks** bid and a **simple** bid); one is the default.
  2. Given a difficulty is chosen, when the bots bid (REQ-010), then every bot uses that policy, and the policy is **deterministic**.
  3. Given the **expected-tricks** policy, then the bot bids the number of its cards whose rank strictly beats the unseen mean (REQ-006), clamped to 0..*r* and adjusted off an equalising total when it bids last.
  4. Given the **simple** policy, then the bot bids a fixed deterministic value (e.g. ⌊*r*/2⌋), clamped to 0..*r* and adjusted likewise.
- **Traces:** derives_from (TASK-007) | tested_by (TST-069, TST-071) | supersedes (—) | superseded_by (—)

### REQ-016 — Play a match against another human online

- **Feature:** online-play
- **Status:** approved
- **Since:** sprint 6
- **Changed:** sprint 8 — the online **game view and logic must match the local single-human game** (parity). *(Prior: unchanged since sprint 6.)*
- **Type:** functional
- **Actor:** player
- **Capability:** play a match against another human on a different browser over the network, from a shared room
- **Rationale:** the duel is local-only today (you + bots); the user wants real human opponents
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given two players on different browsers, when one creates a room and shares its code, and the other joins, then both are seated in the **same** match.
  2. Given an online match, when a player plays or bids, then the other player sees the move within a short, bounded time (relayed by the server).
  3. Given a player disconnects, then the match state is **held** for a bounded window so the player can rejoin (the exact policy is settled at DESIGN).
  4. Given an online match ends, then the result is shown to both players.
  5. Given the online mode, then a player's hand is **never** sent to an opponent's client **outside a blind-round bidding window** — the single exception is the scoped, never-persisted `blindReveal` sent only during a blind bidding window (DES-030 / DEC-041); the **server is authoritative** over the hidden state (the security review covers this).
  6. Given an online match, when it renders, then it uses the **same view components as the local single-human game** — the trick-result overlay (REQ-007 AC9), the bidding step, the history panel (REQ-013) and the points panel (REQ-014) — with **no reduced "minimal" online view**; parity is asserted per component (the same roles / accessible names as the local tests), not merely "similar". *(sprint 8 — TASK-058; reconciles the TASK-040 residue. A live-browser verification remains OQ-009, resolves_in TESTS.)*
- **Traces:** derives_from (TASK-028, TASK-058) | tested_by (TST-079, TST-080, TST-081, TST-082, TST-085, TST-096, TST-106, TST-112) | supersedes (—) | superseded_by (—)

### REQ-017 — A "Play online" mode in the menu

- **Feature:** online-menu
- **Status:** approved
- **Since:** sprint 6
- **Changed:** — *(amends REQ-008 with a second, separate mode)*
- **Type:** functional
- **Actor:** player
- **Capability:** choose **Play online** as a separate mode from the menu, distinct from the local match
- **Rationale:** the online mode is a distinct feature; the menu (REQ-008) is the entry point
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given the menu, when it renders, then a control accessible-named **Play online** is present alongside **Start match** (the local mode).
  2. Given the player activates **Play online**, then the online flow (create/join a room) begins; the local-match mode is unaffected.
  3. Keyboard-operable (REQ-103).
- **Traces:** derives_from (TASK-038) | tested_by (TST-083) | supersedes (—) | superseded_by (—)

### REQ-018 — Play on a smartphone screen

- **Feature:** mobile-ui
- **Status:** draft
- **Since:** sprint 7
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** play the whole game on a phone-sized screen without horizontal scrolling
- **Rationale:** the UI is a fixed 720-wide layout; the 2–5-player table overflows a phone (RVW-405)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a phone-width viewport (≤ 480 px), when the play page renders (2–5 players), then there is **no horizontal scroll** and the table + hands fit.
  2. Given any interactive control, when rendered at phone width, then its touch target is ≥ 44 px and it stays keyboard-reachable (REQ-103).
  3. Given the menu, help, bidding step, points panel and history, when rendered at phone width, then they are legible and usable (the panels stack).
- **Traces:** derives_from (TASK-041) | tested_by (TST-088) | supersedes (—) | superseded_by (—)

### REQ-019 — Face an LLM opponent (player-supplied key)

- **Feature:** llm-opponent
- **Status:** draft
- **Since:** sprint 7
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** optionally drive the opponent with an LLM using an API key **I type in**, without a key falling back to the rule-based bot
- **Rationale:** a smarter opponent for the last sprint (a project goal; TASK-009)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given no key, when a match runs, then the opponent is the existing rule-based bot (unchanged).
  2. Given a valid key, when it is the opponent's turn, then it is driven by an LLM response; a malformed/refused response falls back to the rule-based bot for that turn.
  3. Given the key, then it is held **in memory only** (never localStorage/sessionStorage, never logged, never in an error string or the URL) and sent **browser→provider directly**, never through the project's server.
  4. Given the outgoing prompt, then it carries **public information only** (never the human's hand).
- **Traces:** derives_from (TASK-009) | tested_by (TST-090) | supersedes (—) | superseded_by (—)

### REQ-020 — See the opponents' hands in the blind rounds (round 1 and the final round)

- **Feature:** blind-round
- **Status:** approved
- **Since:** sprint 7
- **Changed:** sprint 8 — extended to the **final round** (the pyramid's last deal); the reveal now shows **all opponents' hands** (reconciling the sprint-7 TASK-050 quick change). *(Prior: sprint 7 — amends REQ-010 AC1 / REQ-007 AC1 for round 1 only.)*
- **Type:** functional
- **Actor:** player
- **Capability:** in **round 1 and the final round**, see the opponents' hands (not my own) before bidding as usual
- **Rationale:** a variant rule the user asked for (moreideas #12, extended by #14); the middle rounds are unchanged
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given **round 1 or the final round** of a match, when a player bids, then they see **all opponents' hands** face-up (each rendered in its own seat area — the sprint-7 TASK-050 reveal) and **not** their own.
  2. Given the **other rounds**, when a player bids, then they see **their own** hand (unchanged).
  3. Given the bot in a blind round, then it bids using the **visible hand it is dealt** — the delivered policy (DES-025) is the seat's **left neighbour's** hand (`visibleHandFor`). The human sees **all** opponents' hands (AC1); the rule-based bot reads that single hand. Pinned here so code and requirement agree; the LLM adapter's prompt stays public-info-only (DES-031). *(sprint 8 — TASK-052)*
  4. Given the **"last possible round"**, it is the **final deal of the pyramid** (round 2·M — the pyramid's last, 1-card deal, which mirrors round 1), **not** the pyramid peak (round M). *(sprint 8 — settles the TASK-052 ambiguity.)*
- **Traces:** derives_from (TASK-035, TASK-050, TASK-052) | tested_by (TST-091, TST-107, TST-108, TST-109, TST-112) | supersedes (—) | superseded_by (—)

### REQ-021 — Leave a like: a name + 1–3 hearts; see the last 10

- **Feature:** likes
- **Status:** approved
- **Since:** sprint 9
- **Changed:** —
- **Type:** functional
- **Actor:** player / visitor
- **Capability:** leave a short "like" — a name, a 1–3 heart rating and the date — and see the most recent ones
- **Rationale:** let visitors leave a small public trace on the game (a lightweight guestbook)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the **entry menu only** (not the in-match pause overlay), when it renders, then a control accessible-named **Leave a like** is present; activating it opens an **overlay** with a **Name** field, a **hearts selector offering 1, 2 or 3 hearts**, and a **Send** control; keyboard-operable (REQ-103).
  2. Given the overlay, when the user activates **Send**, then the entry `{ name, hearts, date }` is stored **server-side** in a JSON file, **ephemeral per container** (no persistent volume is declared — entries are lost on redeploy; DEC-045 / OQ-008); the **date is set server-side** (ISO-8601, with time, UTC); **nothing is stored before Send**; the overlay confirms the save in a `role="status"` line.
  3. Given stored likes, when the overlay renders, then it shows the **last 10** entries (name, hearts, date) **newest first**; the server retains **at most the last 60**; ordering breaks ties by insertion order.
  4. Given the input, when it is submitted, then validation is **server-side authoritative** (the client is UX only): the **name is required** (trimmed length **1..40**) and **hearts ∈ {1,2,3}**; an invalid submission is rejected with **HTTP 400** and a machine-readable reason (**nothing is stored**).
  5. Given the overlay, when the player uses only the keyboard, then every control is reachable and operable, and the heart rating is **not conveyed by colour alone** (REQ-103).
- **Traces:** derives_from (TASK-065) | tested_by (TST-115, TST-116, TST-117, TST-118, TST-119, TST-123) | supersedes (—) | superseded_by (—)

## Non-Functional Requirements

### REQ-101 — Immediate, offline play

- **Feature:** game-rules
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** non-functional
- **Category:** performance
- **Metric:** time to deal a round; time to resolve a trick; time per bot decision (measured separately)
- **Target:** each < 100 ms on the reference environment (the course Node 22 container), and no network round-trip at any point — a generous ceiling against the intent's < 1 s budget
- **Measurement:** two separate timing assertions in the rules-engine unit tests (deal; trick), using a generous ceiling to avoid flakiness
- **Priority:** Must
- **Traces:** derives_from (TASK-001, TASK-002) | tested_by (TST-015, TST-016, TST-018) | supersedes (—) | superseded_by (—)

### REQ-102 — Every rule is covered by an automated test

- **Feature:** game-rules
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — the target now includes the prediction and multi-player rules (REQ-010/011/012)
- **Type:** non-functional
- **Category:** maintainability
- **Metric:** automated tests covering the rules engine
- **Target:** every acceptance criterion of REQ-001, REQ-002, REQ-005, REQ-006, REQ-010, REQ-011 and REQ-012 has at least one passing Vitest test, and the rules module meets the project coverage floor (≥ 60 % lines)
- **Measurement:** `npm run test:run` plus a line-coverage report
- **Priority:** Must
- **Traces:** derives_from (TASK-001, TASK-002, TASK-003, TASK-007, TASK-025) | tested_by (TST-001..018, TST-065, TST-066, TST-067, TST-070; coverage report) | supersedes (—) | superseded_by (—)

### REQ-103 — The app's screens are keyboard- and contrast-accessible

- **Feature:** screens
- **Status:** approved
- **Since:** sprint 3
- **Changed:** —
- **Type:** non-functional
- **Category:** usability (accessibility)
- **Rationale:** a **product-quality choice**: the screens are the project's only UI, must be usable without a mouse, and stay credible under an accessibility-aware review.
- **Standard:** WCAG 2.1 AA — SC **2.4.7** (focus visible), **1.4.3** (contrast), **1.4.11** (non-text contrast), **1.4.1** (use of colour).
- **Metric:** keyboard operability; focus visibility; text and non-text contrast; colour-independence of state
- **Target:** every interactive control on **every screen (menu, help, play page — including the new bidding, history and points controls)** is keyboard-reachable and operable with a visible focus indicator; all screen text contrast ≥ 4.5:1; interactive-control boundaries/indicators ≥ 3:1; no state conveyed by colour alone.
- **Measurement:** keyboard operability via Testing Library (jsdom, each screen); contrast via a unit test on the declared + composed colour pairs from `src/theme.ts`; focus **visibility** is a **manual browser check** (TST-039) since jsdom does not compute CSS. **No axe-core** (DEC-018).
- **Priority:** Must
- **Traces:** derives_from (TASK-005, TASK-020, TASK-021, TASK-026, TASK-027) | tested_by (TST-036..040, TST-053, TST-054, TST-055, TST-076, TST-113) | supersedes (—) | superseded_by (—)

### REQ-104 — The project's static checks pass

- **Feature:** build
- **Status:** approved
- **Since:** sprint 4
- **Changed:** —
- **Type:** non-functional
- **Category:** maintainability
- **Rationale:** the sprint-3 fix `e75929a` broke `npm run typecheck` after the test campaign recorded it clean; vitest does not type-check and `npm run build` compiles only the server sources (advisor ticket #4).
- **Metric:** exit status of `npm run typecheck`, run at DELIVER
- **Target:** `npm run typecheck` exits **0** on `main`; the DELIVER preflight runs it (a `review.custom_checks` entry, next to the DEC-020 reverse-trace check). The server project stays (approach B).
- **Measurement:** `npm run typecheck` in the DELIVER preflight
- **Priority:** Must
- **Traces:** derives_from (TASK-023) | tested_by (TST-056) | supersedes (—) | superseded_by (—)

### REQ-105 — The shipped artefact carries no starter API surface

- **Feature:** build
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 9 — a **second** listed `src/` network exception is added: `src/likes/client.ts` (the public likes endpoint — REQ-021/REQ-108, **DEC-045**). *(Prior: sprint 6 — the client-only clause scoped to the local mode, with `src/online/client.ts` (DEC-032) listed.)*
- **Type:** non-functional
- **Category:** security (attack surface) + maintainability
- **Rationale:** the course starter shipped an express server with an unauthenticated `POST /api/items` write route; the local game is client-only and never calls it, so it must not be shipped. *(Sprints 6–9 deliberately add server-backed surfaces — the online mode REQ-016/DEC-032, the LLM adapter REQ-019, and the likes endpoint REQ-021/DEC-045 — so this REQ scopes the client-only rule to every module except the listed exceptions.)*
- **Metric:** presence of the starter server in the source tree and the build
- **Target:** the unauthenticated `/api/*` routes and the sqlite database are **gone** (`server/db.ts`/`src/api.ts` deleted; `server/app.ts` static-only); express serves `dist/client` (DES-011) **and** the online + likes APIs. A policy scan asserts the starter routes and database are absent; every `src/` module except the listed network clients (`src/online/client.ts` — DEC-032; `src/game/llm.ts` — REQ-019/DEC-042; `src/likes/client.ts` — DEC-045) is network-free (TST-057, scoped at sprints 6/7/9).
- **Measurement:** a static policy test (level: policy) + the updated `package.json` scripts
- **Priority:** Must
- **Traces:** derives_from (TASK-022) | tested_by (TST-057, TST-060, TST-125) | supersedes (—) | superseded_by (—)

### REQ-106 — The online match state is persisted server-side

- **Feature:** persistence
- **Status:** approved
- **Since:** sprint 6
- **Changed:** —
- **Type:** non-functional
- **Category:** reliability (data) + security
- **Rationale:** an online match spans two clients and a disconnect/reload; the state must survive beyond one browser tab
- **Metric:** the online match state survives a client reload / reconnect for a bounded window
- **Target:** a match's state is stored server-side (a database); a client that reloads mid-match resumes the **same** state within the hold window (REQ-016 AC3). The exact store (engine choice, schema, retention) is settled at DESIGN.
- **Measurement:** an integration test reloads a client mid-match and resumes the same state
- **Priority:** Must
- **Traces:** derives_from (TASK-037) | tested_by (TST-081, TST-084, TST-087) | supersedes (—) | superseded_by (—)

### REQ-107 — A player-supplied API key never leaves the browser

- **Feature:** llm-opponent
- **Status:** draft
- **Since:** sprint 7
- **Changed:** —
- **Type:** non-functional
- **Category:** security
- **Rationale:** the project's first secret-handling surface (REQ-019)
- **Metric:** key exposure (storage, logs, DOM, URL, the project's server)
- **Target:** the key lives in memory only; it is never written to storage, never logged, never rendered, and never sent to the project's own server — the browser calls the provider directly. A policy test asserts no `localStorage`/`sessionStorage` reference to the key and no project-server proxy for it.
- **Measurement:** a policy test + a key-handling security review before PRODUCE
- **Priority:** Must
- **Traces:** derives_from (TASK-009) | tested_by (TST-089) | supersedes (—) | superseded_by (—)

### REQ-108 — The public "Leave a like" write endpoint is bounded and safe

- **Feature:** likes
- **Status:** approved
- **Since:** sprint 9
- **Changed:** —
- **Type:** non-functional
- **Category:** security
- **Rationale:** the likes overlay is the app's first **public, unauthenticated write** surface; an unbounded or unvalidated endpoint would be a spam/DoS and injection vector.
- **Metric:** the public likes endpoint's exposure
- **Target:** the endpoint accepts only a validated payload (name trimmed 1..40 chars; hearts ∈ {1,2,3}); the request body is capped (**≤ 4 KB**, else **HTTP 413**); it is **rate-limited to ≤ 5 writes per IP per minute** (over-limit → **HTTP 429**, nothing stored); the store caps at the **last 60** entries; **concurrent writes never lose or corrupt an entry** (the whole-file rewrite is atomic — write-temp-then-rename); stored text is rendered as **text nodes** (never HTML) and no stored field is ever interpreted.
- **Measurement:** an integration test posts an over-long name, invalid hearts, an oversized body and a `<script>`-bearing name and asserts the rejection (400/413) and text-safe rendering; a rate-limit test asserts the 429 bound; a concurrency test asserts no lost entry.
- **Priority:** Must
- **Traces:** derives_from (TASK-065) | tested_by (TST-118, TST-120, TST-121, TST-122, TST-123, TST-124) | supersedes (—) | superseded_by (—)

## Retired Requirements

_REQs that no longer apply. Kept here (never deleted) so their ids stay reserved._

### REQ-003 — Score the round and the match

- **Feature:** scoring
- **Status:** retired
- **Since:** sprint 1
- **Changed:** sprint 5 — **retired**: superseded by REQ-011
- **Type:** functional
- **Actor:** player
- **Capability:** (retired) see the round result and the final match result, draws included
- **Rationale:** (retired) the round/match scoring (most rounds → tricks → draw) is replaced by the prediction points model (REQ-011): the match is won by points and the round-winner display is removed.
- **Priority:** Must
- **Acceptance Criteria:** _(historical)_ most tricks wins a round; the match winner has the most rounds; if rounds are equal the most tricks; if both equal, the match is a draw.
- **Traces:** derives_from (TASK-003) | tested_by (TST-009, TST-010, TST-011 — **retired at TESTS**; TST-017 keeps its REQ-001/002/005 assertions, RVW-547) | supersedes (—) | superseded_by (REQ-011)

## Traceability Matrix

| Req ID  | Feature           | Since    | Design | Tests | Status | Superseded by |
|---------|-------------------|----------|--------|-------|--------|---------------|
| REQ-001 | game-setup        | sprint 1 | DES-001, DES-002 | TST-001..004, 015, 017, 061, 062 | approved | — |
| REQ-002 | trick-resolution  | sprint 1 | DES-003 | TST-005..008, 016, 017, 063, **114** | approved | — |
| REQ-003 | scoring           | sprint 1 | DES-003 | (retired) | **retired** | REQ-011 |
| REQ-004 | documentation     | sprint 1 | —      | TST-019 | approved | — |
| REQ-005 | turn-order        | sprint 1 | DES-002 | TST-012, TST-013, TST-014, TST-017, TST-064 | approved | — |
| REQ-006 | bot-opponent      | sprint 2 | DES-004 | TST-020..029, TST-068, TST-069 | approved | — |
| REQ-007 | play-page         | sprint 3 | DES-005, DES-007, DES-008, DES-024..029, **DES-033, DES-034** | TST-030..035, 045, 072, 073, 077, 097..101, 113, 114, **126, 129** | approved | — |
| REQ-008 | navigation        | sprint 4 | DES-010, DES-012, **DES-029** | TST-046, TST-047, TST-048, TST-049, TST-053, TST-058, TST-071, TST-078, **102** | approved | — |
| REQ-009 | help              | sprint 4 | DES-010, DES-012, **DES-026** | TST-052, TST-053, TST-075, TST-078, **110** | approved | — |
| REQ-010 | prediction        | sprint 5 | DES-015, **DES-026** | TST-065, TST-066, **111** | approved | — |
| REQ-011 | scoring           | sprint 5 | DES-015 | TST-067 | approved | — |
| REQ-012 | multi-player      | sprint 5 | DES-014 | TST-070 | approved | — |
| REQ-013 | table             | sprint 5 | DES-017, DES-028 | TST-073, 103, **127** | approved | — |
| REQ-014 | scoreboard        | sprint 5 | DES-017, DES-026 | TST-074, 104, 105, **128** | approved | — |
| REQ-015 | prediction        | sprint 5 | DES-016 | TST-069, TST-071 | approved | — |
| REQ-016 | online-play       | sprint 6 | DES-018, DES-019, DES-027, DES-030 | TST-079..082, 085, 096, 106, 112, **130, 131** | approved | — |
| REQ-017 | online-menu       | sprint 6 | DES-020 | TST-083 | approved | — |
| REQ-101 | game-rules        | sprint 1 | DES-002 | TST-015, TST-016, TST-018 | approved | — |
| REQ-102 | game-rules        | sprint 1 | DES-001 | TST-001..018, TST-065, TST-066, TST-067, TST-070 + coverage report | approved | — |
| REQ-103 | screens           | sprint 3 | DES-006, DES-008, DES-009, DES-010, DES-012, DES-026 | TST-036..040, 053, 054, 055, 076, 105, 113, **126..129** | approved | — |
| REQ-104 | build             | sprint 4 | —      | TST-056 | approved | — |
| REQ-105 | build             | sprint 4 | DES-011, DES-018 | TST-057, TST-060, TST-125 | approved | — |
| REQ-106 | persistence       | sprint 6 | DES-018 | TST-081, TST-084, TST-087 | approved | — |
| REQ-018 | mobile-ui         | sprint 7 | DES-021 | TST-088 | approved | — |
| REQ-019 | llm-opponent      | sprint 7 | DES-022 | TST-090 | approved | — |
| REQ-020 | blind-round       | sprint 7 | DES-023, **DES-025** | TST-091, **107, 108, 109** | approved | — |
| REQ-107 | llm-opponent      | sprint 7 | DES-022 | TST-089 | approved | — |
| REQ-021 | likes             | sprint 9 | DES-035 | TST-115..122 | approved | — |
| REQ-108 | likes             | sprint 9 | DES-036 | TST-118, 120, 121, 122, 124 | approved | — |

> **Sprint-8 amendments (reverse-trace).** REQ-002 (TST-114), REQ-007, REQ-008, REQ-009, REQ-010, REQ-013, REQ-014, REQ-016, REQ-020 and REQ-103 changed this sprint (`**Changed:** sprint 8`) and their `tested_by` bullets now carry the new TSTs (TST-097..114); the Traceability Matrix rows above are also updated. Sprint-8 task→REQ map: TASK-052→REQ-020; TASK-053/055→REQ-007; TASK-056→REQ-008; TASK-057→REQ-013; TASK-054→REQ-014; TASK-058→REQ-016; TASK-060→REQ-010/REQ-009; TASK-061→REQ-007/REQ-103; TASK-062→REQ-007/REQ-002.

> **Carry-over note (reverse-trace, synced across sprint 7).** The sprint-6 REQs **REQ-016, REQ-017 and REQ-106** now carry their `tested_by` bullets and matrix rows, and the **sprint-7 REQs (REQ-018/019/020/107)** carry theirs (TST-088..091). The reverse-trace class nevertheless recurred a **7th** time in sprint 7 — the sync did not at first reach the carried file (RVW-842/846) — and the deterministic check remains **blind to a changed/added REQ's own `tested_by` bullet** (the **TASK-034** case). It is carried faithfully so the next `/gse:reqs` reconciles it. **REQ-003 is retired** (superseded by REQ-011). **Residual audit (TASK-033):** REQ-102 (a meta-NFR) has no single `**Validates:**` TST at the REQ level — its substantive coverage is the coverage floor plus the sprint-7 policy TST-093/094; TST-009/010/011 still point at the retired REQ-003.

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`) — **refreshed at sprint 9 (re-checked at FIX: REQ-021 + REQ-108 added; the online view is at parity; the scoped blind reveal named)**. The sprint-8 changes (trick-result overlay, seat-coloured points, compact blind pane, scrollable history, in-match help control, last-round blind, online parity) are usability/accessibility/reliability refinements under the existing dimensions; no new quality dimension was introduced. No HIGH gap was raised._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | ✓ partial | REQ-101, REQ-006 | load/stress conditions N/A for a local rules engine; 10 000 bot decisions < 1 s; the online relay bound is measured by TST-080 |
| Security          | ✓ partial | REQ-016, REQ-105, REQ-106, REQ-107, **REQ-108** | the hidden-state invariant holds **outside a blind bidding window**; the blind reveal is the one scoped, never-persisted exception (DES-030/DEC-041); SQL is parameterised, tokens hashed; the LLM key stays in-browser (REQ-107 shipped in sprint 7); **residual** read-path rate-limit → TASK-040 lineage |
| Reliability       | ✓ partial | REQ-106 | the online match state survives a reload within the hold window (a TTL sweep, TST-087); the DB is **ephemeral in the container** (no volume) → TASK-040 |
| Usability         | ✓        | REQ-007, REQ-008, REQ-009, REQ-013, REQ-014, REQ-017, REQ-103, **REQ-021** | the play page (bidding + history + points + overlay) + the menu + help; **the online view is at parity with the local game** (REQ-016 AC6 / TASK-058, closing the TASK-040 residue) |
| Maintainability   | ✓        | REQ-102, REQ-104, REQ-004 | coverage floor defined; static checks gated at DELIVER; docs via REQ-004; the online layer imports the engine (no rule re-implementation, TST-085) |
| Accessibility     | ✓        | REQ-103      | WCAG 2.1 AA across **all screens**; focus visibility is a manual browser check (no axe-core — DEC-018) |
| Compatibility     | ✓        | REQ-101      | target browsers: the course stack (Chromium/Firefox/WebKit); no responsive target yet |

## Open Questions

_Structured entries auto-consumed by the activity-entry scan (spec P6). **Only pending questions are carried** from the sprint-8 close; OQ-007 (DEC-037), OQ-008 (DEC-038) and OQ-010 (accepted-deferred) were resolved at sprint 8. Full entries in [docs/archive/sprint-07/open-questions.md](../../archive/sprint-07/open-questions.md)._

- **OQ-009** — the online live verification (the lobby seats/bots + a real two-human match in a browser) — `resolves_in: TESTS` · `impact: behavioral` · **`status: pending`** (TESTS/TASK-074 closed the served-build half; the browser half remains open): the **served-build half is closed** — `tools/smoke-served-build.mjs` builds + serves the real `dist/client` through the production express host and probes 22 checks (200 HTML, the CSP + nosniff/XFO/Referrer-Policy, hashed-asset integrity, the SPA fallback, `/api/*` 404), wired as `npm run smoke:served` + **TST-131**; the **browser half (a real two-client match) is deferred** — Playwright is off (`testing.visual.enabled: false`) with no offline browser download. No browser check is claimed (P15).

_Resolved earlier: OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — resolved at sprint 7, the TASK-009 sprint, with the key-handling security review), OQ-004 (DESIGN, sprint 4), OQ-005 and OQ-006 (DESIGN, sprint 5 — DEC-030 / DEC-027), OQ-007 and OQ-008 (DESIGN, sprint 8 — DEC-037 / DEC-038), OQ-010 (PLAN, sprint 8 — accepted-deferred). The next `/gse:reqs` may raise new ones._

## Requirements Quality Pass — Sprint 8 (Step 7.5)

_`requirements-analyst` sub-agent, 2026-12-11. 8 findings (0 HIGH, 6 MEDIUM, 2 LOW) on the sprint-8 REQ amendments; all resolved inline before Persist._

| Finding | REQ | Resolution |
|---------|-----|------------|
| RVW-901 (MED) | REQ-007 AC9 | "tricks + bonus" undefined → reworded to "points this round (REQ-011 scoring) and the tricks taken". |
| RVW-902 (MED) | REQ-013 AC2 / Changed | "capped at 5" vs "5 at once" contradiction → clarified: the full history is retained; the pane is scrollable and shows ≤5 at once. |
| RVW-903 (MED) | REQ-007 AC10 vs REQ-020 AC1 | AC10 now scopes to a hand **hidden from the viewer** (non-blind); a blind round reveals the opponents face-up (REQ-020 AC1). |
| RVW-904 (MED) | REQ-007 AC9 / REQ-014 AC4 | "seat colour" undefined → referenced to the existing `theme.seatColors` set, confirmed at DESIGN. |
| RVW-905 (MED) | REQ-016 AC6 | "match" unmeasurable + browser-check vs `testing.visual.enabled: false` → AC6 names concrete parity components; the live-browser check stays **OQ-009** (TESTS). |
| RVW-906 (MED) | REQ-016/017/106 | body `draft` vs matrix `approved` → reconciled to one status (REQ-017/106 → approved; REQ-016 approved at the sprint-8 Gate). |
| RVW-907 (LOW) | REQ-008 AC8 | "same format" vague → "the same control type/role as New match, adjacent in the same header". |
| RVW-908 (LOW) | REQ-014 AC4 | winner unidentifiable mid-match → rows sorted by points with no mid-match winner cue; the winner is named at match end. |
