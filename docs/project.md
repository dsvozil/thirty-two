# Thirty-Two — project card

Two-player card duel: you against a rule-based bot, three rising rounds, highest card takes the trick.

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

**Deck.** 32 cards: four suits (♣ ♦ ♥ ♠) × values **1 to 8**. Suits carry no rank — only the value decides a
trick, the suit is decoration. Because of that, one hand may hold several cards of the same value; this is
intended, it makes ties common, which is why the tie rule exists.

**Match.** A match is **3 rounds**. Round *r* deals **r cards** to each player (round 1 → 1 card, round 2 → 2,
round 3 → 3). The 32-card deck is shuffled once per match and each round is dealt from what remains: no card
returns to the deck, no draw pile, each card is played at most once.

**Trick.** Both players choose one card from their hand **without seeing the other's choice**. The cards are
revealed **simultaneously** and compared by value. **The higher value takes the trick** (one stack).
**On equal values the leader keeps the stack.** The leader is the player who won the previous trick; the
human leads the first trick of the match, and the winner of the previous round leads the first trick of a new
round (the human leads if that round was drawn).

**Scoring.** The round winner is the player with the most tricks in that round. A round with an equal number
of tricks is **drawn** and awards no round point (round 2 is the only round where this can happen, 1–1).
The match winner is the player who won the most rounds; if rounds are equal, the most tricks wins; if both are
equal, the match is a **draw**, which is a legitimate result and not an error.

**The bot.** Rule-based, local, no network, no model. It plays the lowest card that beats the average value of
the cards it has not seen; if no card beats that average, it plays its lowest card. It decides from its own
hand only — it never reads the human's choice — and answers well under one second.

## Requirements

**R1 — Deal and round structure.** A new match deals round 1 with 1 card per player, round 2 with 2, round 3
with 3; no card appears twice in a match; hands never exceed the 32-card deck.
*Example:* round 2 → human holds `[7♣, 3♥]`, bot holds `[5♦, 5♠]`; over the match each player plays exactly
6 distinct cards, 12 in total out of 32, and no card ID repeats.
*Check:* deal 1 000 matches, assert hand sizes (r, r) and zero duplicate card IDs.

**R2 — Trick resolution and the tie rule.** Both cards are revealed together; the higher value takes the trick;
on equal values the leader takes it; both hands shrink by one.
*Example:* `7` against `4` → the 7 takes the trick; `5` against `5` with the human leading → the human takes it;
`5` against `5` with the bot leading → the bot takes it.
*Check:* table-driven test over those four cases.

**R3 — Round and match result.** When a match ends, the result states rounds won, tricks won and the winner
(or "draw") following the scoring rules, including the drawn-round and drawn-match cases.
*Example:* human wins round 1, round 2 is drawn 1–1, human loses round 3 1–2 → rounds 1–1, tricks 3–3 → **draw**.
*Check:* feed recorded trick sequences, assert the per-round points and the result text.

**R4 — Bot legality and answer time.** The bot returns a card it actually holds, chosen without observing the
human's card, in under one second.
*Example:* bot hand `[8♠, 2♦, 6♥]`, average of unseen values 4.5 → the bot plays `6♥`; the decision takes
under 1 ms.
*Check:* random hands, assert membership in the hand, measure elapsed time, assert the resolver receives the
human card only after the bot has chosen.

## Out of scope

| Cut | Why | Where it goes |
|---|---|---|
| **8 rounds** as first described | Needs 2 × (1+…+8) = **72 cards** from a 32-card deck; 36 tricks is several times the demo | backlog, with the arithmetic |
| **5 rounds** (the deck's maximum: 2 × 15 = 30 cards) | 15 tricks and a longer match than a 6-minute demo needs; only the `ROUNDS` constant changes | backlog — first candidate if time remains |
| **Suit ranking / trumps** | One more rule to explain and test; value-only comparison already makes a duel | backlog |
| **"War" on ties** (stack carries over) | Extra state, plus an edge case on the last trick | backlog |
| **LLM / "AI" opponent** | The server passes no API key; a local model fits neither 512 MB nor the 1-second answer | backlog, permanently |
| Difficulty levels, animations, sound | Cosmetic; no requirement depends on them | backlog |
| Accounts, persistence, leaderboard, online play | Turns one app into a service | backlog, out of the course rules |
| Mobile-first layout | A desktop window and a narrow browser window are enough for the demo | backlog |

## Open questions

1. **3 rounds or 5?** Three rounds is the safe demo; five is the most a 32-card deck can deal. This changes
   match length only, not the technology.
2. **Is "both choose blind, then reveal" an acceptable reading of "the player whose turn it is chooses"?**
   It is the only version in which the bot cannot see the human's card, so it is the only fair one — but it
   is a deliberate change to the original wording and the trainer should confirm it.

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
| No secret in the app's settings | ✔ no API key — this is why the bot is rule-based, not an LLM |
| Public GitHub repository | ✔ [`github.com/dsvozil/thirty-two`](https://github.com/dsvozil/thirty-two) — created and pushed on day 5 |

Nothing is written on the server: match state lives in browser memory, no `localStorage`; the starter's SQLite database is left unused and no `/data` is written.

## Demo

| Time | What is shown | What it proves |
|---|---|---|
| 0:00–0:45 | The user and the problem, in two sentences | one user, one problem |
| 0:45–1:30 | The card: 3 rounds, the tie rule, the blind bot; one Gate decision and why it was taken | the method shaped the product |
| 1:30–4:30 | Live match, all three rounds: a lost trick, a tie won by the leader, the final scoreboard | the four requirements, visible |
| 4:30–5:30 | The deployed URL, one reload, one test run shown green | it runs on the course server; the tests are real |
| 5:30–6:00 | One lesson: the 72-card arithmetic that cut the scope | honest engineering judgement |

## Sprint slicing

| Sprint | Delivers | Points |
|---|---|---|
| 1 | Rules engine only — deck, deal, trick, round, result, pure functions with tests. No UI. | 3 |
| 2 | Playable page: hand, bot hand, blind commit, reveal, scoreboard. | 3 |
| 3 | Bot heuristic, drawn-round and drawn-match handling, deploy, demo rehearsal. | 3 |

If sprint 3 runs short, the bot keeps the trivial heuristic and the polish moves to the backlog; the match
stays playable and deployable.

## Decisions taken while framing

1. **"Whose turn it is chooses, then the other"** → changed to **both choose blind, then reveal**. With
   sequential choice the bot sees your card and can never lose, and the "1 second" rule would leak the outcome.
2. **Equal values were undefined** → the leader keeps the stack.
3. **A drawn round was undefined** → no round point; the match falls back to tricks, then to a draw.
4. **Why 32 cards when a 3-round match uses 12?** → the deck is the game's identity, and `ROUNDS` should be
   able to grow to 5 without touching the deal. The deck costs nothing; it is data.
5. **Why a bot and not a second human?** → the problem is "no opponent available now". Hot-seat would solve a
   different, cheaper problem — but not this one.
6. **Why no model, given the interest in AI?** → no API key and 512 MB on the target. The interesting
   engineering is the blind-commit protocol, not the opponent's intelligence.
7. **The name "Thirty-Two" is provisional** — it comes from the deck, not from you; change it freely.

## Change log

| Date | Change |
|---|---|
| 2026-12-10 | Card created. 8 rounds reduced to 3 after the 72-card arithmetic; blind-commit reveal replaces sequential turns; tie and drawn-round rules pinned; headings aligned with the trainer's check list. |
| 2026-12-10 | Technology reconciled with the course `webapp-ts` starter: one container where a Node (Express) server serves the built React client; the starter's SQLite is left unused (no persistence). |
