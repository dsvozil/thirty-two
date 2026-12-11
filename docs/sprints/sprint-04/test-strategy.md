---
gse:
  type: test
  sprint: 4
  branch: gse/sprint-04/integration
  carried_from: 3
  traces:
    derives_from: [TASK-020, TASK-021, TASK-022, TASK-023]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-101, REQ-102, REQ-103, REQ-104, REQ-105]
    decided_by: [DEC-023, DEC-024]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 4

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/test-strategy.md` (`carried_from: 3`): Test Strategy + Test Data only. `/gse:tests --strategy` (sprint 4) set `status: draft` and added the TST-046..060 definitions._

## Test Strategy

- **Domain:** web
- **Pyramid target (sprint 4):** Unit ~40% / Integration (UI + engine + server) ~45% / Policy ~15% — the **integration tier grows** again: sprint 4 adds the menu/help overlay (component tests) and a small **server test** (the static host), while the engine stays unit-tested underneath. Browser **E2E stays deferred** (Playwright off — `testing.visual.enabled: false`, DEC-018); the UI is exercised by **Testing Library (jsdom)**.
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), and the new `src/play/Menu.tsx` / `src/play/HelpScreen.tsx`. Every **must**-priority REQ has at least one passing test — now REQ-001..007, **101, 102, 103, 104, 105**.
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest** (already dev-dependencies; the server test reuses it). **No new dependency** (DEC-018).
- **Rationale:** (1) the UI now has **two more views** (menu, help) rendered as an **overlay** over the preserved board (DES-010), so the integration tier covers the overlay's entry/pause/resume flow — the flow the UX pass found unreachable (RVW-149/150); (2) the engine stays unit-tested underneath — the UI proves **wiring, not rules** (REQ-007 AC5); (3) REQ-103 (**Must**) now spans **all screens**: keyboard + contrast are asserted per screen, and focus **visibility** stays a **manual** check (DES-006; no axe-core — DEC-018); (4) REQ-104 (**Must**) is proven by running `npm run typecheck` itself; (5) REQ-105 (**Must**) is proven by a **policy scan** of the shipped surface (no `/api/`, no express routes, no `server/db`); (6) the static host keeps a small **integration** test (dist/client + the SPA fallback + a 404 for `/api/*`), replacing the deleted `tests/api.test.ts`.
- **Alternative considered:** add a **Playwright** smoke suite now that the UI has grown (menu + help — the trigger the sprint-3 strategy named). *Now* — still declined: the overlay adds **no navigation** (no routes, no pages to traverse; `App` holds one state value), so jsdom component tests exercise the whole flow and a browser dependency would add CI/lint cost for little coverage. *3 months* — if real routing or a third-party embed appears, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + one server test; Playwright still deferred (DEC-018).
- **Revisit when:** real routing/URLs appear; the app gains a server-side feature (then the server test grows); a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight now runs `npm run typecheck`** (REQ-104/DEC-021). When CI is added: unit + policy + typecheck on every push; integration on demand.

_Review passes: the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (domain `web`, sprint budget 4 < 15, no `--review-strategy`). The **TST-spec review pass** is **skipped** — 15 TSTs < 20 and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`._

## Test Definitions

_Sprint 4 TSTs (TST-046..060). Sprints 1–3 TSTs (001..045) stay in their sprints._

### Unit Tests

#### TST-055 — the overlay's colour tokens meet the contrast thresholds

- **Validates:** REQ-103
- **Component:** `src/theme.ts` (the scrim + dialog-surface tokens, DES-012)
- **Given:** the **declared** overlay colour pairs (dialog surface text on the dialog surface; the scrim composited over the board) ; **When:** the WCAG luminance ratio is computed **and the composed/rendered pairs** the overlay applies are checked; **Then:** text pairs are ≥ 4.5:1 and non-text/boundary pairs ≥ 3:1 — extending TST-038's declared-pair test to the overlay tokens.
- **Level:** unit

### Integration Tests (UI + engine)

#### TST-046 — the app opens on the menu; Start match begins a match (REQ-008 AC1/AC2)

- **Validates:** REQ-008
- **Components:** `src/App.tsx` + `src/play/Menu.tsx` over the engine
- **Given:** `<App/>` with no match in progress; **When:** it renders; **Then:** a button accessible-named **Start match** and a control named **How to play** are present, and **no hand** and **no `role="status"` turn line** are rendered; **And when** the player activates **Start match**; **Then:** the hand and the `role="status"` turn line are rendered and a match begins (REQ-007).
- **Level:** integration

#### TST-047 — the Menu opener + Resume preserve a live match (REQ-008 AC3/AC4)

- **Validates:** REQ-008
- **Given:** a match in progress; **When:** the player activates the **Menu** control in the play-page header; **Then:** the overlay appears with a **Resume** control and the match state is unchanged; **And when** the player activates **Resume** (or presses `Esc`); **Then:** the overlay closes and the **same** match continues (same round, same hand, same turn) — not a new match.
- **Level:** integration

#### TST-048 — New match over a live match requires confirmation (REQ-008 AC6)

- **Validates:** REQ-008
- **Given:** a match in progress, the menu overlay open; **When:** the player activates **New match**; **Then:** a confirmation is required and, until confirmed, the paused match is untouched; **And when** confirmed; **Then:** a **fresh** match begins (a new deal) — the paused one is discarded knowingly.
- **Level:** integration

#### TST-049 — the menu ↔ help cycle works both ways (REQ-008 AC5)

- **Validates:** REQ-008, REQ-009
- **Given:** the menu overlay; **When:** the player activates **How to play**; **Then:** the help overlay appears; **And when** the player activates **Back to menu**; **Then:** the menu returns.
- **Level:** integration

#### TST-050 — the help states the rules it must (REQ-009 AC1)

- **Validates:** REQ-009
- **Components:** `src/play/HelpScreen.tsx`
- **Given:** `<HelpScreen/>` rendered; **When:** its rendered text is read; **Then:** it contains the suit order `♥ < ♦ < ♠ < ♣`, the card values `1–8`, and a statement that a match has **3 rounds** dealing 1, 2 then 3 cards.
- **Level:** integration

#### TST-051 — the help explains the winners with worked examples (REQ-009 AC2)

- **Validates:** REQ-009, REQ-003
- **Given:** `<HelpScreen/>` rendered; **When:** its text is read; **Then:** it explains the trick winner (value first, then suit), the round winner (most tricks) and the match winner (**most rounds → most tricks → draw**), and includes **two worked examples** — a trick example (`7♥ vs 4♣` → 7♥; `5♥ vs 5♣` → 5♣) and the drawn match (`1–1 rounds / 3–3 tricks` → draw). *(Carries the RVW-151/152 checklist items: the full tie-break chain + turn order.)*
- **Level:** integration

#### TST-052 — Back to menu returns from the help (REQ-009 AC3)

- **Validates:** REQ-009
- **Given:** the help overlay; **When:** the player activates **Back to menu**; **Then:** the menu appears.
- **Level:** integration

#### TST-053 — the menu and help are keyboard-operable (REQ-103)

- **Validates:** REQ-103
- **Given:** the menu overlay, then the help overlay; **When:** the player navigates with the keyboard only and activates each control with `Enter`/`Space`; **Then:** every control on each screen is reachable and operable.
- **Level:** integration

#### TST-054 — the overlay is a modal surface with an inert background (REQ-103, DES-010)

- **Validates:** REQ-103
- **Given:** the overlay open over a live match; **When:** the DOM is inspected; **Then:** the overlay is a `role="dialog"` with `aria-modal="true"` and an accessible name, focus is inside it, and the background (the play page) is **`inert`** so a covered control cannot be focused or clicked (RVW-148); **And when** the overlay closes; **Then:** focus returns to the control that opened it (RVW-154).
- **Level:** integration

#### TST-058 — the overlay state does not remount the board (DES-010)

- **Verifies:** DES-010 (DEC-023)
- **Given:** `<App/>` with a match in progress; **When:** the overlay opens and closes; **Then:** `PlayPage` is **not remounted** — the match state (the `useReducer` session) is the same object before and after (the pause/resume contract).
- **Level:** integration

### Policy Tests

#### TST-056 — `npm run typecheck` exits 0 (REQ-104)

- **Validates:** REQ-104
- **Enforces:** the project's static type-check passes on `main` — the check the DELIVER preflight runs (DEC-021).
- **Source:** REQ-104, advisor #4 (the v0.3.0 defect)
- **Tool:** `npm run typecheck`
- **Level:** policy

#### TST-057 — the shipped artefact carries no starter API surface (REQ-105)

- **Validates:** REQ-105
- **Enforces:** no `/api/` or `fetch` reference under `src/`; `server/app.ts` declares **no routes** (no `/api/*`, no `express.json()`); nothing references `server/db` (`server/db.ts` deleted); `src/api.ts` is gone. The express **static host** stays.
- **Source:** REQ-105, RVW-096/147, DEC-024
- **Tool:** the existing static scan (a policy test)
- **Level:** policy

#### TST-059 — the new screens respect the DEC-001 boundary (REQ-007 AC5, DES-012)

- **Validates:** REQ-007, REQ-008, REQ-009
- **Enforces:** `Menu.tsx` / `HelpScreen.tsx` (like the rest of `src/play/`) import game behaviour **only** from `../game` and reimplement no rule — extending TST-034's source set to the new screens.
- **Source:** REQ-007 AC5, DES-012
- **Tool:** the existing import-graph scan (TST-034 widened)
- **Level:** policy

### Integration Tests (server)

#### TST-060 — the static host serves the SPA and refuses the removed API (REQ-105, DES-011)

- **Validates:** REQ-105
- **Component:** `server/index.ts` + `server/app.ts` (express, static-only)
- **Given:** the server app (supertest); **When:** an existing `dist/client` asset is requested; **Then:** it is served with the right `Content-Type`; **And when** a non-`/api` HTML navigation path is requested; **Then:** `index.html` is returned (the SPA fallback); **And when** any `/api/*` path is requested; **Then:** a **404** is returned (the API is provably gone — RVW-146), never `index.html` with 200.
- **Level:** integration

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
| bot role samples | TST-020..023 worked cards | inline in the test |
| fixture deals | deterministic hands for the UI tests (a falsifiable round-2 fixture with the bot holding ≥ 2 cards) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (text pairs; card-border on page bg **and** table surface; selection cue) | `src/theme.ts` |
| **overlay fixtures (sprint 4)** | a match-in-progress session + an idle app for the menu/help tests; the mid-match pause/resume fixture | inline in the test |
| **overlay colour tokens (sprint 4)** | the scrim + dialog-surface pairs for TST-055 | `src/theme.ts` |
| **static-host fixtures (sprint 4)** | a temp `dist/client` (index.html + one asset) for TST-060 | generated in-test |
