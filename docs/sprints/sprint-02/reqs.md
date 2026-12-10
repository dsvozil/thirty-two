---
gse:
  type: requirement
  sprint: 2
  branch: gse/sprint-02/integration
  carried_from: 1
  elicitation_summary: "User wants a browser card duel vs a rule-based bot: 32 cards (values 1-8, suits rank H<D<S<C), 3 rounds dealing 1/2/3 cards, sequential play (leader plays, opponent exploits what it sees), value-then-suit comparison, round/match scoring with draws, and turn order (random first leader, alternating rounds, winner leads next). Sprint 1 = rules engine only (pure functions + tests), no UI. Quality expectations: immediate, offline play (no network round-trip) and automated test coverage of every rule. Plus a recurring per-sprint feature document (Markdown -> HTML, a picture per feature). [Carried from sprint 1 — the elicitation summary describes the overall intent; sprint 2's additions will be captured by /gse:reqs.]"
  traces:
    derives_from: [PLN-001, PLN-002]
    decided_by: []
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 2

> ID convention: REQ-001..REQ-099 functional, REQ-101..REQ-199 non-functional. IDs are project-unique and never reused.
>
> This file holds the complete current state of the project's requirements. `Since` = sprint that created a REQ (never changes); `Changed` = last sprint that modified it.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-01/reqs.md` (`carried_from: 1`). The first activity that edits this file sets `status: draft`._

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
- **Traces:** derives_from (TASK-001, TASK-002, TASK-003) | tested_by (TST-001..018; coverage report — src/game 98.48% lines) | supersedes (—) | superseded_by (—)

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
| REQ-101 | game-rules        | sprint 1 | DES-002 | TST-015, TST-016, TST-018 | approved | — |
| REQ-102 | game-rules        | sprint 1 | DES-001 | TST-018 + coverage report (src/game 98.48% lines) | approved | — |

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | ✓ partial | REQ-101, REQ-006 | load/stress conditions N/A for a local rules engine; the bot decision is folded into REQ-101's metric |
| Security          | —        | —            | no auth/data in the rules engine; the LLM key (last sprint) is handled in-browser (OQ-003) |
| Reliability       | —        | —            | no reliability REQ: the engine is deterministic pure functions (asserted indirectly by the REQ-001/002/003/005 tests); no uptime target applies to a client app |
| Usability         | —        | —            | no UI this sprint either (TASK-005 is now sprint 3 per DEC-012) |
| Maintainability   | ✓        | REQ-102      | coverage floor defined; docs via REQ-004 |
| Accessibility     | —        | —            | deferred to the UI sprint |
| Compatibility     | ✓        | REQ-101      | target browsers: the course stack (Chromium/Firefox/WebKit); no responsive target this sprint |

## Open Questions

_Structured entries auto-consumed by the activity-entry scan (spec P6)._

_None pending. (OQ-001 resolved at PLAN; OQ-002 resolved at REQS; OQ-003 resolved at DESIGN — deferred to the TASK-009 sprint.)_

## Review Findings Applied (Step 7.5)

_The `requirements-analyst` REQ-quality pass on the new REQ-006 returned **10 findings (2 HIGH, 6 MEDIUM, 2 LOW)**; all were resolved inline on 2026-12-10 before persist._

| Finding | Severity | Resolution |
|---------|----------|------------|
| RVW-056 — "the cards it has not seen" undefined | HIGH | REQ-006 now defines the **unseen set** (32 − own hand); the "minus played cards" part is **deferred to a later version** as a bot-difficulty setting (TASK-015) |
| RVW-057 — "beats the average" undefined | HIGH | REQ-006 defines it as `card.value > mean(unseen values)`, strict; equal does not beat |
| RVW-058 — "lowest card" undefined | MEDIUM | REQ-006 binds "lowest" to the engine's `compareCards` order |
| RVW-059 — timing has no method/environment | MEDIUM | AC6: reference environment + 10 000 decisions < 1 s (asserted over a loop) |
| RVW-060 — no-network not asserted | MEDIUM | AC4 added (static scan, in the style of TST-018) |
| RVW-061 — no design/test trace link | MEDIUM | DESIGN adds the bot DES- + `implements:`; TESTS adds the TSTs |
| RVW-062 — conflicts with REQ-101's 100 ms | MEDIUM | AC6 defers per-operation latency to REQ-101; the bot's ceiling is the loop total |
| RVW-063 — REQ-102 not extended to the bot | MEDIUM | REQ-102 Target now includes REQ-006 |
| RVW-064 — boundary conditions | LOW | AC5: empty hand → `RuleError`; unseen set non-empty when leading |
| RVW-065 — design diagram says Bot = sprint 3 | LOW | DESIGN corrects the diagram labels per DEC-012 |

_Two findings (RVW-061, RVW-065) are DESIGN-time actions, carried forward._
