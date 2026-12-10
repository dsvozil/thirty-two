# Thirty-Two — Sprint 2 features

> One new feature: the rule-based bot opponent · a pure function in `src/game/` · 59 tests green

This page describes the feature added in **sprint 2** of *Thirty-Two*, a browser card duel against a
rule-based bot. Sprint 2 puts the **opponent** on top of the sprint-1 rules engine — still pure,
framework-free TypeScript in `src/game/`, with no UI, no DOM and no network — so the bot is a small
function covered by an automated test. The play page that shows the duel arrives in sprint 3.

| Feature | Rule | Requirement | Module |
|---------|------|-------------|--------|
| The bot opponent | R4 | REQ-006 | `src/game/bot.ts` |

## The bot opponent (R4)

`decideCard({ hand, unseen, playedCard? })` is the bot — a **single pure function**: no state, no
randomness, no network and no model, so it answers in-process and always returns a card from its own
hand. Its role is decided by `playedCard`. When it is **present** the bot **plays second** and
returns the **lowest card that beats the card just played** (by `compareCards` — value first, then
suit). When it is **absent** the bot **leads** and returns the **lowest card whose value strictly
beats the average value of the unseen set** (`meanValue`). In practice that average always sits
between about 4.1 and 4.9 — the whole deck averages 4.5 — so the leading rule collapses to *lead a
5 or higher if you hold one, otherwise your lowest card*, and round 1 holds a single card where the
rule has no effect at all (it only bites from round 2 on). If nothing clears the bar in either role
it falls back to its **lowest card** — a cheap discard. The `unseen` set is the 32 cards minus the
bot's own hand, the *public* set; the bot is never handed the opponent's hand, so it decides from
public information only — exactly what a human sees at the table. An empty hand has no legal move and
raises the engine's `RuleError`. Legality and speed are the point: the returned card is always in the
bot's hand, and 10 000 decisions run in well under a second.

![The bot's two roles: playing second it returns the lowest card that beats the card just played; leading it returns the lowest card whose value beats the average of the unseen set](features/img/bot-opponent.svg)

*Two roles, one rule — beat what you can see, else play lowest.*
