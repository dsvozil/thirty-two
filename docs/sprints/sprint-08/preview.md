---
gse:
  type: preview
  sprint: 8
  branch: gse/sprint-08/integration
  preview_variant: runnable-html
  scaffold_path: docs/sprints/sprint-08/preview-sprint8.html
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-008, TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060]
    implements: [REQ-007, REQ-008, REQ-013, REQ-014, REQ-020]
    decided_by: [DEC-039, DEC-040, DEC-041, DEC-042]
---

# Preview — Sprint 8 (runnable HTML mockup)

> **Variant: runnable HTML mockup.** A standalone, self-contained HTML file — `docs/sprints/sprint-08/preview-sprint8.html` — opens in any browser (no build, no dependency). It is a **visual reference for PRODUCE**, not production code. On approval it is the shared picture of the sprint-8 UI; **the GUI may be revised** if it does not match the user's taste (recorded at PLAN — DEC-036). A second file, `docs/sprints/sprint-08/preview-sprint8-changes.html`, is a **neutral record of the modifications requested at the review** (M1–M7).

## 1 — Trick-result overlay + in-match header (`TASK-053`, `TASK-056`)

- **In-match header:** three controls in one row — **Menu** (the pause overlay, restored), **How to play** (opens the help overlay, REQ-008 AC8) and **New match** — same control type/role, adjacent. On a phone the three wrap but stay ≥44 px.
- **Trick-result overlay:** after the last card of a trick, a **dismissible overlay** presents the cards played (each tinted by **seat colour**), the **trick winner**, and each player's **round points + tricks** (REQ-007 AC9). The round-points column **always shows the equation `bonus + tricks = score`** (a hit: `10 + 2 = 12`; a miss: `0 + 1 = 1`). Dismiss with **any click / tap**, the Continue control, or `Esc`; the board is preserved (overlay, no route — DES-024/DEC-039). No rule logic in the view.

## 2 — Blind rounds: all opponents' hands + compact pane (`TASK-052`, `TASK-055`)

- **During bidding only** (round 1 **and** the pyramid's final round — REQ-020, DES-025): the player sees **every opponent's hand face-up**, each in its own seat and tinted, and **not their own** hand. The reveal **reverts to the player's own hand for play** (bidding-only window — DES-025/RVW-912).
- **Other rounds:** a hand hidden from the viewer is a **compact pane** — seat name, card count, **bid** (in **blue**) and **tricks** — with **no face-down card row** (REQ-007 AC10). The **tricks** value is colour-coded **green when it equals the bid, red otherwise** (the live hit/miss indicator); the numeric values remain the non-colour cue (REQ-103 — the colour is redundant emphasis, not the sole signal).
- **Online (design note):** the reveal is a **scoped, server-owned payload** sent only during the blind bidding window, never persisted, never a projection collapse (DES-030/DEC-041).

## 3 — Seat-coloured points + history pane (`TASK-054`, `TASK-057`)

- **Points:** rows marked by **seat colour + a seat identifier** (never colour alone — REQ-103). Identified by a **colour swatch + `(P1)`–`(P5)` tag** (the player name shown small, and hidden ≤ 480 px for phone). **No "winner" column**, no green marker; rows sort by points; the **winner is named only at match end** (REQ-014 AC4). **Permanent invariant (user, sprint 8):** the seat colour and the seat tag/name are derived from **one seat index** so they can never diverge — a TESTS test asserts this for every seat (DES-026).
- **History:** **newest-first**, in a **scrollable pane showing ≤5 records at once**; the full match history is retained (REQ-013 AC2).

## 4 — Phone layout (`REQ-018`)

- No horizontal scroll at ≤480 px; the opponents' hands share one wrapping row; the header wraps; controls ≥44 px; the points/history grid stacks to one column; the player name hides (the swatch + `(Pn)` tag remain) (REQ-018).

## 5 — Bidding + bid-vs-max indicator (`TASK-060` — new, added at the preview review)

- While bidding, a **badge** shows the total of the bids vs the round's cards *r*: **blue “+”** when below (gap = *r* − total), **red “−”** when above (gap = total − *r*); the total can never equal *r* (no-total-hits, REQ-010 AC3). The **sign** is the non-colour cue (REQ-103). The **help** screen explains it (REQ-009 AC6). *(REQ-010 AC7; TASK-060 pulled into sprint 8 via a tactical replan — budget 11 → 12.)*

## Coverage

| Preview | Task | REQ |
|---------|------|-----|
| Trick-result overlay | TASK-053 | REQ-007 AC9 |
| In-match help control | TASK-056 | REQ-008 AC8 |
| Blind reveal + compact pane | TASK-052, TASK-055 | REQ-020, REQ-007 AC10 |
| Seat-coloured points | TASK-054 | REQ-014 AC4 |
| History pane | TASK-057 | REQ-013 AC2 |
| Bid-vs-max indicator | TASK-060 | REQ-010 AC7, REQ-009 AC6 |
| Phone layout | (all) | REQ-018 |

**Not previewed separately:** TASK-058 (online parity) is a *structural* reuse of the same components (DES-027/DEC-040) — the mockup above is the shared target; the online mode renders these same components.

## UX Notes (Step 2.5 — `ux-advocate`)

_Heuristic pass, 2026-12-11. 10 findings — **3 HIGH, 4 MEDIUM, 3 LOW**. The 3 HIGHs were fixed in the mockup **before** the validation Gate (triage rule). (The sub-agent's provisional `RVW-001..010` ids collide with ids already used this sprint; recorded here as **RVW-914..923**.)_

### HIGH — fixed in the mockup

| Finding | Element | Resolution |
|---------|---------|------------|
| RVW-914 | Trick-result overlay had no rendered dismiss control and no dialog semantics | Added a real **Continue** button, `role="dialog"` + `aria-modal="true"` + `aria-labelledby`, focus into the overlay on open and restore on dismiss (`Esc` still works). |
| RVW-915 | Cards were non-focusable `<div>`s — keyboard users could not play | Cards are now `<button>`s with accessible labels; a global `:focus-visible` ring (3 px, high-contrast) on all controls. |
| RVW-916 | No responsive breakpoint; the points/history grid + 5-col table were unreviewed at ≤480 px | Added a `@media (max-width:480px)` rule (grid stacks to one column, table compacts); §4 now includes the points table **and** the history at phone width. |

### MEDIUM — addressed in the mockup, to watch at PRODUCE / REVIEW

| Finding | Element | Resolution |
|---------|---------|------------|
| RVW-917 | Scrollable history not keyboard-reachable | `tabindex="0"` + `role="region"` + `aria-label` on the history pane. |
| RVW-918 | History showed 6 records where the spec says ≤5 | Now shows **exactly 5** whole rows + a "scroll for older" hint. |
| RVW-919 | Player-count inconsistent across sections (3 vs 4 seats) | Standardised to a **4-seat** table across the overlay, the blind reveal (all 3 opponents) and the points panel. |
| RVW-920 | Winner chip contrast ≈ 4.48:1, just under WCAG AA | Darkened the winner colour to `#256329` (re-verify with a contrast checker at PRODUCE). |

### LOW — recorded

| Finding | Element | Resolution |
|---------|---------|------------|
| RVW-921 | Ambiguous "10 + 2" in the overlay points column | Labelled **"12 (base 10 + 2)"**; dropped the duplicated winner statement. |
| RVW-922 | "Tricks ▸" header read as a sort control but was static | Removed the glyph (static column). |
| RVW-923 | Phone appbar dropped the trick position; pane labels abbreviated inconsistently | Phone appbar keeps **"Round 4/16 · trick 2/4"**; one consistent pane label form. |

**Preview-vs-jsdom note.** These are exactly the layout/visibility class jsdom cannot assert (the TASK-047/049 precedent). At PRODUCE each item needs a **visibility assertion** — or the real-browser check (OQ-009) — not just a wiring test.

## Inform-tier Decisions

_(Filled at Step 4.)_
