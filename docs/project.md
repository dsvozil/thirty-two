# Thirty-Two — project card

Two-player card duel: you against a rule-based bot, three rising rounds, the stronger card takes the trick.

**Status:** draft — awaiting the trainer's verdict (green / reduce)
**Budget:** one and a half days, short sprints of about 3 complexity points
**Last updated:** 2026-12-10

## User

**One user:** a person with two spare minutes who wants a card duel against the computer — no account, no install, no second human, no waiting for an opponent.

Explicitly **not** the user: a card-game expert looking for a full ruleset, a group of friends, a mobile-native player.

## Problem

There is no opponent available when you have two minutes to spare. Card games on the web are either
multiplayer — you must wait for someone — or so rule-heavy that the first move takes ten minutes to learn.
The user needs a duel that can be started, played and finished inside a coffee break, against an opponent
that answers immediately and does not cheat.

## How the game works

The rules are pinned here because every rule is a test.

**Deck.** 32 cards: four suits (♣ ♦ ♥ ♠) × values **1 to 8**. Suits carry a rank — **♦ (1) < ♥ (2) < ♠ (3) < ♣ (4)**.
A card is compared by its value first and its suit second: a higher value always wins, and between equal
values the higher suit wins. Every card is unique, so **no two cards are ever equal — there is no tie rule**.

**Match.** A match is **3 rounds**. Round *r* deals **r cards** to each player (round 1 → 1 card, round 2 → 2,
round 3 → 3). The 32-card deck is shuffled once per match and each round is dealt from what remains: no card
returns to the deck, no draw pile, each card is played at most once.

**Trick.** Players play **in turn**. The **leader** plays one card from their hand; the **opponent sees that
card and then plays** one of theirs. The cards are compared by value first, then by suit rank — **the stronger
card takes the trick** (one stack). The leader is the player who won the previous trick; the **first leader of
the match is chosen at random**, and the first leader of each later round alternates (round 2 the other player,
round 3 back, and so on).

**Scoring.** The round winner is the player with the most tricks in that round. A round with an equal number
of tricks is **drawn** and awards no round point (round 2 is the only round where this can happen, 1–1).
The match winner is the player who won the most rounds; if rounds are equal, the most tricks wins; if both are
equal, the match is a **draw**, which is a legitimate result and not an error.

**The bot.** Rule-based, local, no network, no model. **When it plays second**, it plays the lowest card that
beats the card just played; if it cannot beat it, it plays its lowest card. **When it leads**, it has no card to
react to and plays the lowest card that beats the average value of the cards it has not seen; if none beats
that average, its lowest card. It answers well under one second.

## Requirements

**R1 — Deal and round structure.** A new match deals round 1 with 1 card per player, round 2 with 2, round 3
with 3; no card appears twice in a match; hands never exceed the 32-card deck.
*Example:* round 2 → human holds `[7♣, 3♥]`, bot holds `[5♦, 5♠]`; over the match each player plays exactly
6 distinct cards, 12 in total out of 32, and no card ID repeats.
*Check:* deal 1 000 matches, assert hand sizes (r, r) and zero duplicate card IDs.

**R2 — Trick resolution (value, then suit).** The leader plays a card; the opponent sees it and then plays.
The higher value takes the trick; between equal values the higher suit wins (♣ > ♠ > ♥ > ♦); both hands shrink
by one. Every card is unique, so there is no tie.
*Example:* `7♥` against `4♣` → the 7 takes it (value first); `5♥` against `5♣` → the `5♣` takes it (equal value,
higher suit); `2♣` against `8♥` → the 8 takes it.
*Check:* table-driven test over those cases, covering value-beats-suit and suit-breaks-equal-value.

**R3 — Round and match result.** When a match ends, the result states rounds won, tricks won and the winner
(or "draw") following the scoring rules, including the drawn-round and drawn-match cases.
*Example:* human wins round 1, round 2 is drawn 1–1, human loses round 3 1–2 → rounds 1–1, tricks 3–3 → **draw**.
*Check:* feed recorded trick sequences, assert the per-round points and the result text.

**R4 — Bot legality, roles and answer time.** The bot returns a card it actually holds, in under one second:
playing second, the lowest card that beats the card just played (else its lowest); leading, the lowest card
that beats the average value of the cards it has not seen (else its lowest).
*Example:* leading with hand `[8♠, 2♦, 6♥]`, average of unseen values 4.5 → the bot plays `6♥`; playing second
with the same hand against a played `5♥` → it plays `6♥`; the decision takes under 1 ms.
*Check:* random hands, assert membership in the hand, assert the second-player choice is the lowest card that
beats the played card when one exists (else the lowest), and measure elapsed time.

## Out of scope

| Cut | Why | Where it goes |
|---|---|---|
| **8 rounds** as first described | Needs 2 × (1+…+8) = **72 cards** from a 32-card deck; 36 tricks is several times the demo | backlog, with the arithmetic |
| **A configurable round count** (e.g. 5, the deck's maximum: 2 × 15 = 30 cards) | 15 tricks and a longer match than a 6-minute demo needs; only the `ROUNDS` constant changes | backlog — planned for a later sprint (TASK-008) |
| **Trumps** (a suit that beats every value) | Suits only break equal values; a trump rank would add a rule for little gain | backlog |
| **Tie rule / "war" on ties** | Not applicable — every card is unique (value, then suit), so there are no ties | removed |
| **LLM / "AI" opponent** in this version | The server passes no API key; the rule-based bot keeps the demo under 512 MB and one second | **planned for the last sprint** — reached with a key the player types in (mechanism to settle; TASK-009) |
| Difficulty levels, animations, sound | Cosmetic; no requirement depends on them | backlog |
| Accounts, persistence, leaderboard, online play | Turns one app into a service | backlog, out of the course rules |
| Mobile-first layout | A desktop window and a narrow browser window are enough for the demo | backlog |

## Open questions

1. **Rounds** — *resolved:* implement the 3-round match now; a configurable round count (and other
   round-related features) is planned for a later sprint.
2. **Sequential play and fairness.** The card originally used a blind, simultaneous reveal so that neither
   player could see the other's card. The revised rules play in turn: the opponent sees the card played, and
   the second player exploits it. The consequence — the second player usually wins the trick, so the match
   turns on *who plays second* rather than on skill — should be confirmed by the trainer.
3. **LLM opponent.** Planned for the last sprint: a smarter opponent reached with a key the player types in
   (e.g. a text box). How it reaches the model, which model, and how the 1-second budget and 512 MB hold are
   still to be settled.

## Technology

**React 19 + Vite + TypeScript (strict), with Vitest and Testing Library** — the course `webapp-ts` starter.
**Zero new technology**, which is the point: the day and a half buys product, not bootstrapping.

A single container built from the course `webapp-ts` starter's `Dockerfile`: Vite builds the React client and
a small Node (Express) server serves it; the tests run during the build. The starter also ships SQLite
(`node:sqlite`), but the game leaves it **unused** — there is no persistent state, so nothing is written on
the server.

| Course server rule (`syllabus/deploy-target.md`) | This project |
|---|---|
| One container from a root `Dockerfile` | ✔ single image from the course `webapp-ts` Dockerfile; a Node server serves the built client |
| ARM64 (`linux/arm64`) | ✔ `node:22-alpine` is multi-arch |
| One HTTP port, listening on `0.0.0.0` | ✔ port 3000 |
| `/` answers HTTP 200 within 2 min | ✔ the server answers `/` |
| 512 MB and half a processor | ✔ one small Node process, no compute at runtime |
| No secret in the app's settings | ✔ no server secret — the bot is rule-based; the planned LLM opponent (last sprint) would use a key the player types in, never stored on the server |
| Public GitHub repository | ✔ [`github.com/dsvozil/thirty-two`](https://github.com/dsvozil/thirty-two) — created and pushed on day 5 |

Nothing is written on the server: match state lives in browser memory, no `localStorage`; the starter's SQLite database is left unused and no `/data` is written.

## Demo

| Time | What is shown | What it proves |
|---|---|---|
| 0:00–0:45 | The user and the problem, in two sentences | one user, one problem |
| 0:45–1:30 | The card: 3 rounds, the value-then-suit rule, the bot that exploits when second; one Gate decision and why it was taken | the method shaped the product |
| 1:30–4:30 | Live match, all three rounds: a lost trick, a trick decided by suit rank, the final scoreboard | the four requirements, visible |
| 4:30–5:30 | The deployed URL, one reload, one test run shown green | it runs on the course server; the tests are real |
| 5:30–6:00 | One lesson: the 72-card arithmetic that cut the scope | honest engineering judgement |

## Sprint slicing

| Sprint | Delivers | Points |
|---|---|---|
| 1 | Rules engine only — deck, deal, trick, round, result, pure functions with tests. No UI. | 3 |
| 2 | Playable page: hand, bot hand, turn play, reveal, scoreboard. | 3 |
| 3 | Bot heuristic, drawn-round and drawn-match handling, deploy, demo rehearsal. | 3 |
| Later | A configurable round count and other round-related features (TASK-008). | backlog |
| Later | Round prediction: before each round, each player predicts how many tricks they will win (TASK-007). | backlog |
| Last | An LLM opponent, reached with a key the player types in (TASK-009). | backlog |

If sprint 3 runs short, the bot keeps the trivial heuristic and the polish moves to the backlog; the match
stays playable and deployable.

## Decisions taken while framing

1. **Blind reveal → sequential turns.** The rules now play in turn: the leader plays, the opponent sees the
   card and answers, and the second player exploits it. The earlier "both choose blind" idea — which protected
   the bot from seeing your card — was dropped; its fairness cost is recorded as an open question for the
   trainer.
2. **Card order:** ranks ascend 7 < 8 < 9 < J < Q < K < 10 < A; equal ranks use suits D < H < S < C
   (♦ < ♥ < ♠ < ♣). The higher card value wins; every card is unique, so the tie rule ("the leader
   keeps the stack") is gone.
3. **A drawn round was undefined** → no round point; the match falls back to tricks, then to a draw.
4. **Why 32 cards when a 3-round match uses 12?** → the deck is the game's identity, and `ROUNDS` should be
   able to grow (a configurable count is planned) without touching the deal. The deck costs nothing; it is data.
5. **Why a bot and not a second human?** → the problem is "no opponent available now". Hot-seat would solve a
   different, cheaper problem — but not this one.
6. **Why no model in this version?** → no API key and 512 MB on the target. An LLM opponent is planned for the
   last sprint, reached with a key the player types in.
7. **The name "Thirty-Two" is provisional** — it comes from the deck, not from you; change it freely.

## Change log

| Date | Change |
|---|---|
| 2026-12-10 | Card created. 8 rounds reduced to 3 after the 72-card arithmetic; blind-commit reveal replaces sequential turns; tie and drawn-round rules pinned; headings aligned with the trainer's check list. |
| 2026-12-10 | Technology reconciled with the course `webapp-ts` starter: one container where a Node (Express) server serves the built React client; the starter's SQLite is left unused (no persistence). |
| 2026-12-10 | Rules revised during Intent Capture: suits now rank (♥ < ♦ < ♠ < ♣; value first, then suit) so ties no longer exist; play is sequential and the second player exploits what it sees; round leaders alternate (first leader random); the bot gains a two-role rule; the tie rule is removed; round prediction added for a later sprint. The earlier blind-reveal decision is reversed, with the fairness cost recorded as an open question. |
| 2026-12-13 | Card strength order updated: 7 < 8 < 9 < J < Q < K < 10 < A, then ♦ < ♥ < ♣ < ♠ for equal ranks. |
| 2026-12-13 | Equal-rank suit strength updated to ♦ < ♥ < ♠ < ♣. |
| 2026-12-10 | Scope update: rounds confirmed at 3 (a configurable count and round-related features planned for a later sprint); an LLM opponent added for the last sprint, reached with a player-entered API key (mechanism to settle). |
