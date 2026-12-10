---
gse:
  type: test
  sprint: 3
  branch: gse/sprint-03/integration
  carried_from: 2
  traces:
    derives_from: [TASK-005, TASK-017]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    decided_by: [DEC-017, DEC-018]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 3

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Seeded by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/test-strategy.md` (`carried_from: 2`): Test Strategy + Test Data only. `/gse:tests --strategy` (sprint 3) set `status: draft` and added the TST-030..045 definitions for the play page (REQ-007, REQ-103) and the interactive session (DES-005)._

## Test Strategy

- **Domain:** web
- **Pyramid target (sprint 3):** Unit ~45% / Integration (UI + engine) ~35% / Policy ~10% / Visual (manual) ~5% — the carried **unit-heavy** shape (≈96% in sprints 1–2, pure engine) deliberately shifts this sprint as the **first UI layer** arrives. Browser **E2E stays deferred** (Playwright off — `testing.visual.enabled: false`, DEC-018); the UI is exercised by **Testing Library (jsdom) component tests**, classified as integration.
- **Coverage target:** ≥ 60% lines (config `testing.coverage.minimum`), scoped to `src/game/**` **plus the new `src/game/session.ts`** (REQ-102); the UI modules (`src/App.tsx`, `src/theme.ts`, the page components) are covered by their component tests this sprint without a hard floor. Every **must**-priority REQ (REQ-001..007, 101, 102, 103) has at least one passing test.
- **Framework:** Vitest + **@testing-library/react** (jsdom) — both already dev-dependencies (DEC-018; **no new dependency**).
- **Rationale:** (1) sprint 3 is the **first UI sprint**, so the pyramid gains an integration layer (the page wired to the pure `src/game/` engine and the new `session.ts` state machine, DES-005); (2) the engine and bot remain unit-tested underneath — the UI layer proves **wiring, not rules** (REQ-007 AC5); (3) REQ-103 (WCAG 2.1 AA, **Must**) is verified by an in-repo contrast unit test and keyboard tests, and the one thing jsdom cannot see — **focus visibility** — is recorded as a **manual** check (DES-006); (4) an import-graph **policy** test (REQ-007 AC5) and the TST-018 boundary scan keep the framework-free boundary enforced structurally. The random rules stay tested through the injected seedable RNG (DEC-002).
- **Alternative considered:** require **browser E2E (Playwright)** as the primary UI proof. *Now* — deferred (zero-new-technology + budget, DEC-018); the UI is proven by jsdom component tests against the real engine, enough for a single-screen game. *3 months* — if the UI grows (menu, help, settings — TASK-020/021), a Playwright smoke suite becomes worth the dependency. *1 year* — a browser suite would be the regression net, at a maintenance cost. Chosen instead: Testing Library component tests now; Playwright revisited when the UI grows.
- **Revisit when:** the UI gains a second screen (menu/help) or is deployed for real (TASK-006); a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`). When CI is added: unit + policy on every push; integration on demand.

_Review passes: the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger fires (domain `web`, sprint budget 4 < 15, no `--review-strategy`). The **TST-spec review pass** is **skipped** — 16 TSTs < 20 and no `quality_gap` TST. Both can be forced later with `--review-strategy` / `--review-specs`._

## Test Definitions

_Sprint 3 TSTs (TST-030..045). Sprint 1 TSTs (001..019) and sprint 2 (020..029) stay in their sprints._

### Unit Tests

#### TST-038 — declared colour tokens meet the WCAG contrast thresholds

- **Validates:** REQ-103
- **Component:** `src/theme.ts` (the declared colour tokens, DES-009)
- **Given:** the declared token pairs — body text on background, **card border on the page background _and_ on the table surface**, selection cue ring, bot-card pattern — **and the composed/rendered pairs the components apply** (the empty-table `—` placeholder and the disabled-hand label, read from the components' exported style helpers); **When:** the WCAG relative-luminance ratio is computed for each pair; **Then:** every text pair is ≥ 4.5:1 and every non-text pair is ≥ 3:1 **against its actual adjacent surface** (the card-border-on-table-surface pair guards RVW-101: `#949494` on `#f4f4f5` = 2.76:1 fails, so the token is darkened).
- **Level:** unit

#### TST-041 — session: `startMatch` deals the round and draws a leader

- **Verifies:** DES-005 (DEC-017)
- **Component:** `src/game/session.ts`
- **Given:** a seeded RNG; **When:** `startMatch` runs; **Then:** `round = 1`, each hand has exactly *r* = 1 card, a first leader is drawn (REQ-005), `phase` matches the leader's side, and the returned `MatchSession` is a fresh immutable value (mutating it does not change a re-read).
- **Level:** unit

#### TST-042 — session: a play resolves the trick and advances the phase

- **Verifies:** DES-005
- **Component:** `src/game/session.ts`
- **Given:** a session mid-trick (leader played); **When:** the acting side plays (`playerPlay` or `botStep`) — the bot through `decideCard`; **Then:** `resolveTrick` names the winner, the trick is recorded, and the phase advances (the trick winner leads the next, `nextLeader`).
- **Level:** unit

#### TST-043 — session: round and match roll-up

- **Verifies:** DES-005, REQ-003, REQ-007 AC4
- **Component:** `src/game/session.ts`
- **Given:** a full round (all *r* tricks played); **When:** the last trick resolves; **Then:** `scoreRound` gives the round winner and the next round is dealt with the **alternating** first leader (REQ-005 AC2); **Given** all three rounds; **Then:** `phase = 'matchOver'` and `result = scoreMatch(...)`, including the drawn case (the REQ-003 AC3 1–1 / 3–3 example).
- **Level:** unit

#### TST-044 — session boundary: out-of-phase or card-not-in-hand throws `RuleError`

- **Verifies:** DES-005; RVW-071 boundary convention
- **Component:** `src/game/session.ts`
- **Given:** a session where it is **not** the calling side's turn, or a card **not in** the calling hand; **When:** `playerPlay` / `botStep` is called; **Then:** a typed `RuleError` is thrown **and the session is unchanged** (fail-closed — no silent wrong state).
- **Level:** unit

### Integration Tests (UI + engine, Testing Library / jsdom)

#### TST-030 — initial render: hand, face-down bot hand, whose turn (REQ-007 AC1)

- **Validates:** REQ-007
- **Components:** the play page over `session.ts`
- **Given:** the page renders a deal (fixture); **When:** the match starts; **Then:** the player's hand shows as playable cards, the bot's hand shows exactly *r* **face-down** cards, and a single `role="status"` region names whose turn it is (the leader) — e.g. `You lead`.
- **Level:** integration

#### TST-031 — the player leads and the bot answers (REQ-007 AC2)

- **Validates:** REQ-007
- **Components:** the play page + `session.ts` + `bot.ts`
- **Given:** a fixture deal where the player leads and the **bot holds ≥ 2 cards** (e.g. round 2: player `[8♥, 1♦]` plays `8♥`; bot `[3♥, 5♣]` — neither beats 8, so `decideCard` must **choose** its lowest, `3♥`); **When:** the player plays; **Then:** the played card appears on the table, the **bot answers with the card `decideCard` returns** and the **non-chosen card never appears** (the fixture is falsifiable — RVW-111), a `role="status"` result line matching `^\d+[HDSC] beats \d+[HDSC]` reads `8♥ beats 3♥ — you take the trick`, and the `Tricks` cell for the winner increments by exactly 1.
- **Level:** integration

#### TST-032 — the bot leads and the player answers; the hand is guarded until then (REQ-007 AC3)

- **Validates:** REQ-007
- **Given:** the bot leads; **When:** the bot has played; **Then:** the player sees the bot's played card and the hand becomes interactive; **And given** the bot has **not yet** led; **Then:** the player's cards are non-interactive (not focusable, not clickable) — sequential play (REQ-002).
- **Level:** integration

#### TST-033 — match end and `New match` (REQ-007 AC4)

- **Validates:** REQ-007
- **Given:** the match has ended (the fixture drawn match 1–1 rounds / 3–3 tricks, REQ-003 AC3); **When:** it finishes; **Then:** the `role="status"` summary shows the result (`Draw`) with rounds and tricks; **And when** the player activates `New match`; **Then:** a fresh match starts from a new shuffle with a newly drawn first leader (REQ-005).
- **Level:** integration

#### TST-035 — the bot's hand exposes no card id (REQ-007 AC6)

- **Validates:** REQ-007
- **Given:** a rendered match; **When:** the DOM and every accessible name are inspected; **Then:** no bot card **value or suit id** appears anywhere (only the card **count**) — the bot relies on public information (REQ-006 AC3).
- **Level:** integration

#### TST-036 — the hand and controls are keyboard-reachable (REQ-007 AC7 / REQ-103)

- **Validates:** REQ-007
- **Given:** the page rendered; **When:** the user navigates with the keyboard only (tab order through `New match` and the hand); **Then:** every interactive control is reachable (focusable). Operability (the activation handler) is TST-037; the real `Enter`/`Space` check is the TST-039 manual list (RVW-112).
- **Level:** integration

#### TST-037 — the play action's activation handler (regression) (REQ-103)

- **Validates:** REQ-103
- **Given:** a focused hand card; **When:** its activation is dispatched (the deliberate two-step select-then-play); **Then:** the play handler fires — the activation wiring, distinct from reachability (TST-036).
- **Note (RVW-112):** jsdom runs no default actions and the suite adds **no** keyboard-event dependency (DEC-018), so this proves the **click/activation handler**, not a real `Enter`/`Space`. The genuine keyboard check is the **TST-039 manual checklist** (below).
- **Level:** integration

#### TST-040 — game state is not conveyed by colour alone (REQ-103, WCAG 1.4.1)

- **Validates:** REQ-103
- **Given:** a rendered match in each state (whose turn, the result, the selected card); **When:** the page is inspected; **Then:** every state is expressed by text/label/attribute (the `role="status"` text, `aria-pressed`), not by colour alone.
- **Level:** integration

### Policy Tests

#### TST-034 — the play page imports game behaviour only from `src/game/` (REQ-007 AC5)

- **Validates:** REQ-007
- **Enforces:** the play-page modules (the page, `src/theme.ts`, the UI components) import game behaviour **only** from `src/game/` and contain no local `compareCards` / `resolveTrick` / `decideCard` reimplementation (DEC-001/DES-001).
- **Source:** REQ-007 AC5, DEC-001
- **Tool:** the existing framework-free static import-graph scan (extends TST-018)
- **Level:** policy

#### TST-045 — the play page performs no network call and uses no raw HTML injection (RVW-099)

- **Validates:** REQ-101
- **Enforces:** the play page references no `fetch`/`XMLHttpRequest`/WebSocket and no `dangerouslySetInnerHTML` (offline in-browser game; reinforces REQ-101 and the RVW-099 invariants).
- **Source:** REQ-101, RVW-099
- **Tool:** the existing static scan
- **Level:** policy

### Visual / Manual

#### TST-039 — focus **visibility** (manual checklist) (REQ-103, WCAG 2.4.7)

- **Validates:** REQ-103
- **Given:** the page in a browser; **When:** the player tabs through the controls and activates a card with `Enter`/`Space`; **Then:** a visible focus indicator is present on each focused control **and** `Enter`/`Space` plays the card — **checked manually** because jsdom does not compute CSS and the suite adds no keyboard-event dependency (DES-006/DEC-018, RVW-112); the automated suite asserts keyboard **reachability** (TST-036) and the activation **handler** (TST-037) only.
- **Level:** visual (manual — recorded, not automated)

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation | TST-004 invariants | generated in-test |
| worked trick sequences | TST-011 scoring example | inline in the test |
| shuffle-uniformity buckets | TST-004c χ² goodness-of-fit | generated in-test (32 000 seeded shuffles) |
| bot role samples | TST-020..023 worked cards | inline in the test |
| **fixture deals (sprint 3)** | deterministic hands for the UI tests (e.g. player `[7♥, 2♣]`, bot cannot beat 7) | inline in the test |
| **seeded session RNG (sprint 3)** | deterministic `startMatch` deals and leaders | inline in the test |
| **declared colour-token pairs (sprint 3)** | the REQ-103 contrast test (text pairs; card-border on page bg **and** table surface; focus ring) | `src/theme.ts` |
