---
gse:
  type: preview
  sprint: 2
  branch: gse/sprint-02/integration
  preview_variant: static
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-004]
    implements: []
    tested_by: []
    decided_by: [DEC-013]
---

# Preview — Sprint 2

> **Not preview-ahead.** Sprint 2 delivers the **bot opponent** (`src/game/bot.ts`, TASK-004) — engine code with
> no UI, so this is a **feature walkthrough** of the bot's behaviour (a *feature preview*, not a UI mockup),
> rather than a page mockup. The play page is sprint 3 (DEC-012).

## Scope

| Target | Type | Method |
|--------|------|--------|
| TASK-004 — Bot heuristic | Feature preview | Static walkthrough of its two roles |

## Preview: TASK-004 — the bot's behaviour

**One pure function** `decideCard({ hand, unseen, playedCard? }) → Card` (DEC-013/DES-004). Its role is decided by
`playedCard`: **present ⇒ it plays second** (react to the card just played); **absent ⇒ it leads**.

### Role A — the bot plays second

> Rule (REQ-006 AC1): play the **lowest card that beats the card just played**; if none beats it, play the lowest card.

```
You play        →  5♥
Bot hand        →  [8♠, 6♥, 2♦]
Beats 5♥?       →  6♥ (value 6 > 5) · 8♠ (value 8 > 5) · 2♦ does NOT beat it (value 2)
Bot plays       →  6♥          ← the LOWEST card that beats you, conserving the 8♠
```

A second sample, where the bot cannot win the trick:

```
You play        →  8♣
Bot hand        →  [7♠, 4♦, 1♥]     nothing beats an 8 (♣ is the top suit)
Bot plays       →  1♥               ← its lowest card (discards cheaply)
```

### Role B — the bot leads

> Rule (REQ-006 AC2/Definitions): play the **lowest card whose value strictly beats the average value of the unseen set**;
> if none beats it, play the lowest card. *Unseen = the 32 cards minus the bot's own hand* (the difficulty refinement —
> also removing played cards — is deferred, TASK-015).

```
Bot hand        →  [8♠, 2♦, 6♥]
Unseen set      →  the other 29 cards (public set — the bot does NOT see your hand)
Unseen mean     →  ≈ 4.4     (values 1–8 × their remaining copies, ÷ 29)
Beats 4.4?      →  6♥ (6) · 8♠ (8)     2♦ does not
Bot leads       →  6♥          ← the lowest card above the average
```

### What the bot never sees

It is handed the **unseen set**, never your hand array (REQ-006 AC3). It cannot tell which of the unseen cards you
hold versus which are still in the deck — the design passes the *union*, not the private hand (least-information,
security note RVW-066).

### Why this is a *duel* and not a sink

Because play is **sequential** (REQ-002/REQ-005): whoever plays second sees the first card and can beat it cheaply,
so the outcome leans on turn order — the fairness cost recorded as an open question in sprint 1 and accepted. The bot
uses exactly the same information a human would when playing second.

### Interaction sketch (what a player would observe, sprint 3)

```
Round 1 · you lead
  Your hand:  [7♥] [5♣] [3♦]
  You play 7♥  →  the bot pauses (< 1 s)  →  it answers 8♠  (lowest card beating your 7)
  Result: bot takes the trick.
```

## UX Notes

_UX heuristic pass skipped (Step 2.5) — no UI surface in this sprint's preview (a feature walkthrough, not a mockup)._

## Inform-tier Decisions

Decisions made autonomously during this preview (P7, low-stakes), accepted as-is at closure (Step 4):

- Used the **feature-walkthrough** form (not a UI mockup) — sprint 2 has no UI (DEC-012).
- Reused the card's example hand `[8♠, 6♥, 2♦]`.
- Computed the unseen mean (≈ 4.4) from the real deck composition rather than asserting a number.
- Added a player-facing interaction sketch marked as sprint-3.
