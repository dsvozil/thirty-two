---
gse:
  type: preview
  sprint: 9
  branch: gse/sprint-09/integration
  preview_variant: runnable-html
  scaffold_path: docs/sprints/sprint-09/preview-likes.html
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-009, TASK-065]
    implements: [REQ-021, REQ-108]
    decided_by: [DEC-045, DEC-046]
---

# Preview — Sprint 9 ("Leave a like")

> **Variant: runnable HTML mockup** — `docs/sprints/sprint-09/preview-likes.html` (open in a browser). A visual reference for PRODUCE, not production code.

## 1 — The menu control (REQ-021 AC1)

A **Leave a like** control appears on the **entry menu only** (not the in-match pause overlay). Activating it opens an overlay.

## 2 — The "Leave a like" overlay (REQ-021 AC2–AC5)

- **Name** field — required, trimmed length 1..40; a validation error is shown in a `role="status"` line.
- **How many hearts?** — a selector offering **1 / 2 / 3 hearts** (text `♥`×n — not colour-only, REQ-103).
- **Send** — stores `{ name, hearts, date }`; **nothing is stored before Send**; a `role="status"` line confirms ("Saved — thanks, Alex! ♥♥").
- **The last 10 likes** — shown **in the same overlay**, newest first (name · hearts · date), in a scrollable region.

## Server-side behaviour (not visible in the mockup; REQ-108 / DES-035/036)

- Entries persist as **JSON on the server's persistent volume** (`LIKES_FILE`, default `/data/likes.json`) — the store keeps **at most the last 60**; writes are atomic.
- `POST /api/likes` validates **server-side** (400), caps the body at 4 KB (413), and is **rate-limited per IP** (429); the client renders text as text nodes.

## Coverage

| Preview | Task | REQ |
|---------|------|-----|
| Menu control | TASK-065 | REQ-021 AC1 |
| The overlay (form + Send + status + last 10) | TASK-065 | REQ-021 AC2–AC5 |
| (server: persistence, validation, rate-limit) | TASK-065 | REQ-108 / DES-035/036 |

## UX Notes (Step 2.5 — `ux-advocate`)

_9 findings — **0 HIGH, 6 MEDIUM, 3 LOW**; all fixed in the mockup (v2)._

| Finding | Sev | Resolution |
|---------|-----|------------|
| RVW-101 | MED | "How many hearts?" select → an explicit **rating fieldset** ("How much do you like the game?") with labelled 1/2/3 radios ("liked / really liked / loved") — no silent default, direction clear |
| RVW-102 | MED | validation error → a **per-field** element below the Name, red + **"Error:"** prefix, `aria-invalid` + `aria-describedby`, `role="alert"` (success stays the green `role="status"` line) |
| RVW-103 | MED | **empty state** added: "No likes yet — be the first to leave one." |
| RVW-104 | MED | `role="region"` moved to a **wrapper** so `<ul>/<li>` keep their list semantics |
| RVW-105 | MED | **Send busy state** (`aria-busy`, disabled + "Sending…") to prevent double-submits |
| RVW-106 | MED | focus ring → a **two-tone dark ring** (≥3:1 on both the white dialog and the green buttons) |
| RVW-107 | LOW | long names: `.nm{min-width:0;overflow-wrap:anywhere}` + row `flex-wrap` (320px safe) |
| RVW-108 | LOW | the menu control announces `aria-haspopup="dialog"` |
| RVW-109 | LOW | Name marked `required` + `aria-required` + a spelled-out "(required)" (not a bare asterisk) |

## Inform-tier Decisions

The mockup uses the app's real overlay shell (`role="dialog"`, `aria-modal`, focus trap); the hearts glyphs come from the existing `♥` text; a 5-entry sample list stands in for 10; the empty-state and error copy are proposed wording for PRODUCE.
