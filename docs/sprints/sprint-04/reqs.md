---
gse:
  type: requirement
  sprint: 4
  branch: gse/sprint-04/integration
  carried_from: 3
  elicitation_summary: "User wants a browser card duel vs a rule-based bot: 32 cards (values 1-8, suits rank H<D<S<C), 3 rounds dealing 1/2/3 cards, sequential play (leader plays, opponent exploits what it sees), value-then-suit comparison, round/match scoring with draws, and turn order (random first leader, alternating rounds, winner leads next). Sprint 1 = rules engine only (pure functions + tests), no UI. Quality expectations: immediate, offline play (no network round-trip) and automated test coverage of every rule. Plus a recurring per-sprint feature document (Markdown -> HTML, a picture per feature). [Carried from sprint 1 — the elicitation summary describes the overall intent; sprint 2 added the bot (REQ-006); sprint 3 added the play page + accessibility (REQ-007, REQ-103); sprint 4 added the main menu + help screen (REQ-008, REQ-009) and the static-checks NFR (REQ-104), with the accessibility target widened to all screens (REQ-103).]"
  traces:
    derives_from: [PLN-001, PLN-002, PLN-003, PLN-004]
    decided_by: []
  status: approved
  created: "2026-12-10"
  updated: "2026-12-11"
---

# Requirements — Sprint 4

> ID convention: REQ-001..REQ-099 functional, REQ-101..REQ-199 non-functional. IDs are project-unique and never reused.
>
> This file holds the complete current state of the project's requirements. `Since` = sprint that created a REQ (never changes); `Changed` = last sprint that modified it.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/reqs.md` (`carried_from: 3`). The first activity that edits this file sets `status: draft`._

## Functional Requirements

### REQ-001 — Deal a match

- **Feature:** game-setup
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** start a match whose hands are dealt correctly each round
- **Rationale:** the duel needs a fair, repeatable deal from the 32-card deck
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a new match, when round *r* begins, then each player holds exactly *r* cards (round 1→1, 2→2, 3→3).
  2. Given a full match, when all three rounds have been dealt, then the 12 cards dealt across the match are distinct (12 out of 32) — no card id is dealt twice.
  3. Given a full match played to the end, when it finishes, then each player has played exactly 6 distinct cards.
  4. Given 1 000 simulated matches, when dealt and played, then every hand size is (*r*, *r*) and zero duplicate card ids occur.
- **Traces:** derives_from (TASK-001) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-015, TST-017) | supersedes (—) | superseded_by (—)

### REQ-002 — Resolve a trick (value, then suit)

- **Feature:** trick-resolution
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** have the stronger card take the trick — higher value first, higher suit between equal values — when the opponent plays after seeing the leader's card
- **Rationale:** the core rule of the duel
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the leader plays `7♥` and the opponent plays `4♣`, when the trick resolves, then `7♥` takes it (the higher value wins).
  2. Given two cards of equal value, when their suits are compared, then the higher suit wins for **every** suit pair (♥<♦<♠<♣) — checked table-driven over all equal-value pairs, not only the extremes.
  3. Given a trick, when the opponent chooses, then its card is chosen **with the leader's played card known**, and afterwards both hands have shrunk by exactly one card.
  4. Given any two distinct cards, when compared, then exactly one of them takes the trick — a trick is never a tie.
- **Traces:** derives_from (TASK-002) | tested_by (TST-005, TST-006, TST-007, TST-008, TST-016, TST-017) | supersedes (—) | superseded_by (—)

### REQ-003 — Score the round and the match

- **Feature:** scoring
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** see the round result and the final match result, draws included
- **Rationale:** know who won, and that a draw is a legitimate outcome
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a round ends, when scored, then the player with the most tricks wins it; an equal-tricks round is drawn and awards no point.
  2. Given a match ends, when scored, then the winner has the most rounds; if rounds are equal, the most tricks; if both are equal, the match is a draw.
  3. Given recorded trick sequences (human wins round 1, round 2 drawn 1–1, human loses round 3 1–2), when scored, then rounds are 1–1, tricks 3–3, and the result is "draw".
- **Traces:** derives_from (TASK-003) | tested_by (TST-009, TST-010, TST-011, TST-017) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** know who plays first on each trick, since the second player exploits what it sees
- **Rationale:** turn order decides who plays second and therefore who holds the information advantage
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a new match, when it starts, then the first leader of the match is chosen at random.
  2. Given a new round, when it starts, then the first leader alternates between the two players (round 2 the other player than round 1, round 3 back, …).
  3. Given a trick, when it ends, then the winner of that trick leads the next trick.
- **Traces:** derives_from (TASK-002, TASK-003) | tested_by (TST-012, TST-013, TST-014, TST-017) | supersedes (—) | superseded_by (—)

### REQ-006 — The bot plays legally and quickly (R4)

- **Feature:** bot-opponent
- **Status:** approved
- **Since:** sprint 2
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** face a rule-based opponent that always plays a legal card, decides from public information only, and answers in under one second
- **Rationale:** the duel needs an opponent that answers immediately and does not cheat — local, rule-based, no network, no model
- **Priority:** Must
- **Definitions:**
  - **Card order** — "lowest"/"highest" mean smallest/largest under the engine's `compareCards` order (lower value, then lower suit rank ♥<♦<♠<♣).
  - **Unseen set** — the 32 cards **minus the bot's own hand** (the current version). It is the public set the bot can enumerate; it does **not** reveal how the unseen cards split between the opponent's hand and the undrawn deck. *(**Marked for a later version:** also subtracting the cards already played this match — that refinement becomes a **bot-difficulty setting** (a harder bot that remembers what has been played); tracked as TASK-015.)*
  - **Beats the average** — a card beats the average when its **value** is **strictly greater** than the arithmetic mean of the **values** of the unseen set (`card.value > mean(unseen values)`); equal does not beat; suit rank is not used against the mean.
- **Acceptance Criteria:**
  1. Given the bot plays **second** against a card just played, when it chooses, then it plays the lowest card that beats it (by `compareCards`); if none beats it, it plays its lowest card.
  2. Given the bot **leads**, when it chooses, then it plays the lowest card whose value strictly beats the average value of the unseen set; if none beats that average, it plays its lowest card.
  3. Given any hand and either role, when the bot chooses, then (a) the returned card is **in the bot's hand**, and (b) the choice is a pure function of the bot's hand + the unseen set (+ the played card when second) — it is never given, and never reads, the opponent's hand array.
  4. Given the bot module, when statically scanned, then it makes no network call and imports no model/HTTP client (local, rule-based) — in the style of the TST-018 framework-free scan.
  5. Given an empty hand, when the bot chooses, then it raises the engine's `RuleError`; and when leading the unseen set is always non-empty (the opponent holds ≥ 1 card), so the average is always defined.
  6. Given the reference environment (the course Node 22 container), when 10 000 bot decisions are run, then they complete in **under 1 second total** (a generous ceiling asserted over a loop, not per call — see REQ-101 for the 100 ms per-operation intent).
  7. Given the bot used as a player's policy, when a seeded 3-round match runs, then it leads and plays second correctly and a valid `MatchResult` is produced.
- **Traces:** derives_from (TASK-004) | tested_by (TST-020, TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-029) | supersedes (—) | superseded_by (—)

### REQ-007 — Play a match against the bot in the browser

- **Feature:** play-page
- **Status:** approved
- **Since:** sprint 3
- **Changed:** sprint 4 — entry re-anchored: AC1 now takes the play page as given (the menu, REQ-008, owns app entry); Rationale corrected (the play page is one of the app's screens)
- **Type:** functional
- **Actor:** player
- **Capability:** play a full 3-round match against the bot in the browser, on one screen
- **Rationale:** the duel must be startable, playable and finishable in a coffee break; this is the game's core screen — one of the app's screens (the menu REQ-008 and the help screen REQ-009 sit beside it)
- **Priority:** Must
- **Test layer:** Vitest + **Testing Library** (jsdom) component tests — the page is rendered with a fixture deal and asserted by role/accessible name; the bot's move is pinned by the fixture. Playwright/E2E is deferred (`testing.visual.enabled: false`) and revisited when that switch is enabled.
- **Acceptance Criteria:**
  1. Given the play page is shown (after **Start match**, REQ-008), when a match starts, then the player sees **their hand** as playable cards, the **bot's hand face-down** as exactly *r* face-down cards (*r* = the round number, REQ-001), and a `role="status"` line naming whose turn it is (the leader).
     - *Example:* round 1, the player leads → status reads `You lead`; the bot shows 1 face-down card.
  2. Given the player leads, when they play a card, then it appears on the table, the **bot answers** with the card the engine's `decideCard` returns for that fixture input (the rendered bot card equals the fixture's expected card), a `role="status"` result line matching `^\d+[HDSC] beats \d+[HDSC]` (or the draw form) appears, and the scoreboard's **Tricks** cell for the winner increments by exactly 1.
     - *Example:* player hand `[7♥, 2♣]`, player leads `7♥`; the bot cannot beat 7, so it plays `3♥` → status `7♥ beats 3♥ — you take the trick`, Tricks shows You 1 / Bot 0.
  3. Given the bot leads, when it plays, then the player **sees the bot's played card** and the player's hand becomes interactive to answer.
     - *Guarded:* before the bot has led, the player's hand is **non-interactive** (not focusable, not clickable) — sequential play, REQ-002.
  4. Given the match ends, when it finishes, then the **final result** (rounds won, tricks, winner or draw) is shown in a `role="status"` summary, and a `New match` button (`role="button"`, accessible name `New match`) starts a fresh match from a new shuffle with a newly drawn first leader (REQ-005).
     - *Example:* the sprint-1 drawn match (1–1 rounds, 3–3 tricks, REQ-003 AC3) shows `Draw`.
     - The `New match` button is available at any time (the preview scaffold's persistent button); invoking it mid-match discards the current match and reshuffles.
  5. Given the page, when it renders, then **all rule logic comes from `src/game/`**: an import-graph policy test asserts the play-page modules import game behaviour only from `src/game/` and contain no local `compareCards`, `resolveTrick` or `decideCard` reimplementation (DEC-001/DES-001); the page holds view state only.
  6. Given the bot's hand is rendered face-down, then **no bot card value or suit id appears anywhere in the rendered DOM or in any accessible name** — only the card *count* is exposed (the bot must rely on public information, REQ-006 AC3).
  7. Given the player uses only the **keyboard**, when they navigate the hand and the buttons, then every interactive control is reachable and operable — per **REQ-103** (this AC states the functional requirement; the accessibility detail is single-sourced in REQ-103).
- **Traces:** derives_from (TASK-005) | tested_by (TST-030..035, 034, 045) | supersedes (—) | superseded_by (—)

### REQ-008 — Start, resume and pause a match from a menu overlay

- **Feature:** navigation
- **Status:** approved
- **Since:** sprint 4
- **Changed:** sprint 4 — revised during PREVIEW after the ux-advocate pass (RVW-149/150): the menu gains a **Resume/Close** control and a distinct, confirmed **New match**, and the play page gains a **Menu** opener, so the mid-match pause/resume flow is actually reachable
- **Type:** functional
- **Actor:** player
- **Capability:** start a match, pause it and return to it, open the help screen, or knowingly start a new match — from a menu overlay
- **Rationale:** the app currently drops straight into a match; a menu makes the rules reachable and the app self-explanatory (the RVW-103 discoverability gap), and a **pause** menu lets the player check the rules without losing the game (DEC-023 — the board is preserved).
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) component tests — the screens are rendered with the real engine (`<App/>`), assertions query by role/accessible name. The screens live under `src/play/` (e.g. `src/play/Menu.tsx`, `src/play/HelpScreen.tsx`) so the structural policy scans (TST-034/045) cover them.
- **Acceptance Criteria:**
  1. Given the app is rendered (`<App/>`, no match in progress), when it loads, then it shows the menu with a button accessible-named **Start match** and a control named **How to play**, and it renders **no hand** and **no `role="status"` turn line**.
  2. Given the menu with no match in progress, when the player activates **Start match**, then the play page appears and a match begins (REQ-007).
  3. Given a match in progress, when the player activates the **Menu** control on the play page, then the menu overlay appears **over** the play page with a **Resume** control and the match is **preserved**.
  4. Given the menu overlay over a live match, when the player activates **Resume** (or presses `Esc`), then the overlay closes and the **same** match resumes — not a new one.
  5. Given the menu overlay, when the player activates **How to play**, then the help overlay appears (REQ-009); **Back to menu** returns (the cycle is tested both ways).
  6. Given the menu overlay over a live match, when the player activates **New match**, then a **confirmation** is required first and, once confirmed, a **fresh** match begins (the paused one is discarded knowingly — never silently).
  7. Given any screen, when the player uses only the keyboard, then every control is reachable and operable — per **REQ-103** (contrast, focus visibility and keyboard operability across all screens).
- **Traces:** derives_from (TASK-020) | tested_by (—) | supersedes (—) | superseded_by (—)

### REQ-009 — Learn the rules on a help screen

- **Feature:** help
- **Status:** approved
- **Since:** sprint 4
- **Changed:** —
- **Type:** functional
- **Actor:** player
- **Capability:** read how to play — the suit order, the card values, the rounds, and who wins a trick or a round — with worked examples
- **Rationale:** the suit order (♥<♦<♠<♣) is otherwise undiscoverable on screen; a first-time player cannot learn the rule set from the page (RVW-103)
- **Priority:** Should
- **Test layer:** Vitest + **Testing Library** (jsdom) — render `<HelpScreen/>` and assert the **rendered text** contains the strings named below (substring match on the screen's text).
- **Acceptance Criteria:**
  1. Given the help screen, when it renders, then its **rendered text** contains the suit order `♥ < ♦ < ♠ < ♣`, the card values `1–8`, and a statement that a match has **3 rounds** dealing 1, 2 then 3 cards.
  2. Given the help screen, then its rendered text explains **who takes a trick** (value first, then suit) and **who wins a round and the match** (most tricks, then most rounds; ties draw), and includes **at least two worked examples**: a trick example (`7♥ vs 4♣` → 7♥ wins; `5♥ vs 5♣` → 5♣ wins) **and** the drawn-match example (1–1 rounds / 3–3 tricks → draw, REQ-003 AC3).
  3. Given the help screen, when the player activates a control whose accessible name is **Back to menu**, then the menu appears (REQ-008).
  4. Given any control on the help screen, when the player uses only the keyboard, then it is reachable and operable — per **REQ-103** (contrast, focus visibility and keyboard operability across all screens).
- **Traces:** derives_from (TASK-021) | tested_by (—) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
- **Type:** non-functional
- **Category:** maintainability
- **Metric:** automated tests covering the rules engine
- **Target:** every acceptance criterion of REQ-001, REQ-002, REQ-003, REQ-005 and REQ-006 has at least one passing Vitest test, and the rules module meets the project coverage floor (≥ 60 % lines — the `testing.coverage.minimum` in config, chosen as a floor for a small greenfield module)
- **Measurement:** `npm run test:run` plus a line-coverage report
- **Priority:** Must
- **Traces:** derives_from (TASK-001, TASK-002, TASK-003) | tested_by (TST-001..018; coverage report — src/game 98.13% lines, refreshed at sprint 4) | supersedes (—) | superseded_by (—)

### REQ-103 — The app's screens are keyboard- and contrast-accessible

- **Feature:** screens
- **Status:** approved
- **Since:** sprint 3
- **Changed:** sprint 4 — scope widened from the play page to **all screens** (the menu REQ-008 and the help screen REQ-009, TASK-020/021)
- **Type:** non-functional
- **Category:** usability (accessibility)
- **Rationale:** a **product-quality choice** (not a course mandate): the screens are the project's only UI, must be usable without a mouse, and stay credible under an accessibility-aware review.
- **Standard:** WCAG 2.1 AA — success criteria **2.4.7** (focus visible), **1.4.3** (contrast, minimum), **1.4.11** (non-text contrast) and **1.4.1** (use of colour).
- **Metric:** keyboard operability; focus visibility; text and non-text contrast; colour-independence of state
- **Target:** every interactive control on **every screen (menu, help, play page)** is keyboard-reachable and operable with a visible focus indicator; **all screen text** contrast ≥ 4.5:1; interactive-control boundaries/indicators ≥ 3:1; no state conveyed by colour alone.
- **Measurement:**
  - *keyboard operability* — Testing Library (jsdom): tab order plus `Enter`/`Space` activation assert the handler fires, **on each screen** (play page, menu, help);
  - *contrast* — a unit test computes each **declared** colour pair's WCAG ratio from the hex values in the shared token module (`src/theme.ts`) **and the composed/rendered pairs each screen applies**. The new screens **reuse the `src/theme.ts` tokens** (and export any per-screen style helper, like `handCardStyle`/`tableFaceStyle`) so their pairs are read by the same test — a pair below 4.5:1 cannot slip through (RVW-109, RVW-136);
  - *focus visibility* — jsdom does not compute CSS, so focus **visibility** is a **manual browser check** (TST-039), which now covers **the menu and help screens too**; the automated suite proves keyboard **reachability** only. **No axe-core** — DEC-018 declined that dependency, and the browser's default focus outline stays untokenised.
- **Priority:** Must
- **Traces:** derives_from (TASK-005, TASK-020, TASK-021) | tested_by (TST-036..040) | supersedes (—) | superseded_by (—)

### REQ-104 — The project's static checks pass

- **Feature:** build
- **Status:** approved
- **Since:** sprint 4
- **Changed:** —
- **Type:** non-functional
- **Category:** maintainability
- **Rationale:** the sprint-3 fix `e75929a` broke `npm run typecheck` *after* the test campaign recorded it clean; vitest does not type-check and `npm run build` compiles only the server sources, so nothing caught it before delivery (advisor ticket #4).
- **Metric:** exit status of `npm run typecheck`, run at DELIVER
- **Target:** `npm run typecheck` exits **0** on `main`; the DELIVER preflight is **extended to run it** (a new `review.custom_checks` entry, next to the DEC-020 reverse-trace check) so a type error cannot ship. The server project stays (approach B), so the `tsc -p tsconfig.server.json` leg is **kept**.
- **Measurement:** `npm run typecheck` in the DELIVER preflight (and available ad hoc / in any future CI)
- **Priority:** Must
- **Traces:** derives_from (TASK-023) | tested_by (—) | supersedes (—) | superseded_by (—)

### REQ-105 — The shipped artefact carries no starter API surface

- **Feature:** build
- **Status:** approved
- **Since:** sprint 4
- **Changed:** —
- **Type:** non-functional
- **Category:** security (attack surface) + maintainability
- **Rationale:** the course starter shipped an express server with an unauthenticated `POST /api/items` write route (RVW-096, [DESIGN-SECURITY]); the game is client-only and never calls it, so it must not be shipped.
- **Metric:** presence of the starter server in the source tree and the build
- **Target:** the unauthenticated `/api/*` routes and the sqlite database are **gone** (`server/db.ts` and `src/api.ts` deleted; `server/app.ts` becomes **static-only**) and `src/` contains no `fetch`/`/api/` reference; **express remains only as the static file server** serving `dist/client` (DES-011), so `npm start` and the deploy contract still work. A policy scan asserts the API routes and the database are absent.
- **Measurement:** a static policy test (level: policy) + the updated `package.json` scripts (TASK-022)
- **Priority:** Must
- **Traces:** derives_from (TASK-022) | tested_by (—) | supersedes (—) | superseded_by (—)

## Retired Requirements

_REQs that no longer apply. Kept here (never deleted) so their ids stay reserved._

_None yet._

## Traceability Matrix

| Req ID  | Feature           | Since    | Design | Tests | Status | Superseded by |
|---------|-------------------|----------|--------|-------|--------|---------------|
| REQ-001 | game-setup        | sprint 1 | DES-001, DES-002 | TST-001, TST-002, TST-003, TST-004, TST-015, TST-017 | approved | — |
| REQ-002 | trick-resolution  | sprint 1 | DES-003 | TST-005, TST-006, TST-007, TST-008, TST-016, TST-017 | approved | — |
| REQ-003 | scoring           | sprint 1 | DES-003 | TST-009, TST-010, TST-011, TST-017 | approved | — |
| REQ-004 | documentation     | sprint 1 | —      | TST-019 | approved | — |
| REQ-005 | turn-order        | sprint 1 | DES-002 | TST-012, TST-013, TST-014, TST-017 | approved | — |
| REQ-006 | bot-opponent      | sprint 2 | DES-004 | TST-020, TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-029 | approved | — |
| REQ-007 | play-page         | sprint 3 | DES-005, DES-007, DES-008 | TST-030..035, 034, 045 | approved | — |
| REQ-008 | navigation        | sprint 4 |        |       | approved | — |
| REQ-009 | help              | sprint 4 |        |       | approved | — |
| REQ-101 | game-rules        | sprint 1 | DES-002 | TST-015, TST-016, TST-018 | approved | — |
| REQ-102 | game-rules        | sprint 1 | DES-001 | TST-018 + coverage report (src/game 98.13% lines) | approved | — |
| REQ-103 | screens           | sprint 4 | DES-006, DES-008, DES-009 | TST-036..040 | approved | — |
| REQ-104 | build             | sprint 4 |        |       | approved | — |
| REQ-105 | build             | sprint 4 |        |       | approved | — |

> REQ-008/009/104/105 are new `draft` REQs of sprint 4 — their Design/Tests cells are filled by DESIGN and TESTS. REQ-103 was **widened** in sprint 4 (play page → all screens) and its slug is now `screens`; REQ-007 was re-anchored (`Changed: sprint 4`) so entry belongs to REQ-008. REQ-102's figure was refreshed to 98.13 % (was a stale 98.48 % — RVW-121, TASK-016).

> REQ-007 and REQ-103 are `approved`: their **Design** and **Tests** cells are filled (DESIGN and TESTS completed in sprint 3) and each REQ's `tested_by` **and** its matrix row are synced (RVW-092 — the sprint-2 reverse-trace lesson; synced at FIX under RVW-108). REQ-102's `tested_by` coverage figure (98.48 %) is carried verbatim and is stale — tracked as TASK-016 / RVW-121 (refresh at the next `/gse:reqs`).

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | ✓ partial | REQ-101, REQ-006 | load/stress conditions N/A for a local rules engine; the bot decision is folded into REQ-101's metric |
| Security          | —        | —            | no auth/data in the rules engine; the LLM key (last sprint) is handled in-browser (OQ-003) |
| Reliability       | —        | —            | no reliability REQ: the engine is deterministic pure functions (asserted indirectly by the REQ-001/002/003/005 tests); no uptime target applies to a client app |
| Usability         | ✓        | REQ-007, REQ-008, REQ-009, REQ-103 | the play page (sprint 3) + the menu and help screen (sprint 4); keyboard + focus required |
| Maintainability   | ✓        | REQ-102, REQ-104 | coverage floor defined; static checks (`typecheck`) gated at DELIVER (REQ-104); docs via REQ-004 |
| Accessibility     | ✓        | REQ-103      | WCAG 2.1 AA (SC 2.4.7 / 1.4.3 / 1.4.11 / 1.4.1) across **all screens**; contrast proved by a declared-hex **and composed** unit test; focus **visibility** is a manual browser check (no axe-core — DEC-018) |
| Compatibility     | ✓        | REQ-101      | target browsers: the course stack (Chromium/Firefox/WebKit); no responsive target yet |

## Open Questions

_Structured entries auto-consumed by the activity-entry scan (spec P6)._

- **OQ-004** — The carried design overview (`docs/sprints/sprint-04/design.md`) still says the app is a "single screen" (Shared State) and describes only `PlayPage` (Architecture Overview / Component Diagram); the menu (REQ-008) and help screen (REQ-009) make that stale. — RVW-137 `[REQ-QUALITY]`.
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "Resolved at DESIGN: the carried overview is reconciled — Architecture Overview, Component Diagram, Interface Contracts, Data Model and Shared State now describe the three views (menu/help overlays + play page) and the static serving layer; DES-010/011/012 record the mechanism; the stale 'single screen' wording is gone. The overlay mechanism is DEC-023."
  - answered_by: user
  - confidence: verified
  - traces: [DEC-023, DES-010, REQ-008, REQ-009]
  - raised_at: INT-001 (RVW-137)

_Resolved: OQ-001 (PLAN); OQ-002 (REQS); OQ-003 (DESIGN — deferred to the TASK-009 sprint)._
