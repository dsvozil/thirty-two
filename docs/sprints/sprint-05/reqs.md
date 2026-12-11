---
gse:
  type: requirement
  sprint: 5
  branch: gse/sprint-05/integration
  carried_from: 4
  elicitation_summary: "Rules revision & table UX. The user wants the game to use a real playing deck — ranks 7, 8, 9, 10, J, Q, K, A instead of the abstract values 1–8 (confirmed: 7 lowest, A highest, suit order ♥<♦<♠<♣ unchanged, so the comparison RULE is unchanged — only the labels change). Matches must support 2–5 players (the human + up to four bots), keeping 3 rounds for every player count (a 5-player 3-round match deals 5+10+15 = 30 of 32 cards). Round prediction: before each round every player bids a trick count while seeing only their own hand; bidding starts to the leader's left and the leader bids last; the last bidder may not make the total equal the tricks available (no-total-hits, as in Oh Hell / Wizard). Scoring becomes points: a hit (bid == tricks) scores 10 + tricks, a miss scores only the tricks; points sum over the rounds; the match is won by most points (tie → most tricks → draw). The round-winner display is replaced by a points panel. Two table-UX asks: clear the table after each trick into a history panel, and show the trick count on demand (a '+' control). Quality expectations carried unchanged: immediate offline play, every rule tested, accessibility across all screens, the static checks passing. [Carried from sprint 4 — the overall intent originates in sprint 1 (INT-001); sprint 5 revises the rules (deck + players + prediction) and the table UI.]"
  traces:
    derives_from: [PLN-001, PLN-002, PLN-003, PLN-004, PLN-005]
    decided_by: [DEC-026]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Requirements — Sprint 5

> ID convention: REQ-001..REQ-099 functional, REQ-101..REQ-199 non-functional. IDs are project-unique and never reused.
>
> This file holds the complete current state of the project's requirements. `Since` = sprint that created a REQ (never changes); `Changed` = last sprint that modified it.
>
> _Carried from `docs/sprints/sprint-04/reqs.md` (`carried_from: 4`). Sprint 5 is a **rules revision**: the deck is relabelled (7→A), a match may have 2–5 players, round prediction introduces a points model, and two table-UX features are added. REQ-003 (the old round/match scoring) is **retired** — replaced by REQ-011 (points)._
>
> **INT-001 reconciliation (RVW-307).** The sprint-5 revision supersedes three clauses of the approved intent `docs/intent.md` (INT-001): "Two-player card duel" → **2–5 players** (REQ-012); "values 1–8" → **ranks 7–A** (REQ-001/REQ-002); "match winner: most rounds → most tricks → draw" → **most points → most tricks → draw** (REQ-011). INT-001's own text is not edited (it is the approved root); this note is the reconciliation pointer the intent→requirement trace needs.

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
  5. Given the deck, then it is the 32 common cards — ranks **7, 8, 9, 10, J, Q, K, A** across the four suits **♥ ♦ ♠ ♣** (the comparison order is in REQ-002).
- **Traces:** derives_from (TASK-001, TASK-019, TASK-025) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-015, TST-017, TST-061, TST-062) | supersedes (—) | superseded_by (—)

### REQ-002 — Resolve a trick (rank, then suit)

- **Feature:** trick-resolution
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — comparison is by **rank** (7..A) then suit; a trick may hold **2–5** played cards
- **Type:** functional
- **Actor:** player
- **Capability:** have the strongest card take the trick — higher rank first, higher suit between equal ranks — when the other players play after seeing the cards already played
- **Rationale:** the core rule of the duel
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the leader plays `8♥` and a player plays `7♣`, when the trick resolves, then `8♥` takes it (the higher rank wins).
  2. Given two cards of equal rank, when their suits are compared, then the higher suit wins for **every** suit pair (♥<♦<♠<♣) — checked table-driven over all equal-rank pairs, not only the extremes.
  3. Given a trick whose played cards number 2–5 (one per player), when it resolves, then the single highest card by (rank, then suit) takes the trick.
  4. Given a trick, when a player chooses, then its card is chosen **with the cards already played known**, and afterwards every player's hand has shrunk by exactly one card.
  5. Given any two distinct cards, when compared, then exactly one is stronger — a comparison is never a tie.
- **Traces:** derives_from (TASK-002, TASK-019, TASK-025) | tested_by (TST-005, TST-006, TST-007, TST-008, TST-016, TST-017, TST-063) | supersedes (—) | superseded_by (—)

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
- **Changed:** sprint 5 — the mean is over **ranks** (7..A); the bot also **bids** (a rule-based bid, policy fixed in DESIGN); it may face 1–4 opponents
- **Type:** functional
- **Actor:** player
- **Capability:** face a rule-based opponent that always plays a legal card, decides from public information only, bids legally, and answers in under one second
- **Rationale:** the duel needs opponents that answer immediately and do not cheat — local, rule-based, no network, no model
- **Priority:** Must
- **Definitions:**
  - **Card order** — "lowest"/"highest" mean smallest/largest under the engine's `compareCards` order (lower rank, then lower suit rank ♥<♦<♠<♣).
  - **Unseen set** — the 32 cards **minus the bot's own hand**. It is the public set the bot can enumerate; it does **not** reveal how the unseen cards split between the other players' hands and the undrawn deck. *(Marked for a later version: also subtracting the cards already played — the bot-difficulty setting, TASK-015.)*
  - **Beats the average** — a card beats the average when its **rank** is **strictly greater** than the arithmetic mean of the **ranks** of the unseen set; equal does not beat; suit rank is not used against the mean.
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
- **Changed:** sprint 5 — generalised to 2–5 players; the bidding phase precedes each round; the table clears between tricks (REQ-013); the panel shows points (REQ-014)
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
- **Traces:** derives_from (TASK-005, TASK-025, TASK-007) | tested_by (TST-030..033, TST-034, TST-045, TST-072, TST-073, TST-077) | supersedes (—) | superseded_by (—)

### REQ-008 — Start, resume and pause a match from a menu overlay

- **Feature:** navigation
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 5 — the menu gains a **2–5 player selector** before a match starts
- **Type:** functional
- **Actor:** player
- **Capability:** start a match (choosing 2–5 players), pause it and return to it, open the help screen, or knowingly start a new match — from a menu overlay
- **Rationale:** a menu makes the rules reachable and the app self-explanatory, and a **pause** menu lets the player check the rules without losing the game (DEC-023 — the board is preserved)
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) component tests, rendering `<App/>`; the screens live under `src/play/` so the structural policy scans cover them.
- **Acceptance Criteria:**
  1. Given the app is rendered (`<App/>`, no match in progress), when it loads, then it shows the menu with a button accessible-named **Start match**, a control named **How to play**, a **player-count selector** offering 2–5 players (default 2), and a **bidding-difficulty selector** (REQ-015); it renders **no hand** and **no `role="status"` turn line**.
  2. Given the menu with no match in progress, when the player picks a player count and activates **Start match**, then the play page appears and a match with that many players begins (REQ-012).
  3. Given a match in progress, when the player activates the **Menu** control on the play page, then the menu overlay appears **over** the play page with a **Resume** control and the match is **preserved**.
  4. Given the menu overlay over a live match, when the player activates **Resume** (or presses `Esc`), then the overlay closes and the **same** match resumes — not a new one.
  5. Given the menu overlay, when the player activates **How to play**, then the help overlay appears (REQ-009); **Back to menu** returns (the cycle is tested both ways).
  6. Given the menu overlay over a live match, when the player activates **New match**, then a **confirmation** is required first and, once confirmed, a **fresh** match begins (never silently).
  7. Given any screen, when the player uses only the keyboard, then every control is reachable and operable — per **REQ-103**.
- **Traces:** derives_from (TASK-020, TASK-025) | tested_by (TST-046, TST-047, TST-048, TST-049, TST-053, TST-058, TST-071, TST-078) | supersedes (—) | superseded_by (—)

### REQ-009 — Learn the rules on a help screen

- **Feature:** help
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 5 — covers the common deck (ranks 7–A), 2–5 players, round prediction and the points model (the old round-winner wording is replaced)
- **Type:** functional
- **Actor:** player
- **Capability:** read how to play — the cards, the players, the rounds, who wins a trick, how prediction and points work — with worked examples
- **Rationale:** the card order and the prediction/points rules are otherwise undiscoverable on screen
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) — render `<HelpScreen/>` and assert the **rendered text** contains the strings named below.
- **Acceptance Criteria:**
  1. Given the help screen, when it renders, then its rendered text contains the card order — the ranks `7 8 9 10 J Q K A` (A highest) and the suit order `♥ < ♦ < ♠ < ♣` — and a statement that a match has **3 rounds** dealing 1, 2 then 3 cards and can have **2–5 players**.
  2. Given the help screen, then its rendered text explains **who takes a trick** (rank first, then suit) and includes at least two worked examples (`8♥ vs 7♣ → 8♥ wins`; `8♥ vs 8♣ → 8♣ wins`, equal rank → higher suit).
  3. Given the help screen, then its rendered text explains **round prediction and points**: bidding before each round, the no-total-hits rule, and the scoring (a hit = 10 + tricks, a miss = tricks; the match is won by points).
  4. Given the help screen, when the player activates a control whose accessible name is **Back to menu**, then the menu appears (REQ-008).
  5. Given any control on the help screen, when the player uses only the keyboard, then it is reachable and operable — per **REQ-103**.
- **Traces:** derives_from (TASK-021, TASK-007, TASK-025, TASK-029) | tested_by (TST-052, TST-053, TST-075, TST-078) | supersedes (—) | superseded_by (—)

### REQ-010 — Predict the round's tricks (bidding)

- **Feature:** prediction
- **Status:** approved
- **Since:** sprint 5
- **Changed:** —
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
- **Traces:** derives_from (TASK-007) | tested_by (TST-065, TST-066) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** see each finished trick recorded in a history panel, with the table cleared between tricks
- **Rationale:** the table stays readable and the play history is reviewable
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given a trick resolves, when the next trick begins, then the played cards are **cleared** from the table and the finished trick is recorded in a **history panel** (the cards played and the winner).
  2. Given the history panel, then it lists the finished tricks of the match in order.
  3. Given the points panel (REQ-014), then each player's **trick count is shown on demand** (behind a labelled, `aria-expanded` disclosure, collapsed by default) — a distinct value from the predicted-tricks row (REQ-014) — not displayed directly.
- **Traces:** derives_from (TASK-026) | tested_by (TST-073) | supersedes (—) | superseded_by (—)

### REQ-014 — A points panel

- **Feature:** scoreboard
- **Status:** approved
- **Since:** sprint 5
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** see each player's points and predicted tricks
- **Rationale:** the panel shows the running points (the prediction model's outcome) instead of round winners
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given the **points panel**, when it renders, then it shows a **Points** column (the running total, REQ-011), each player's **predicted tricks** for the current round (REQ-010), and the **tricks taken so far** (REQ-013) on demand.
  2. Given a round ends, when the panel updates, then the points are updated and the **round-winner display is removed**.
  3. Given the match ends, then the final points and the winner are shown.
- **Traces:** derives_from (TASK-027, TASK-007) | tested_by (TST-074) | supersedes (—) | superseded_by (—)

### REQ-015 — Select the bot's bidding difficulty

- **Feature:** prediction
- **Status:** approved
- **Since:** sprint 5
- **Changed:** — *(added during DESIGN, 2026-12-11 — a lightweight REQ amendment, DEC-030: the user asked for **both** bid policies, player-selectable)*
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
- **Traces:** derives_from (TASK-005, TASK-020, TASK-021, TASK-026, TASK-027) | tested_by (TST-036..040, TST-053, TST-054, TST-055, TST-076) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
- **Type:** non-functional
- **Category:** security (attack surface) + maintainability
- **Rationale:** the course starter shipped an express server with an unauthenticated `POST /api/items` write route; the game is client-only and never calls it, so it must not be shipped.
- **Metric:** presence of the starter server in the source tree and the build
- **Target:** the unauthenticated `/api/*` routes and the sqlite database are **gone** (`server/db.ts`/`src/api.ts` deleted; `server/app.ts` static-only) and `src/` contains no `fetch`/`/api/` reference; express remains only as the static file server serving `dist/client` (DES-011). A policy scan asserts the API routes and the database are absent.
- **Measurement:** a static policy test (level: policy) + the updated `package.json` scripts
- **Priority:** Must
- **Traces:** derives_from (TASK-022) | tested_by (TST-057, TST-060) | supersedes (—) | superseded_by (—)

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
| REQ-002 | trick-resolution  | sprint 1 | DES-003 | TST-005..008, 016, 017, 063 | approved | — |
| REQ-003 | scoring           | sprint 1 | DES-003 | (retired) | **retired** | REQ-011 |
| REQ-004 | documentation     | sprint 1 | —      | TST-019 | approved | — |
| REQ-005 | turn-order        | sprint 1 | DES-002 | TST-012, TST-013, TST-014, TST-017, TST-064 | approved | — |
| REQ-006 | bot-opponent      | sprint 2 | DES-004 | TST-020..029, TST-068, TST-069 | approved | — |
| REQ-007 | play-page         | sprint 3 | DES-005, DES-007, DES-008 | TST-030..035, 045, 072, 073, 077 | approved | — |
| REQ-008 | navigation        | sprint 4 | DES-010, DES-012 | TST-046, TST-047, TST-048, TST-049, TST-053, TST-058, TST-071, TST-078 | approved | — |
| REQ-009 | help              | sprint 4 | DES-010, DES-012 | TST-052, TST-053, TST-075, TST-078 | approved | — |
| REQ-010 | prediction        | sprint 5 | DES-015 | TST-065, TST-066 | approved | — |
| REQ-011 | scoring           | sprint 5 | DES-015 | TST-067 | approved | — |
| REQ-012 | multi-player      | sprint 5 | DES-014 | TST-070 | approved | — |
| REQ-013 | table             | sprint 5 | DES-017 | TST-073 | approved | — |
| REQ-014 | scoreboard        | sprint 5 | DES-017 | TST-074 | approved | — |
| REQ-015 | prediction        | sprint 5 | DES-016 | TST-069, TST-071 | approved | — |
| REQ-101 | game-rules        | sprint 1 | DES-002 | TST-015, TST-016, TST-018 | approved | — |
| REQ-102 | game-rules        | sprint 1 | DES-001 | TST-001..018, TST-065, TST-066, TST-067, TST-070 + coverage report | approved | — |
| REQ-103 | screens           | sprint 3 | DES-006, DES-008, DES-009, DES-010, DES-012 | TST-036..040, TST-053, TST-054, TST-055, TST-076 | approved | — |
| REQ-104 | build             | sprint 4 | —      | TST-056 | approved | — |
| REQ-105 | build             | sprint 4 | DES-011 | TST-057, TST-060 | approved | — |

> **All sprint-5 REQs are `approved`** and their `tested_by` bullets + matrix Design/Tests cells are **synced** (fixed at FIX, RVW-540/621). **REQ-003 is retired** (superseded by REQ-011). The sprint-4 four (REQ-008/009/104/105) were synced at REQS (RVW-159/301); REQ-009's superseded TST-050/051 are replaced by TST-075 (RVW-548); TST-017 stays live on REQ-001/002/005 (RVW-547).

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | ✓ partial | REQ-101, REQ-006 | load/stress conditions N/A for a local rules engine; 10 000 bot decisions < 1 s |
| Security          | —        | —            | no auth/data in the rules engine; the LLM key (last sprint) is handled in-browser (OQ-003) |
| Reliability       | —        | —            | the engine is deterministic pure functions; no uptime target applies to a client app |
| Usability         | ✓        | REQ-007, REQ-008, REQ-009, REQ-013, REQ-014, REQ-103 | the play page (bidding + history + points) + the menu (player count) + help |
| Maintainability   | ✓        | REQ-102, REQ-104, REQ-004 | coverage floor defined; static checks gated at DELIVER; docs via REQ-004 |
| Accessibility     | ✓        | REQ-103      | WCAG 2.1 AA across **all screens**, incl. the new bidding/history/points controls; focus visibility is a manual browser check (no axe-core — DEC-018) |
| Compatibility     | ✓        | REQ-101      | target browsers: the course stack (Chromium/Firefox/WebKit); no responsive target yet |

## Open Questions

_Structured entries auto-consumed by the activity-entry scan (spec P6)._

- **OQ-005** — How does the rule-based bot choose its bid? It must bid a legal value and respect the no-total-hits constraint when it bids last (REQ-006 AC8), but the policy is not a requirement — an implementation decision.
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "Resolved at DESIGN (DEC-030): the bot has **two deterministic bid policies** — 'expected-tricks' (the count of its cards whose rank strictly beats the unseen mean) and 'simple' (a fixed value, ⌊r/2⌋). The player selects between them with a **bidding-difficulty** setting — new **REQ-015** (a lightweight REQ amendment added at DESIGN). Both clamp to 0..r and adjust off an equalising total when bidding last."
  - answered_by: user
  - confidence: verified
  - traces: [DEC-030, REQ-015, REQ-006]
  - raised_at: sprint 5 (REQ-006/REQ-010)
- **OQ-006** — The deck's internal model: keep the `CardValue` ordinal 1..8 and relabel only the display (7..A), or introduce a true rank type? It affects `compareCards`, the bot's mean, card ids (`7H`) and the tests.
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "Resolved at DESIGN (DEC-027): a **numeric rank 7..14** (10=10, J=11, Q=12, K=13, A=14) replaces the ordinal value 1..8; a `rankLabel()` maps rank→display (`7`..`A`). Comparison and the bot's mean stay numeric; card ids become `rankLabel+suit` (`7H`, `JH`, `AH`)."
  - answered_by: user
  - confidence: verified
  - traces: [DEC-027, REQ-001, REQ-002]
  - raised_at: sprint 5 (REQ-001/REQ-002)

_Resolved (carried): OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — deferred to the TASK-009 sprint), OQ-004 (DESIGN, sprint 4). Resolved (sprint 5): OQ-005, OQ-006 (DESIGN)._

## Requirements Quality Pass — Step 7.5 (RVW-300..313)

_Audit of the sprint-5 draft by the `requirements-analyst` (fresh context). **14 findings — 1 HIGH, 6 MEDIUM, 7 LOW** — all resolved inline before persist (HIGH/MEDIUM must be; the LOWs were folded in or accepted)._

- **RVW-303 [HIGH]** — REQ-007 AC2 contradicted REQ-010 AC2 (the human shown bidding *first* vs the leader bidding *last*) → REQ-007 AC2 rewritten order-agnostic.
- **RVW-300 [MEDIUM]** — TASK-019 absent from REQ-001/002/006 `derives_from` → added.
- **RVW-301 [MEDIUM]** — the RVW-159 reverse-trace defect (REQ-008/009/104/105) → **synced now** (see the matrix note).
- **RVW-304 [MEDIUM]** — REQ-010 AC3 ambiguity (who rejects?) + the *r* = 1 boundary unstested → AC3 rewritten (UI-unselectable + engine `RuleError`, REQ-006 AC5) + AC6 added.
- **RVW-305 [MEDIUM]** — REQ-011 tie-break chain → AC2 reworded (most total tricks **among those tied**) + AC4 for a multi-way tie.
- **RVW-306 [MEDIUM]** — REQ-006 AC1 "beats it" not generalised to >2 players → "beats the strongest card played so far in the trick".
- **RVW-307 [MEDIUM]** — INT-001 reconciliation → note added at the top of this file.
- **RVW-302/308/309/310/311/312/313 [LOW]** — matrix-note scope (naming all four REQs); REQ-012 scoped to the human/bot split; the panel named once (REQ-014) + REQ-013 references it; REQ-007 test notation fixed (`TST-030..033, TST-034, TST-045`); TST-009..011 flagged for retirement at TESTS; the bot-bid policy required deterministic; TASK-007's backlog entry synced (description, `implements: [REQ-010, REQ-011]`, priority `must`).
