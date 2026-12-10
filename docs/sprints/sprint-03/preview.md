---
gse:
  type: preview
  sprint: 3
  branch: gse/sprint-03/integration
  preview_variant: scaffold
  scaffold_path: src/GamePreview.tsx
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-005]
    implements: []
    tested_by: []
    decided_by: [DEC-005, DEC-006, DEC-017]
---

# Preview — Sprint 3

> **Not preview-ahead.** Sprint 3 contains TASK-005 (the play page) — the task this preview targets — so this is a
> just-in-time PREVIEW, not the sprint-1 preview-ahead (that was DEC-005, a recorded deviation). The scaffold
> `src/GamePreview.tsx` created early under DEC-005 is **re-used and re-validated** here against the now-final
> REQ-007 and REQ-103 and the approved design (DES-005..009). It is the **PRODUCE base** — no throwaway code.

## Scope

| Target | Type | Method |
|--------|------|--------|
| TASK-005 — Playable match page | UI preview | scaffold-as-preview (`src/GamePreview.tsx`, DEC-005) |
| TASK-017 — Sprint feature doc | (no preview) | covered by the REQ-004 doc-contract pattern |

## Preview: TASK-005 — the play page (UI, scaffold)

**Layout** (single screen, top to bottom) — from the scaffold:

```
┌───────────────────────────────────────────────────────────┐
│  Thirty-Two                                     [New match]│
│  Round 1 of 3 · you lead this trick                        │
│                                                            │
│              🂠    🂠    🂠        ← bot hand (face-down)   │
│                                                            │
│        ┌────────────────────────────────────┐             │
│        │        5♥     vs     5♣            │  ← table    │
│        └────────────────────────────────────┘             │
│      "5♣ beats 5♥ — equal value, higher suit wins"         │
│                                                            │
│              [7♥]   [5♣]   [3♦]    ← your hand (click)     │
│                                                            │
│        ──   R1   R2   R3   Tricks                          │
│        You    1    —    —      1                           │
│        Bot    0    —    —      0                           │
└───────────────────────────────────────────────────────────┘
```

**REQ-007 acceptance-criteria mapping** (what the mockup shows today; what PRODUCE wires):

| AC | Mockup today | At PRODUCE (DES-005) |
|----|--------------|----------------------|
| AC1 — hand + face-down bot hand + whose turn | shown (hard-coded) | from `MatchSession.hands`; the bot's cards are a **count only**, no id in the DOM |
| AC2 — play → bot answers → result + scoreboard | selection only | `playerPlay` → `botStep` → `resolveTrick` / `scoreRound` |
| AC3 — bot leads → player answers | not shown | phase-driven (`botTurn` → `playerTurn`); the hand is non-interactive until the bot has led |
| AC4 — final result + New match | `New match` present (no-op) | `scoreMatch` result; `New match` = a fresh `startMatch` |
| AC5 — all rule logic from `src/game/` | mockup holds no logic (DEC-005) | import-graph policy test (REQ-007 AC5) |
| AC6 — no bot card id in the DOM | `🂠` only | asserted (count only) |
| AC7 — keyboard / REQ-103 | focus ring from RVW-013 | DES-008 structure + the REQ-103 tests |

**Interactions** (wired to the engine/session in TASK-005, DES-005): clicking a card plays it (sequential play, REQ-002); the bot's reply is `decideCard`; the result line names the winner; the scoreboard reflects `scoreRound`/`scoreMatch`; `New match` restarts with a fresh shuffle + leader (REQ-005).

**Accessibility (DES-008 / REQ-103):** `role="status"` status/result line; `<table>` scoreboard (row headers `You`/`Bot`, `Tricks` column); cards are `<button>`s with accessible names; the bot's face-down cards expose only a count; selection uses `aria-pressed`; the focus ring is independent of the selection highlight (RVW-013).

**Dev-only route:** `/preview.html` mounts the mockup (entry `src/GamePreviewMain.tsx`); the real app is at `/`. At PRODUCE, `src/App.tsx` renders the play page (DES-007) and the mockup is retired.

**Build evidence (success = exit 0):**

| Command | Result |
|---------|--------|
| `npm run build` | **exit 0** — `dist/client` built (js 220.00 kB / gzip 68.88 kB) in 208 ms |

**Sample data (DEC-006):** the mockup opens on the `5♣`, so the table shows the equal-value tie-break (`5♥` vs `5♣` → the higher suit, clubs, wins) — making REQ-002 visible at a glance.

## UX Notes

_UX heuristic pass (Step 2.5 — ux-advocate, 2026-12-10). Nielsen's 10 heuristics + WCAG 2.1 AA + cognitive load, applied to the scaffold. Contrast ratios computed from the mockup's real inline hex values._

**Summary: 0 HIGH · 4 MEDIUM · 3 LOW.** Clean: the face-down bot hand leaks **no** card id (REQ-007 AC6 holds); all real text pairs pass 4.5:1; the hand and `New match` are keyboard-operable (real `<button>`s, `aria-pressed`, independent focus ring); touch targets ≥ 44 px; landmarks and `lang` present.

| ID | Sev | Finding | Suggestion |
|----|-----|---------|------------|
| **RVW-100** | MEDIUM | The turn/round line (`GamePreview.tsx:34`) is a plain `<p>`, not a live region — the only `role="status"` is the *result* line. REQ-007 AC1 asks for a `role="status"` line naming **whose turn** it is. A screen-reader user cannot tell when it is safe to act. | Make the turn line a live region, or fold "whose turn" into the existing `role="status"` — one polite region so turn and result do not double-announce. |
| **RVW-101** | MEDIUM | The played-card border `#949494` on the table grey `#f4f4f5` = **2.76:1** (< 3:1, WCAG 1.4.11). RVW-014's fix was measured against **white** (3.03:1). REQ-103's named pair reads the border against the *page* background only, so the test would pass while this real pair fails. | Darken the border (≈ `#8a8a8a`+) or lighten the table; add the "card border on **table surface**" pair to DES-009's token list. |
| **RVW-102** | MEDIUM | `You`/`Bot` are `<td>`s (not `<th scope="row">`); the table has no name and its first header is a bare `—`. DES-008 pins row headers. | Render You/Bot as `<th scope="row">`, give the table a `<caption>`/`aria-label`, label the first header cell. |
| **RVW-103** | MEDIUM | No on-screen rules: the suit order (♥<♦<♠<♣) is undiscoverable; the sample text teaches one example only. The help screen is deferred to TASK-021. | Surface a minimal rules affordance now, or accept the deferral to TASK-021. |
| RVW-104 | LOW | Error/edge states absent — no `role="alert"` region for the RVW-097/DES-008 error policy. | Preview a fixed generic error message ("That move was not allowed — choose another card") as a visual reference. |
| RVW-105 | LOW | The focus ring and the selection highlight are mutually exclusive and both blue, differing by 1 px. | Show both at once and distinguish by shape (outline vs box-shadow), not colour. |
| RVW-106 | LOW | The face-down bot cards have no accessible name; the bot's **count** (permitted by DES-008) is not exposed. | Give them an accessible name ("face-down card") or one labelled element "Bot hand: 3 cards". |

**Still open from the sprint-1 UX pass** (not re-numbered; carried for TASK-005): RVW-016 (selection vs play conflated), RVW-017 (no bot-turn state/dimming), RVW-018 (`New match` has no confirm and is < 44 px), RVW-019/020/022 (table name, glyph-only card names, no match-end/draw state).

### Step 3 decision

_Approved 2026-12-10._ The three accessibility MEDIUMs were **folded into the design**: **RVW-100** (a single `role="status"` region for turn + result) and **RVW-102** (scoreboard row headers + table name) → DES-008; **RVW-101** (card-border-on-table-surface token pair) → DES-009. **RVW-103** (minimal rules legend) was **deferred to TASK-021** (the help screen). The LOWs (**RVW-104** `role="alert"` error region, **RVW-105** focus/selection coexistence, **RVW-106** bot-hand accessible count) are carried as PRODUCE checklist items.

## Inform-tier Decisions

- **Reused** the existing scaffold as the preview (`preview_variant: scaffold`) rather than regenerating one — per DEC-005; the scaffold is the PRODUCE base (no throwaway code).
- Kept the **DEC-006 sample** opening (the `5♣`, so the equal-value tie-break is visible).
- Documented the preview as an **REQ-007 AC → mockup → PRODUCE** mapping table.
- Carried the **LOW** UX findings (RVW-104 `role="alert"` error region, RVW-105 focus/selection coexistence, RVW-106 bot-hand accessible count) as **PRODUCE checklist items** rather than new backlog tasks.
- Left the dev-only **`/preview.html`** route as-is (retired at PRODUCE per DES-007).
