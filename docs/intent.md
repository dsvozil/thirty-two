---
id: INT-001
artefact_type: intent
title: "Thirty-Two — Project Intent"
sprint: 0
status: approved
created: "2026-12-10"
updated: "2026-12-10"
author: pair
traces:
  derives_from: []
---

# Thirty-Two — Project Intent

## Description (verbatim user statement)

> "Two-player card duel: you against a rule-based bot, three rising rounds, highest card takes the trick."
>
> "There is no opponent available when you have two minutes to spare. Card games on the web are either multiplayer — you must wait for someone — or so rule-heavy that the first move takes ten minutes to learn. The user needs a duel that can be started, played and finished inside a coffee break, against an opponent that answers immediately and does not cheat."
>
> — `docs/project.md` (project card, day 4). Rules revised with the user during this Intent Capture (see Reformulated understanding).

## Reformulated understanding

- A single-player **card duel against a rule-based bot**, playable in a browser, start-to-finish in a couple of minutes.
- **32-card deck**: four suits (♣ ♦ ♥ ♠) × values 1–8. **Suits carry a rank — ♥ (1) < ♦ (2) < ♠ (3) < ♣ (4).** A card is compared by **value first, then suit**; every card is unique, so there are **no ties**.
- A **match is 3 rounds**; round *r* deals *r* cards to each player (1, 2, 3). One shuffle per match; no card returns — each card is played at most once.
- **Play is sequential (not blind):** the **leader plays a card**, then the **opponent sees it and plays**; the **stronger card** (value, then suit) takes the trick.
- **Turn order:** the first leader of the match is **random**; the first leader of each later round **alternates** (round 2 the other player, round 3 back, …); within a round, the **previous trick's winner** leads the next.
- **Scoring:** round winner = most tricks; an equal-tricks round is **drawn** and awards no point (only round 2 can draw, 1–1). Match winner = most rounds, then most tricks, then a **draw** (a legitimate result).
- The **bot is local and rule-based** (no network, no model), under one second: **playing second**, the lowest card that beats the played card (else its lowest); **leading**, the lowest card that beats the average value of the unseen cards (else its lowest).
- **Later sprints (scope, not this version):** a **configurable round count** and other round-related features; **round prediction** before each round (TASK-007); an **LLM opponent** in the last sprint, reached with an **API key the player types in** (mechanism to settle).
- **Static React 19 + Vite + TypeScript (strict)** app with Vitest + Testing Library; built into a single Node container from the course `webapp-ts` starter; no backend game logic, no database, no environment variable; no persistence (match state lives in browser memory).

## Users

One person with two spare minutes who wants a card duel against the computer — no account, no install, no second human, no waiting for an opponent. Explicitly **not**: a card-game expert wanting a full ruleset, a group of friends, or a mobile-native player.

## Boundaries (explicit out-of-scope)

- No accounts, persistence, leaderboard, or online play (turns one app into a service; out of the course rules).
- No **trumps** (a suit that beats every value) — suits only break equal values.
- No tie rule / "war" on ties — every card is unique, so no ties exist.
- No 8-round matches (8 rounds needs 72 cards from a 32-card deck); the round count stays at **3** in this version (a configurable count is planned for a later sprint).
- No difficulty levels, animations, or sound (cosmetic; no requirement depends on them).
- No mobile-first layout (a desktop window and a narrow browser window are enough for the demo).
- **No LLM opponent in this version** — the rule-based bot keeps the demo under 512 MB and one second. An LLM opponent is planned for the **last sprint**, reached with a **player-entered API key**.
- Nothing written on the server: no `localStorage`, no `/data`; the starter's SQLite is left unused.

## Open Questions

_Structured ambiguities auto-consumed by the **activity-entry scan** (spec P6). Each entry is scanned at the first step of `/gse:assess`, `/gse:plan`, `/gse:reqs`, or `/gse:design` based on its `resolves_in` tag._

- **OQ-001** — How many rounds? Three rounds is the safe demo; five is the most a 32-card deck can deal.
  - resolves_in: PLAN
  - impact: scope-shaping
  - status: resolved
  - resolved_at: "2026-12-10"
  - resolved_in: PLAN
  - answer: "Implement the 3-round version now; a configurable round count and other round-related features come in a later sprint."
  - answered_by: user
  - confidence: verified
  - traces: [TASK-008]
  - raised_at: INT-001

- **OQ-002** — Sequential play and fairness. The card originally used a blind, simultaneous reveal so neither player could see the other's card. The revised rules play in turn: the opponent sees the card played and the second player exploits it, so the second player usually wins the trick and the match turns on *who plays second* rather than on skill. The trainer should confirm this is acceptable.
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "Accept as intended — sequential play with the second player exploiting is the intended design; no rule change. Mitigation available later via round prediction (TASK-007)."
  - answered_by: user
  - confidence: verified
  - traces: [REQ-002]
  - raised_at: INT-001

- **OQ-003** — LLM opponent (last sprint). How does it reach a model? A player-entered API key (e.g. typed into a text box) is the current idea; open are the provider/model choice, where the key is kept, whether the <1-second budget and the 512 MB / no-secret server rule still hold, and whether it is an alternative to or a replacement of the rule-based bot.
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Deferred by the user to the sprint that implements TASK-009 (LLM opponent) — no architectural commitment now. That sprint must run a dedicated key-handling security review (see design.md Security Notes)."
  - answered_by: user
  - confidence: verified
  - traces: [TASK-009]
  - raised_at: INT-001
