---
gse:
  type: preview
  sprint: 4
  branch: gse/sprint-04/integration
  preview_variant: static
  status: approved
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
> whole design. The play page is unchanged **except for one added control — a `Menu` opener in its header**
> (REQ-008 AC3, TASK-020).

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

**A1 — opened on load (no match yet):**

```
┌───────────────────────────────────────────────────────────┐
│  Thirty-Two                                              │
│                                                          │
│            ╔════════════════════════════════╗            │
│            ║             Menu               ║  ← overlay  │
│            ║                                ║    (modal)  │
│            ║      ┌──────────────┐          ║            │
│            ║      │  Start match │          ║            │
│            ║      └──────────────┘          ║            │
│            ║      ┌──────────────┐          ║            │
│            ║      │ How to play  │          ║            │
│            ║      └──────────────┘          ║            │
│            ╚════════════════════════════════╝            │
│                                                          │
│   (the board behind is empty, dimmed and inert)          │
└───────────────────────────────────────────────────────────┘
```

**A2 — opened mid-match (the play page's new `Menu` control):**

```
┌───────────────────────────────────────────────────────────┐
│  Thirty-Two                     [ Menu ]   [ New match ] │ ← play-page header
│                                                          │
│            ╔════════════════════════════════╗            │
│            ║             Menu               ║  ← overlay  │
│            ║  Match in progress —           ║    (modal)  │
│            ║  Round 2 of 3 · your turn      ║            │
│            ║                                ║            │
│            ║      ┌──────────────┐          ║            │
│            ║      │    Resume    │          ║ ← keeps the│
│            ║      └──────────────┘          ║   match    │
│            ║      ┌──────────────┐          ║            │
│            ║      │  New match   │          ║ ← confirms │
│            ║      └──────────────┘          ║   first    │
│            ║      ┌──────────────┐          ║            │
│            ║      │ How to play  │          ║            │
│            ║      └──────────────┘          ║            │
│            ╚════════════════════════════════╝            │
│   (the board behind stays mounted, dimmed and inert)      │
└───────────────────────────────────────────────────────────┘
```

- **A1 opens on load** (REQ-008 AC1): no hand, no turn line until **Start match** → the play page.
- **A2 is the pause menu** (REQ-008 AC3–AC6): the play-page header gains a **Menu** control (RVW-150); opening it shows the **Resume** control and the mid-match context line (RVW-149/153); **Resume** (or `Esc`) closes the overlay and the **same** match continues; **New match** asks for confirmation first (RVW-149).
- **How to play** → the help overlay (REQ-009); the menu ↔ help cycle is tested both ways.
- **Focus** (RVW-154): on open, focus moves to the overlay's first control; on close it returns to the **Menu** control that opened it — or, for the on-load menu, to the play page's first control. `Esc` on the **on-load** menu is a no-op (there is no match to return to).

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

_UX heuristic pass (Step 2.5 — ux-advocate, 2026-12-11). Nielsen's 10 heuristics + WCAG 2.1 AA + cognitive load, applied to the static wireframe._

**Summary: 1 HIGH · 6 MEDIUM · 3 LOW.** Clean: the modal foundation (`role="dialog"` + `aria-modal`, focus in/out, `Esc`, background `inert`); controls are real `<button>`s consistent with the play page; the help closes the sprint-3 **RVW-103** gap with its explicit rule content and two worked examples; cognitive load is low. **The HIGH blocked Step 3 and was fixed before the Gate** (the skill's rule).

| ID | Sev | Finding | Fix |
|----|-----|---------|-----|
| **RVW-149** | **HIGH** | The menu had **no Resume/Close** control — over a live match `Esc` was the only exit, and the only forward action (`Start match`) silently **discarded the paused match**. | **Fixed** — the menu now shows **Resume** over a live match, a distinct **New match**, and a confirmation (REQ-008 AC3/AC4/AC6; wireframe A2). |
| RVW-150 | MED | Nothing **opened** the menu mid-match: the play-page header had no Menu control, so AC5's pause/resume was unreachable. | **Fixed** — a **Menu** control in the play-page header (REQ-008 AC3; wireframe A2). |
| RVW-151 | MED | The help **mis-teaches the match tie-break** — it says equal rounds = draw, but REQ-003 AC2 breaks ties on **tricks** first. | **Carried to PRODUCE/TESTS** — state the chain (rounds → tricks → draw) + an example; reconcile there. |
| RVW-152 | MED | The help **omits turn order** (REQ-005): who leads, the winner leads next, the leader alternates. | **Carried to PRODUCE/TESTS** — add a "Who plays first" block to the help copy. |
| RVW-153 | MED | The overlay **hid system status** — a mid-match menu showed no round/score/turn, and the live `role="status"` is inert behind it. | **Fixed** — a context line ("Match in progress — Round 2 of 3 · your turn") in wireframe A2. |
| RVW-154 | MED | The **on-load menu has no opener**: return-focus and `Esc` semantics were undefined. | **Fixed** — wireframe A defines initial/return focus; `Esc` is a no-op on the on-load menu. |
| RVW-155 | MED | The **scrim/dialog colours are not tokens**, so REQ-103's Must-level contrast test cannot cover the overlay. | **Carried to PRODUCE/TESTS** — add scrim + dialog-surface tokens to `src/theme.ts` (the DES-012 intent). |
| RVW-156 | LOW | The dialog is named "Thirty-Two" (the app title), not its purpose. | Carried to PRODUCE — label it "Menu" / "How to play". |
| RVW-157 | LOW | The help's only exit could scroll out of reach on a short viewport. | Carried to PRODUCE — cap the dialog height, keep **Back to menu** visible. |
| RVW-158 | LOW | The overlay controls' touch-target size is unspecified. | Carried to PRODUCE — carry the play page's ≥ 44×44 px floor. |

### Step 3 decision

_Approved 2026-12-11._ The **HIGH (RVW-149)** and its coupled MEDIUM (**RVW-150**) were **fixed in the design before this Gate** — the menu now has a **Resume** control and a confirmed, distinct **New match**, and the play-page header gains a **Menu** opener; the mid-match context line (RVW-153) and the focus semantics (RVW-154) are specified in the wireframe. The three remaining MEDIUMs — **RVW-151** (the help's match tie-break), **RVW-152** (turn order) and **RVW-155** (the overlay colour tokens) — were **carried as PRODUCE/TESTS checklist items** rather than REQ/DESIGN changes. The three LOWs (RVW-156/157/158) are also carried to PRODUCE.

> **PRODUCE/TESTS checklist (from this preview):** (1) the help states the full match tie-break — most rounds → most tricks → draw; (2) the help covers turn order — who leads, the winner leads next, the leader alternates; (3) `src/theme.ts` gains the scrim + dialog-surface tokens so the contrast test covers the overlay; (4) the dialog is labelled by purpose ("Menu" / "How to play"), not the app title; (5) the help's exit stays visible at small viewports; (6) the overlay controls keep the ≥ 44×44 px touch floor.

## Inform-tier Decisions

_(Filled at closure.)_
