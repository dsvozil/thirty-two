---
id: INT-001
artefact_type: intent
title: "Thirty-Two — Project Intent"
sprint: 0
status: approved
created: "2026-12-10"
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
- **Later sprint:** before each round, each player **predicts how many tricks they will win** (TASK-007).
- **Static React 19 + Vite + TypeScript (strict)** app with Vitest + Testing Library; built into a single nginx-free Node container from the course `webapp-ts` starter; no backend logic needed, no database, no environment variable; no persistence (match state lives in browser memory).

## Users

One person with two spare minutes who wants a card duel against the computer — no account, no install, no second human, no waiting for an opponent. Explicitly **not**: a card-game expert wanting a full ruleset, a group of friends, or a mobile-native player.

## Boundaries (explicit out-of-scope)

- No accounts, persistence, leaderboard, or online play (turns one app into a service; out of the course rules).
- No LLM / "AI" opponent (no API key; a local model fits neither 512 MB nor the 1-second answer) — permanently out.
- No mobile-first layout (a desktop window and a narrow browser window are enough for the demo).
- No **trumps** (a suit that beats every value) — suits only break equal values.
- No tie rule / "war" on ties — every card is unique, so no ties exist.
- No 8-round or 5-round matches (8 rounds needs 72 cards from a 32-card deck; 5 rounds is the deck maximum but lengthens the demo).
- No difficulty levels, animations, or sound (cosmetic; no requirement depends on them).
- Nothing written on the server: no `localStorage`, no `/data`; the starter's SQLite is left unused.

## Open Questions

_Structured ambiguities auto-consumed by the **activity-entry scan** (spec P6). Each entry is scanned at the first step of `/gse:assess`, `/gse:plan`, `/gse:reqs`, or `/gse:design` based on its `resolves_in` tag._

- **OQ-001** — 3 rounds or 5? Three rounds is the safe demo; five is the most a 32-card deck can deal. This changes match length only, not the technology (only the `ROUNDS` constant).
  - resolves_in: PLAN
  - impact: scope-shaping
  - status: pending
  - raised_at: INT-001

- **OQ-002** — Sequential play and fairness. The card originally used a blind, simultaneous reveal so neither player could see the other's card. The revised rules play in turn: the opponent sees the card played and the second player exploits it, so the second player usually wins the trick and the match turns on *who plays second* rather than on skill. The trainer should confirm this is acceptable.
  - resolves_in: REQS
  - impact: behavioral
  - status: pending
  - raised_at: INT-001
