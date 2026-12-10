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
> — `docs/project.md` (project card, day 4)

## Reformulated understanding

- A single-player **card duel against a rule-based bot**, playable in a browser, start-to-finish in a couple of minutes.
- **32-card deck**: four suits (♣ ♦ ♥ ♠) × values 1–8. Suits carry no rank — only the value decides a trick; a hand may hold several cards of the same value (intended — makes ties common).
- A **match is 3 rounds**; round *r* deals *r* cards to each player (1, 2, 3). One shuffle per match; no card returns — each card is played at most once.
- **Blind commit, then reveal**: both players choose one card without seeing the other's; higher value takes the trick; on equal values the **leader** keeps it.
- **Leader** = winner of the previous trick; the human leads the match's first trick; the previous round's winner leads the next round's first trick (human if that round was drawn).
- **Scoring**: round winner = most tricks; an equal-tricks round is **drawn** and awards no point. Match winner = most rounds, then most tricks, then a **draw** (a legitimate result, not an error).
- The **bot is local and rule-based** (no network, no model): it plays the lowest card that beats the average value of the cards it has not seen, else its lowest card; it decides from its own hand only and answers in well under one second.
- **Static React 19 + Vite 7 + TypeScript (strict)** app with Vitest + Testing Library; built into a single nginx container; no backend, no database, no environment variable; no persistence (match state lives in browser memory).

## Users

One person with two spare minutes who wants a card duel against the computer — no account, no install, no second human, no waiting for an opponent. Explicitly **not**: a card-game expert wanting a full ruleset, a group of friends, or a mobile-native player.

## Boundaries (explicit out-of-scope)

- No accounts, persistence, leaderboard, or online play (that turns one app into a service; out of the course rules).
- No LLM / "AI" opponent (no API key; a local model fits neither 512 MB nor the 1-second answer) — permanently out.
- No mobile-first layout (a desktop window and a narrow browser window are enough for the demo).
- No suit ranking / trumps, no "war" on ties.
- No 8-round or 5-round matches (8 rounds needs 72 cards from a 32-card deck; 5 rounds is the deck maximum but lengthens the demo).
- No difficulty levels, animations, or sound (cosmetic; no requirement depends on them).
- Nothing written on the server: no `localStorage`, no `/data`.

## Open Questions

_Structured ambiguities auto-consumed by the **activity-entry scan** (spec P6). Each entry is scanned at the first step of `/gse:assess`, `/gse:plan`, `/gse:reqs`, or `/gse:design` based on its `resolves_in` tag._

- **OQ-001** — 3 rounds or 5? Three rounds is the safe demo; five is the most a 32-card deck can deal. This changes match length only, not the technology (only the `ROUNDS` constant).
  - resolves_in: PLAN
  - impact: scope-shaping
  - status: pending
  - raised_at: INT-001

- **OQ-002** — Is "both choose blind, then reveal" an acceptable reading of the original wording "the player whose turn it is chooses"? It is the only version in which the bot cannot see the human's card, so the only fair one — but it is a deliberate change the trainer should confirm.
  - resolves_in: REQS
  - impact: behavioral
  - status: pending
  - raised_at: INT-001
