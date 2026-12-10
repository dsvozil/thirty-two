---
gse:
  type: preview
  sprint: 1
  branch: gse/sprint-01/integration
  preview_variant: scaffold
  scaffold_path: src/GamePreview.tsx
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-005]
    implements: []
    tested_by: []
    decided_by: [DEC-005, DEC-006]
---

# Preview — Sprint 1

> **Preview-ahead (methodology deviation, DEC-005).** Sprint 1 is the rules engine only — no
> user-visible artefact — so the standard handling is to **skip** PREVIEW. At the user's request this
> preview looks ahead to the sprint-2 play page (TASK-005). It is a disposable mockup; it becomes the
> PRODUCE base for TASK-005, where the RulesEngine (`src/game/`) fills in real state.

## Scope

| Target | Type | Method |
|--------|------|--------|
| TASK-005 — Playable match page (sprint 2) | UI preview | scaffold-as-preview (`src/GamePreview.tsx`) |

## Preview: TASK-005 — Playable match page (UI, scaffold)

**Layout** (single screen, top to bottom):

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

**Interactions (to be wired to the engine in TASK-005):**
- Clicking a card in your hand selects it (highlighted) — the leader's card is played first (sequential play, REQ-002).
- The bot's reply is resolved by the engine's `compareCards`/`resolveTrick` (REQ-002); the result line names the winner.
- The scoreboard reflects `scoreRound`/`scoreMatch` (REQ-003); round and trick counts update each trick.
- "New match" restarts via the engine (REQ-001, REQ-005 for the random first leader).

**Placeholder markers:** every dynamic value is hard-coded and tagged `// PREVIEW:` in the source, naming the engine call or TASK that will replace it.

**Sample data (DEC-006):** the preview opens on the `5♣`, so the table shows the **equal-value tie-break** (`5♥` vs `5♣` → the higher suit, clubs, wins) — making REQ-002 visible at a glance.

**Dev-only route:** `/preview.html` mounts the mockup (entry `src/GamePreviewMain.tsx`); the real app stays at `/`. It is **not** part of the production build.

**Build evidence (success = exit 0):**

| Command | Result |
|---------|--------|
| `npm run typecheck` | exit 0 |
| `npm run build` | exit 0 — 17 modules, `dist/client/assets/index-*.js` 220 kB |

## UX Notes

_`ux-advocate` heuristic pass (Step 2.5): 1 HIGH · 4 MEDIUM · 5 LOW. The HIGH was fixed before the feedback Gate; cheap MEDIUMs were fixed; the rest are recorded for TASK-005._

**Fixed now (in `src/GamePreview.tsx`):**

| Finding | Sev | Fix |
|---------|-----|-----|
| RVW-013 — keyboard focus invisible on the hand cards | HIGH | focus ring set independently of the selection highlight (`onFocus`/`onBlur`, WCAG 2.4.7) |
| RVW-014 — card border / face-down pattern < 3:1 non-text contrast | MEDIUM | border `#949494`, darker face-down pattern (WCAG 1.4.11) |
| RVW-015 — trick result never announced to assistive tech | MEDIUM | result line is `role="status"` (WCAG 4.1.3) |
| RVW-021 — placeholder result contradicted the visible cards | LOW | sample text made generic |

**To watch at TASK-005 (presented at the Step 3 Gate):**

| Finding | Sev | Note |
|---------|-----|------|
| RVW-016 — selection and play conflated; no confirm/undo | MEDIUM | choose one model — click selects + an explicit "Play card", or click plays; add a way to clear a selection |
| RVW-017 — only the "you lead" state is previewed | MEDIUM | preview both leader cases; dim/disable the hand during the bot phase; show a bot-turn status (REQ-005) |

**Deferred LOW (informational for TASK-005):**

- RVW-018 — "New match" restarts with no confirmation and is under the 44px touch minimum.
- RVW-019 — scoreboard table has no accessible name; its first header cell is a bare "—".
- RVW-020 — cards identified by suit glyph only; add `aria-label` ("7 of hearts", "face-down card").
- RVW-022 — no match-end / draw state previewed; no "How to play" affordance (REQ-003).

## Inform-tier Decisions

Decisions made autonomously during this preview (P7, low-stakes) and accepted as-is at closure (Step 4):

- Sampled 3 hard-coded cards for the hand and a 3-card face-down bot hand — **promoted to a Gate → DEC-006** (the sample now shows the value-then-suit tie-break).
- Inline styles only (no CSS framework or class files) — appropriate for a disposable mockup.
- Cards drawn as Unicode glyphs (♥ ♦ ♣), not images.
- Sample trick-result text kept generic.
