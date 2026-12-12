---
gse:
  type: preview
  sprint: 5
  branch: gse/sprint-05/integration
  preview_variant: static
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027]
    implements: [REQ-008, REQ-009, REQ-010, REQ-012, REQ-013, REQ-014, REQ-015]
    tested_by: []
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
---

# Preview — Sprint 5

> **Variant: static wireframes** (the app already exists — the PRODUCE base is the repo; a scaffold would duplicate it). Disposable; validates direction before PRODUCE. All previews are ASCII descriptions of the **changes** to the existing screens.
>
> **Revised after the Step 2.5 UX pass** (RVW-400..409): the bidding rule is made discoverable, the hand stays visible while bidding, the points panel is made legible, the disclosure is labelled, the menu default/labels are corrected, and a **help screen refresh** is added to scope (REQ-009 changed this sprint — RVW-400).

## UI Preview — TASK-020 · the menu gains two selectors (REQ-008, REQ-015)

```
┌───────────────────────────────────────────────┐
│                 Thirty-Two                      │
│                                                 │
│   Players                                       │
│     (•) 2   ( ) 3   ( ) 4   ( ) 5     ← default 2
│     (more players = a bigger table)             │
│                                                 │
│   Bidding difficulty                            │
│     (•) Expected — the bot bids to its tricks   │
│     ( ) Simple — the bot bids a fixed amount    │
│                                                 │
│              [  Start match  ]                  │
│              [  How to play  ]                  │
└───────────────────────────────────────────────┘
```

Interactions (RVW-404):
- **Players** defaults to **2** (REQ-008 AC1); radios 2–5, each group a `<fieldset>` with a `<legend>`.
- **Bidding difficulty** (not "Bot bidding"), options carry a **consequence hint** ("Expected — the bot bids to its tricks" vs "Simple — a fixed bid"); default **Expected**.
- The consequential selector (players) is grouped under its own legend, not visually merged with the cosmetic one.
- Both are real keyboard-operable radio groups (REQ-103).

## UI Preview — TASK-007 · the bidding step (REQ-010, REQ-011, REQ-015) — RVW-400/401/406

Shown as a **step in the play area** (not a modal over a dimmed board — see RVW-401), so the hand stays visible at full contrast:

```
┌───────────────────────────────────────────────────────────────┐
│  Round 2 of 3 · 2 cards each · 3 players          [ Menu ]      │
├───────────────────────────────────────────────────────────────┤
│  Bid how many tricks you will take this round.                  │
│                                                                 │
│  Your hand:  [A♥] [J♠]        ← visible & readable (RVW-401)    │
│                                                                 │
│  Your bid:   [ 0 ]   [ 1 ]   [ 2 ]     ← legal values only      │
│              (You bid last: the value that would make the bids  │
│               total 2 is not allowed.)        ← RVW-400         │
│                                                                 │
│  Bids:   You —   ·   Player2 bids 1   ·   Player3 —            │
│  status: "Waiting for Player2 …"  (aria-live, latest only)      │
└───────────────────────────────────────────────────────────────┘
```

Interactions:
- The human's bid buttons show only the **legal** values; when they bid last, a **context line names why** the equalising value is absent (RVW-400) — never a silently-missing button.
- Bots bid one at a time; each bid appears in the list (public, REQ-010 AC1).
- Turn order: from the leader's left to the leader last (REQ-010 AC2).
- **Accessibility (RVW-406):** the step is named by purpose ("Bidding") via `aria-labelledby`; focus lands on the bid group/heading; `Esc` is a **no-op** (bidding is required — no wrong exit); the `role="status"` announces only the latest bid (coalesced).
- **Your hand stays visible** at ≥4.5:1 contrast (the board is not dimmed during bidding) — REQ-010 AC1 (RVW-401).

## UI Preview — TASK-025 · the N-player table (REQ-012) — RVW-405

```
2 players                          5 players (wraps on narrow widths)
┌───────────────┐          ┌───────────────────────────────┐
│  Table        │          │  Table  (wraps / stacks)       │
│   You ▸ 8♥     │          │   You▸8♥  P2▸J♣  P3▸K♦         │
├───────────────┤          │   P4▸7♦  P5▸9♠                 │
│  You  [A♥ J♠]  │          ├───────────────────────────────┤
│  P2   [⬛ ⬛]    │          │  You [A♥ J♠]                   │
└───────────────┘          │  P2[⬛⬛] P3[⬛⬛] P4[⬛⬛] P5[⬛⬛]   │
                           └───────────────────────────────┘
```

Interactions: one hand row per seat; bot hands are **count-only** face-down (REQ-007 AC7); played cards and hand rows **wrap/stack** at small widths rather than overflow (RVW-405 — WCAG 1.4.10 Reflow is not in REQ-103's declared SCs; recorded as an explicit non-goal rather than a silent gap).

## UI Preview — TASK-026 / TASK-027 · cleared table, history + points panel (REQ-013, REQ-014) — RVW-402/403/407/408

```
┌───────────────────────────────────────────────────────────────┐
│  Round 2 of 3 · 2 cards each · 3 players          [ Menu ]      │
├───────────────────────────────────────────────────────────────┤
│  Table:  You ▸ K♦      (only this trick's cards; clears next)   │
├───────────────────────────────────────────────────────────────┤
│  Your hand:  [7♠] [Q♦]        (playable — your turn)            │
│  P2 [⬛][⬛]   P3 [⬛][⬛]                                       │
├───────────────────────────────────────────────────────────────┤
│  Player    Points   Bid   Result      Tricks                    │
│  ───────────────────────────────────────────   [ Tricks ▾ ]    │
│  You         11      1     ✓ hit                 1             │
│  Player2      1      0     miss                  1             │
│  Player3      1      1     ✓ hit                 1             │
├───────────────────────────────────────────────────────────────┤
│  History                                               [Hide ▴] │
│  R1 T1   You ▸8♥  ·  P2 ▸J♣  ·  P3 ▸K♦   → P3 took it          │
└───────────────────────────────────────────────────────────────┘
```

Interactions:
- After a trick resolves, the table **clears** and the trick is appended to **History** with the winner (REQ-013 AC1/AC2; RVW-407 — examples use only valid trick ids).
- The **Tricks** column sits behind a **labelled disclosure** ("Tricks ▾" / "Tricks ▴") with `aria-expanded` and a stable accessible name, **per column** (not a bare `+`), collapsed by default (REQ-013 AC3; RVW-403); ≥44×44px targets (RVW-409).
- The **Points** panel aligns **one value per column** and adds a non-colour **Result** marker ("✓ hit"/"miss"), so the scoring rule is legible without arithmetic (REQ-014; RVW-402).
- The human seat is labelled **"You"** everywhere (the engine aliases `PlayerN` stay internal) (RVW-408); the round-winner display is **removed** (REQ-014 AC2).

## UI Preview — the help screen refresh (REQ-009) — RVW-400 *(added to scope; see the Gate)*

The delivered help still teaches the **retired** rules (values 1–8, "most rounds wins the match"). It must be refreshed to: the **ranks 7–A** and suit order; **2–5 players**; **round prediction** (bidding, the no-total-hits rule, who bids first/last); and the **points model** (hit = 10 + tricks; the match is won by points). Reachable from the menu, and from the bidding step (RVW-400).

## Feature walkthrough — a round with prediction (REQ-010/011)

```
Step 1  Round starts; the leader (rotated) is chosen.
Step 2  Bidding opens from the leader's left; the leader bids last.
Step 3  Human sees their hand and the legal bids (legal values only).
Step 4  Last bidder cannot make the total equal the tricks available (no-total-hits).
Step 5  Trick play begins; the leader plays; others follow in turn order.
Step 6  Each trick's winner leads the next; the table clears into History.
Step 7  Round ends; each player is scored: hit = 10 + tricks, miss = tricks.
Step 8  After 3 rounds, the match winner is the most points (tie → tricks → draw).
```

## UX Notes

_LOW findings from the Step 2.5 pass, carried to PRODUCE/REVIEW._

- **RVW-407** — History examples now use only valid trick ids (round 1 has one trick). *(fixed in the wireframe)*
- **RVW-408** — the human seat is labelled "You" consistently; bids are listed in seating order. *(fixed in the wireframe)*
- **RVW-409** — restate the ≥44×44px touch-target floor for the bid buttons and the disclosure toggles in the PRODUCE checklist.

## UX Heuristic Pass — Step 2.5 (RVW-400..409)

_Audit of this preview by the `ux-advocate` (fresh context). **10 findings — 1 HIGH, 6 MEDIUM, 3 LOW**; the HIGH was fixed before the Gate (see the Gate)._

- **RVW-400 [HIGH]** — the no-total-hits constraint was undiscoverable **and** the help was declared unchanged though REQ-009 changed (no implementing task) → **context line added in the bidding step + the help refresh added to scope**.
- **RVW-401 [MEDIUM]** — bidding over a *dimmed* board hid the hand it told the player to consult → bidding moved into the play area with the hand visible at full contrast.
- **RVW-402 [MEDIUM]** — points panel ambiguous/outcome invisible → columns aligned + a Result (hit/miss) marker.
- **RVW-403 [MEDIUM]** — the bare `+` disclosure → a labelled, `aria-expanded` "Tricks ▾" control, per column.
- **RVW-404 [MEDIUM]** — menu showed the wrong default + jargon labels → default 2; "Bidding difficulty" with consequence hints + legends.
- **RVW-405 [MEDIUM]** — 5-player layout overflow → wrapping/stacking specified; WCAG 1.4.10 recorded as an explicit non-goal.
- **RVW-406 [MEDIUM]** — bidding-modal a11y unspecified → purpose `aria-labelledby`, initial focus, trapped focus, `Esc` no-op, coalesced live region.
- **RVW-407/408/409 [LOW]** — wireframe validity, seat labelling, touch-target floor (see UX Notes).

_Carried sprint-4 UX items: RVW-150/153 (header Menu + context line) **honoured**; RVW-151/152/157 (help) **superseded** — the help refresh is RVW-400._
