---
gse:
  type: test
  sprint: 8
  branch: gse/sprint-08/integration
  carried_from: 7
  traces:
    derives_from: [TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060, TASK-037, TASK-028, TASK-038, TASK-009, TASK-035, TASK-041, TASK-042, TASK-044, TASK-045, TASK-046]
    implements: [REQ-007, REQ-008, REQ-009, REQ-010, REQ-013, REQ-014, REQ-016, REQ-020, REQ-017, REQ-018, REQ-019, REQ-001, REQ-002, REQ-005, REQ-006, REQ-011, REQ-012, REQ-015, REQ-101, REQ-102, REQ-103, REQ-104, REQ-105, REQ-106, REQ-107]
    decided_by: [DEC-018, DEC-032, DEC-033, DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 8

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 7. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two sections carried over sprint to sprint), carried from `docs/sprints/sprint-07/test-strategy.md` (`carried_from: 7`). **No TST definitions are carried** — they stay in the sprint where they were written; the next `/gse:tests` adds the sprint-8 TSTs. TST ids are project-unique and never reused; **TST references use H3 headings** (`### TST-NNN`, not H4 — the sprint-5 format lesson, so the deterministic audit's parser sees the links).

## Test Strategy

- **Domain:** web + api (the online layer adds a **server** tier). The UI is exercised by **Testing Library (jsdom)**; the server by **supertest**.
- **Pyramid target:** Unit ~40% / Integration ~45% / Policy ~15% — the unit tier proves the **rules** (`src/game/` — deck, N-player engine, prediction, points, the **pyramid round sequence**, the bot's card and bid policies), the integration tier proves **wiring, not rules** (the UI ↔ session; the online server seam; the **LLM adapter's fallback**), and the policy tier enforces the **structural rules** (no rule re-implementation in the online layer — TST-085 with a vacuous-scan guard; no network module in `src/` beyond the two listed — TST-057/DEC-032 + `src/game/llm.ts`; the LLM key is never persisted/logged/proxied — TST-089). Browser **E2E stays deferred** (Playwright off — DEC-018).
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), and `server/online/**`. Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, 016, **018, 019**, 101, 102, 103, 104, 105, 106, **107**.
- **Sprint 8 changes:** REQ-007 (trick-result overlay + compact blind pane), REQ-008 (in-match help control), REQ-009 + REQ-010 (the **bid-vs-max indicator** and its help text), REQ-013 (history newest-first/scroll), REQ-014 (seat-coloured points + the **seat-identity invariant**, DES-026), REQ-016 (online view parity), REQ-020 (the blind rule extended to the final round, all opponents' hands). **16 new TSTs (TST-097..TST-112)**; the blind-reveal×online safety is a **policy** test (TST-112, DES-030/DEC-041), and the seat-identity invariant a policy test (TST-105). The pyramid is unchanged (Unit ~40 / Integration ~45 / Policy ~15). The five layout/visibility items the UX pass fixed stay **jsdom-blind** — see the carried gaps (OQ-009 / the served-build smoke).
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018/033).
- **Rationale:** (1) the rules core (rank deck 7..14, N players, bidding + points, the **pyramid rounds** with a per-round reshuffle) is **unit**-tested — the engine is the single source of truth and runs both client- and server-side; (2) the online mode is exercised at the **server seam** (create/join, relay, hold/reconnect, persist, **no hidden state across the wire** — TST-079..087); (3) the sprint-7 surface is covered where it is decidable — the **LLM key handling** (policy, TST-089), the **fallback** (unit, TST-090), the **blind round 1** (TST-091) and the **pyramid math** (unit, TST-092); (4) **policy** tests enforce the structural rules; (5) REQ-103 still covers every screen's controls, and REQ-018 adds the mobile touch-target/opacity targets where decidable in jsdom.
- **Alternative considered:** a **Playwright** browser suite (now that the app has an online mode spanning two clients, plus a browser-direct LLM call and a mobile layout). *Now* — still declined: the online flow is exercised at the server seam with supertest and the UI with jsdom, and Playwright adds CI/lint cost for a course project; **but the sprint-7 review exposed the cost of this deferral** (jsdom enforces no CSP and models no egress, so a served-artefact defect was invisible — see the carried gaps below). *3 months* — if a **served-build smoke** or a browser-level two-client flow is wanted, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + supertest, **plus a proposed served-build smoke** (carried gap).
- **Revisit when:** the online mode needs a browser-level two-client flow; a served-artefact defect (CSP/headers/egress) is found; or a new HIGH quality gap appears.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021) **and** (sprint-7 lesson) **runs the docs checker** and a proposed **served-build smoke**.
- **Carried gaps (from sprint 7 — to close in a later sprint):**
  - **The LLM provider CORS** — the browser-direct call may be blocked by the provider's CORS regardless of the CSP; there is **no test that the call actually succeeds live** (the fallback makes a block silent). Needs a **live verification** or a proxy decision (open-questions.md OQ-007).
  - **The online live verification** — the lobby seats/bots and a **real two-human match** on two browsers are unverified end-to-end (supertest exercises the server seam, not the browser) (open-questions.md OQ-009).
  - **The suite is not the deployment** — jsdom enforces no CSP and models no network egress, so "green" did not prove the deployed app worked (the sprint-7 composition defect). A **served-build smoke** (the built, served, header-bearing artefact) is proposed (sprint-7 compound, Theme C).
  - **The mobile AC1 ("no horizontal scroll") is not automatable in jsdom** (no layout) — kept as a **manual/served check** (RVW-805).

_Review passes (sprint 8): the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (domain `web` is not in the security-sensitive set; sprint complexity 12 < 15; no `--review-strategy`). The **TST-spec review pass** is **skipped** — 16 new TSTs (< 20) and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`. **Note:** the sprint touches security-sensitive surfaces (the blind reveal × the online hidden state; the LLM prompt path) — the design-time security pass already covered them (DES-030/031, DEC-041/042); a forced strategy review remains available._

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader / per-round reshuffle | `tests/` fixtures |
| 1 000-match simulation (2–5 players) | REQ-001 invariants | generated in-test |
| worked trick sequences | trick resolution over 2–5 cards | inline in the test |
| bid sequences | the no-total-hits rule, incl. the r = 1 boundary | inline in the test |
| scoring fixtures | hit/miss + the points tie-break chain | inline in the test |
| bot role samples | worked cards + bids (both policies) | inline in the test |
| **pyramid fixtures** | **sprint 7** — `roundCardCounts` per player count (2/3/4 → 16 rounds; 5 → 12), the peak twice, per-round distinctness | inline in the test |
| **LLM adapter samples** | **sprint 7** — no key / network error / non-2xx / unparsable / out-of-hand → all fall back to `decideCard`; the prompt carries public info only | inline in the test |
| fixture deals (N seats) | deterministic hands for the UI tests (1–5 seats) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (incl. the new controls + the green winner marker + its non-colour cue) | `src/theme.ts` |
| room fixtures + a two-client harness | create/join, relay, hold/reconnect, persist, and the leak check | inline in the online server tests |
| an in-memory store seam | the online tests avoid the real `data/online.db` (a test-only in-memory store) | `server/online/db.ts` seam |

> The sprint-7 TSTs (TST-088..096) live in `docs/sprints/sprint-07/test-strategy.md` and their implementations in `tests/**`. The sprint-8 TSTs (TST-097..112) are defined below.

## Test Definitions — Sprint 8 (TST-097..TST-112)

> Derived from the sprint-8 **changed** REQs (REQ-007/008/009/010/013/014/016/020 — all `**Changed:** sprint 8`) and the sprint-8 DESIGN (DES-024..031). Validation tests (from REQS acceptance criteria) and verification tests (from DESIGN) are labelled; policy tests enforce structural rules. **H3 headings** so the deterministic audit parses the `**Validates:**` links.

### TST-097 — The trick-result overlay shows the played cards, the winner, and the round points

- **Level:** integration (Testing Library / jsdom)
- **Validates:** REQ-007 AC9 — **Traces:** DES-024
- **Given** a fixture where a trick has just resolved, **when** the play page renders, **then** a `role="dialog"` overlay shows the cards played (each tinted by the player's seat colour), the trick winner, and, per player, the round points and tricks taken.

### TST-098 — The overlay round-points column always shows `bonus + tricks = score`

- **Level:** integration
- **Validates:** REQ-007 AC9 — **Traces:** DES-024
- **Given** the trick-result overlay, **when** it renders each player's round points, **then** a hit reads `10 + 2 = 12` and a miss reads `0 + 1 = 1` (the equation is always present, not just the total).

### TST-099 — The overlay dismisses on any click, Continue or Esc, and restores focus

- **Level:** integration
- **Validates:** REQ-007 AC9 — **Traces:** DES-024
- **Given** the overlay is open with focus inside it, **when** the user clicks anywhere (the scrim), activates Continue, or presses Esc, **then** the overlay closes and focus returns to the control that opened it.

### TST-100 — A hand hidden from the viewer is a compact pane, not face-down cards

- **Level:** integration
- **Validates:** REQ-007 AC10 — **Traces:** DES-025
- **Given** a non-blind round, **when** an opponent's (or the viewer's own) hidden hand renders, **then** it is a compact pane showing the seat name, its card count, its bid and its tricks — **no face-down card element** is present.

### TST-101 — The compact pane colours the bid blue and the tricks green (==bid) or red

- **Level:** integration
- **Validates:** REQ-007 AC10 — **Traces:** DES-025
- **Given** a hidden-hand pane with `bid = 2`, **when** tricks taken = 2 the tricks value is green, **when** tricks takens ≠ 2 it is red; the bid value is blue.

### TST-102 — The in-match header offers Menu, How to play and New match; How to play opens the help

- **Level:** integration
- **Validates:** REQ-008 AC8 — **Traces:** DES-029
- **Given** a live match, **when** the play page renders, **then** a **Menu**, a **How to play** and a **New match** control are all present in the same header (same control role, adjacent), and activating **How to play** opens the help overlay (REQ-009).

### TST-103 — The history lists newest-first, shows at most five records, and is scrollable

- **Level:** integration
- **Validates:** REQ-013 AC2 — **Traces:** DES-028
- **Given** a match with more than five finished tricks, **when** the history panel renders, **then** the most recent trick is first, exactly five records are visible, the pane is scrollable, and the full history is retained in the session.

### TST-104 — Points rows are seat-coloured + `(Pn)`-tagged; no winner column; sorted by points

- **Level:** integration
- **Validates:** REQ-014 AC4 — **Traces:** DES-026
- **Given** the points panel mid-match, **when** it renders, **then** each row carries its seat tint **and** a `(Pn)` tag with the seat name (never colour alone), there is **no "winner" column** and no green marker, the rows are sorted by points, and the winner is named only at match end.

### TST-105 — Seat colour and seat tag/name are single-sourced (invariant)

- **Level:** policy (static/component)
- **Validates:** REQ-014 AC4 — **Enforces:** DES-026 (seat-identity invariant)
- **Given** every seat index 1–5, **when** the seat colour and the seat tag/name are produced, **then** both come from the same seat-index mapping (no hard-coded colour↔name pair anywhere).

### TST-106 — The online view renders the same components as the local game (parity)

- **Level:** integration
- **Validates:** REQ-016 AC6 — **Traces:** DES-027
- **Given** an online match projection, **when** the online view renders, **then** it mounts the same view components as the local game — the trick-result overlay, the bidding step, the history panel and the points panel (asserted per component by role/accessible name) — with no reduced "minimal" view.

### TST-107 — In round 1 and the final round the reveal shows all opponents' hands face-up

- **Level:** integration
- **Validates:** REQ-020 AC1 — **Traces:** DES-025
- **Given** round 1 or the final round, **when** bidding renders, **then** **every** opponent's hand is face-up (each in its own seat) and the player's own hand is not shown as cards.

### TST-108 — The blind reveal reverts to the player's own hand for play

- **Level:** integration
- **Validates:** REQ-020 AC1 (window) — **Traces:** DES-025
- **Given** a blind round, **when** bidding ends and play begins, **then** the opponent reveals are gone and the player sees their own hand again (the reveal window is bidding-only).

### TST-109 — `isBlindRound` boundary: true for round 1 and the final round (2M−1) only

- **Level:** unit
- **Validates:** REQ-020 AC4 — **Traces:** DES-025
- **Given** each player count 2–5 and every round index 0..2M−1, **when** `isBlindRound(roundIndex, totalRounds)` is evaluated, **then** it is true only for index 0 and index 2M−1, and false otherwise (the table-driven boundary test).

### TST-110 — The help text explains the bid-vs-max indicator

- **Level:** integration
- **Validates:** REQ-009 AC6 — **Traces:** DES-026
- **Given** the help screen, **when** it renders, **then** its text explains the bid-vs-max indicator: a blue **+** means fewer tricks bid than the round offers, a red **−** means more.

### TST-111 — The bid-vs-max indicator shows blue “+” below r and red “−” above r

- **Level:** unit + integration
- **Validates:** REQ-010 AC7 — **Traces:** DES-026
- **Given** a round with *r* cards, **when** the total bids are below *r*, **then** a blue **“+”** badge with the gap is shown; **when** above *r*, **then** a red **“−”** badge with the gap is shown; the equal case is unreachable (no-total-hits, REQ-010 AC3); the **sign** is the non-colour cue (REQ-103).

### TST-112 — The online blind reveal is a scoped server payload (no hand leaks outside the window)

- **Level:** policy (server)
- **Validates:** REQ-016 AC5, REQ-020 AC1 — **Enforces:** DES-030 (DEC-041)
- **Given** an online room, **when** no blind bidding window is active, **then** each client's projection carries **no** other player's hand; during the blind window the reveal is a scoped payload that is dropped when bidding ends (never persisted).

### TST-113 — Hearts and diamonds render red; the pair keeps ≥4.5:1

- **Level:** component (integration)
- **Validates:** REQ-007, REQ-103
- **Traces:** DES-026
- **Given** a card face rendered anywhere it is drawn — the human hand, the table, a revealed blind hand and the trick-result overlay — **when** the card's suit is **hearts** or **diamonds**, **then** its label renders in the red card colour (`theme.cardColor`); **when** it is **clubs** or **spades**, **then** the dark text colour (`theme.colors.text`); the suit **glyph** is always shown (the non-colour cue — REQ-103, never colour alone), and the red-on-white pair keeps **≥ 4.5:1** (the same pair is also asserted by TST-038).

### TST-114 — the hand is sorted by value and the splitter marks cards that beat the current trick

- **Level:** component (integration)
- **Validates:** REQ-007, REQ-002
- **Given** the human's hand, **when** it renders, **then** its cards are **sorted by value** (rank, then suit) descending — left highest, right lowest, and the hand is **left-aligned** so the split position is stable; **when** the human is **answering** an open trick, **then** a vertical **splitter** separates the cards that **beat the current trick's best card** (left of the line) from those that do **not** (right of the line) — the split predicate is `beatsCurrentTrick` from `src/game/` (the view re-implements no rule, REQ-007 AC6); the splitter is **hidden** when the human **leads** (no current trick) or when **no** card beats, and it is **advisory** — every card stays playable (no follow-suit rule, REQ-002), keyboard order unaffected (REQ-103).

<small>_TST-spec review pass: not auto-triggered (18 new TSTs < 20; no `quality_gap` TST). Force with `--review-specs` if wanted._</small>
