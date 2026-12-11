---
gse:
  type: preview
  sprint: 4
  branch: gse/sprint-04/integration
  preview_variant: static
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-020, TASK-021]
    implements: []
    tested_by: []
    decided_by: [DEC-023, DEC-024]
---

# Preview — Sprint 4

> A **static wireframe** (no scaffold): the sprint's UI is two small, almost entirely declarative
> screens — a menu and a help page — rendered as an **overlay** over the play page (DES-010/DEC-023).
> A runnable scaffold would be near-identical to the production markup, so a wireframe communicates the
> whole design. The play page itself is unchanged (delivered in sprint 3).

## Scope

| Target | Type | Method |
|--------|------|--------|
| TASK-020 — Main menu | UI preview | static wireframe (overlay) |
| TASK-021 — Help screen | UI preview | static wireframe (overlay) |
| TASK-022 / TASK-023 | — (no UI) | API cleanup / typecheck defect — no preview |

## Preview: the overlay (TASK-020 + TASK-021)

**DES-010 in one line:** `App` holds `screen: 'menu' | 'help' | null`; the play page stays **mounted**
underneath and the overlay floats on top. The match is **preserved** and resumes when the overlay closes.

### A — The menu overlay (TASK-020, REQ-008)

```
┌───────────────────────────────────────────────────────────┐
│  Thirty-Two                                              │
│                                                          │
│            ╔════════════════════════════════╗            │
│            ║                                ║  ← overlay  │
│            ║        Thirty-Two              ║    (modal)  │
│            ║                                ║            │
│            ║      ┌──────────────┐          ║            │
│            ║      │  Start match │          ║            │
│            ║      └──────────────┘          ║            │
│            ║      ┌──────────────┐          ║            │
│            ║      │ How to play  │          ║            │
│            ║      └──────────────┘          ║            │
│            ╚════════════════════════════════╝            │
│                                                          │
│   (the board behind is dimmed and inert — not reachable)  │
└───────────────────────────────────────────────────────────┘
```

- **Opens on load** (REQ-008 AC1): no hand, no turn line are rendered until **Start match**.
- **Start match** → the overlay closes, the play page is live (a match begins, REQ-007).
- **How to play** → the help overlay replaces the menu (REQ-008 AC3, REQ-009).
- **Opened from a live match** → the same overlay appears over the running board; closing it (its control
  or `Esc`) **resumes the same match** (REQ-008 AC5) — the board is not remounted.

### B — The help overlay (TASK-021, REQ-009)

```
┌───────────────────────────────────────────────────────────┐
│            ╔══════════════════════════════════════╗      │
│            ║  How to play                          ║      │
│            ║                                       ║      │
│            ║  Suits (low → high)   ♥ < ♦ < ♠ < ♣    ║      │
│            ║  Card values          1 – 8            ║      │
│            ║  A match has          3 rounds —        ║      │
│            ║                       dealing 1, 2, 3   ║      │
│            ║                                       ║      │
│            ║  Who takes a trick — higher value      ║      │
│            ║  first, then the higher suit:          ║      │
│            ║      7♥ vs 4♣  →  7♥ wins              ║      │
│            ║      5♥ vs 5♣  →  5♣ wins (equal value)║      │
│            ║                                       ║      │
│            ║  Who wins — most tricks wins the       ║      │
│            ║  round; most rounds wins the match;    ║      │
│            ║  ties are a draw:                      ║      │
│            ║      1–1 rounds / 3–3 tricks → draw    ║      │
│            ║                                       ║      │
│            ║            ┌──────────────┐            ║      │
│            ║            │ Back to menu │            ║      │
│            ║            └──────────────┘            ║      │
│            ╚══════════════════════════════════════╝      │
└───────────────────────────────────────────────────────────┘
```

- **Rendered text** carries every rule named in REQ-009 AC1/AC2 (suit order, values, rounds, the trick
  winner, the round/match winner) with **two worked examples** (the tie-break and the drawn match).
- **Back to menu** → the menu overlay (REQ-009 AC3); the cycle menu ↔ help is tested both ways.

## Accessibility (REQ-103, DES-010)

- The overlay is a **modal surface**: `role="dialog"` (`aria-modal="true"`, `aria-labelledby` the heading),
  **focus moves into it** on open and **returns to the control that opened it** on close, and `Esc` closes it.
- The board behind is **`inert`** (or `aria-hidden` + blocked pointer events) while `screen !== null`, so a
  covered control cannot be operated (RVW-148).
- Every control is a real `<button>` with an accessible name; the overlay reuses `src/theme.ts`'s tokens
  (DES-012), so the contrast test covers it.

## Build evidence

_Static wireframe — no build artefact._ The producing tasks will build the screens (TASK-020/021).

## UX Notes

_UX heuristic pass (Step 2.5 — ux-advocate)._

_(Filled after the UX pass.)_

## Inform-tier Decisions

_(Filled at closure.)_
