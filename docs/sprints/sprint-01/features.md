# Thirty-Two — Sprint 1 features

> Rules engine only (no UI) · pure functions in `src/game/` · 29 tests green

This page describes the features built in **sprint 1** of *Thirty-Two*, a browser card duel
against a rule-based bot. Sprint 1 delivered the **rules engine only** — a pure, framework-free
TypeScript module in `src/game/` with no UI, no DOM and no network — so every rule below is a
small function covered by an automated test. The player aliases `Player1` / `Player2` are
role-agnostic (they say nothing about human vs bot); a later feature maps chosen display names
onto them.

| Feature | Rule | Requirement | Module |
|---------|------|-------------|--------|
| Deck, shuffle & dealing | R1 | REQ-001 | `src/game/deck.ts` |
| Trick resolution (value, then suit) | R2 | REQ-002 | `src/game/trick.ts` |
| Round & match scoring, with draws | R3 | REQ-003 | `src/game/scoring.ts` |
| Turn order | R5 | REQ-005 | `src/game/match.ts` |

## Deck, shuffle & dealing (R1)

A 32-card deck (four suits × values 1–8) is built once, shuffled once per match with an injected
seedable random source, then round *r* deals *r* cards to each player — no card ever returns.
`createDeck()` returns all 32 distinct cards; `shuffle(deck, rng)` is a bias-free Fisher–Yates
pass (`floor(rng() * (i + 1))`), so the same seed always gives the same order and the shuffle is
testable. `dealRound(deck, r)` gives `r` cards to `Player1`, the next `r` to `Player2` and leaves
the rest in the deck; across a three-round match this deals 12 distinct cards (6 per player) and
an exhausted deck or a round outside 1–3 is rejected with a typed `RuleError`.

![One 32-card deck dealt into round 1 (one card each), round 2 (two each), round 3 (three each), with no repeats](features/img/deck-deal.svg)

*One shuffle, dealt 1 / 2 / 3 — every card distinct.*

## Trick resolution — value first, then suit (R2)

The leader plays a card; the opponent sees it and then plays. `compareCards(a, b)` orders two
cards by **value first**, and between equal values by **suit rank** (♥ < ♦ < ♠ < ♣, i.e.
hearts 1 < diamonds 2 < spades 3 < clubs 4). `resolveTrick(leader, leaderCard, followerCard)`
returns the winner's alias: the leader's card wins when it is stronger, otherwise the follower
takes the trick. Because every card of the deck is unique, a trick is **never a tie** — an
identical pair is a caller error. `removeCard(hand, card)` applies the played card so both hands
shrink by exactly one.

![Five of hearts versus five of clubs: equal value, so the higher suit — clubs — wins](features/img/trick-resolution.svg)

*Equal value, suit breaks it — clubs (4) beat hearts (1).*

## Round & match scoring, with draws (R3)

`scoreRound(tricks)` gives the round to the player with the most tricks; an equal-tricks round is
**drawn** and awards no point. `scoreMatch(rounds)` gives the match to the player with the most
rounds; if the rounds are level it falls back to the most tricks, and if both are level the match
is a **draw** — a legitimate result. Drawn rounds still contribute their tricks to the tally.
The worked example — `Player1` wins round 1, round 2 is drawn 1–1, `Player2` wins round 3 2–1 —
yields rounds 1–1 and tricks 3–3, so the match is a draw.

![Round 1 to Player1, round 2 drawn, round 3 to Player2 gives one round each and equal tricks, so the match is a draw](features/img/scoring.svg)

*Draws fall through rounds → tricks → draw.*

## Turn order (R5)

Turn order decides who plays **second** on a trick, and therefore who sees the leader's card
first. `firstLeader(state, rng)` chooses the leader of the match's first trick at random from the
injected random source (deterministic for a fixed seed). `roundFirstLeader(round, matchFirstLeader)`
then alternates the first leader each round — round 1 is the match leader, round 2 the other
player, round 3 back again. Within a round, `nextLeader(trick)` makes the **winner of a trick lead
the next one**.

![Leaders alternate by round: round 1 random, round 2 the other player, round 3 back](features/img/turn-order.svg)

*Leaders alternate each round.*
