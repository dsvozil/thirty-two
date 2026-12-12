---
gse:
  type: test
  sprint: 9
  branch: gse/sprint-09/integration
  carried_from: 8
  traces:
    derives_from: [PLN-009, TASK-065]
    implements: [REQ-021, REQ-108]
    decided_by: [DEC-045, DEC-046]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 9

> **SEEDED FILE** — written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode) at the close of sprint 8. It holds the **`## Test Strategy` and `## Test Data` sections only** (the two sections carried over sprint to sprint), carried from `docs/sprints/sprint-08/test-strategy.md` (`carried_from: 8`). **No TST definitions are carried** — they stay in the sprint where they were written; **Sprint 9 ran `/gse:tests`**: it added TST-115..TST-125 (the "Leave a like" feature + the public-endpoint security). TST ids are project-unique and never reused; **TST references use H3 headings** (`### TST-NNN`, not H4 — the sprint-5 format lesson, so the deterministic audit's parser sees the links). The sprint-8 TSTs (TST-097..TST-114) live in `docs/sprints/sprint-08/test-strategy.md`.

## Test Strategy

- **Domain:** web + api (the online layer adds a **server** tier). The UI is exercised by **Testing Library (jsdom)**; the server by **supertest**.
- **Pyramid target:** Unit ~40% / Integration ~45% / Policy ~15% — the unit tier proves the **rules** (`src/game/` — deck, N-player engine, prediction, points, the **pyramid round sequence**, the bot's card and bid policies), the integration tier proves **wiring, not rules** (the UI ↔ session; the online server seam; the **LLM adapter's fallback**), and the policy tier enforces the **structural rules** (no rule re-implementation in the online layer — TST-085 with a vacuous-scan guard; no network module in `src/` beyond the two listed — TST-057/DEC-032 + `src/game/llm.ts`; the LLM key is never persisted/logged/proxied — TST-089). Browser **E2E stays deferred** (Playwright off — DEC-018).
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102), `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114), and `server/online/**`. Every **must**-priority REQ has at least one passing test — REQ-001/002/005/006/007/008/010/011/012, 016, **018, 019**, 101, 102, 103, 104, 105, 106, **107**.
- **Sprint 8 changes:** REQ-007 (trick-result overlay + compact blind pane), REQ-008 (in-match help control), REQ-009 + REQ-010 (the **bid-vs-max indicator** and its help text), REQ-013 (history newest-first/scroll), REQ-014 (seat-coloured points + the **seat-identity invariant**, DES-026), REQ-016 (online view parity), REQ-020 (the blind rule extended to the final round, all opponents' hands). **18 new TSTs (TST-097..TST-114)**; the blind-reveal×online safety is a **policy** test (TST-112, DES-030/DEC-041), and the seat-identity invariant a policy test (TST-105). The pyramid is unchanged (Unit ~40 / Integration ~45 / Policy ~15). The five layout/visibility items the UX pass fixed stay **jsdom-blind** — see the carried gaps (OQ-009 / the served-build smoke).
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018/033).
- **Rationale:** (1) the rules core (rank deck 7..14, N players, bidding + points, the **pyramid rounds** with a per-round reshuffle) is **unit**-tested — the engine is the single source of truth and runs both client- and server-side; (2) the online mode is exercised at the **server seam** (create/join, relay, hold/reconnect, persist, **no hidden state across the wire** — TST-079..087); (3) the sprint-7 surface is covered where it is decidable — the **LLM key handling** (policy, TST-089), the **fallback** (unit, TST-090), the **blind round 1** (TST-091) and the **pyramid math** (unit, TST-092); (4) **policy** tests enforce the structural rules; (5) REQ-103 still covers every screen's controls, and REQ-018 adds the mobile touch-target/opacity targets where decidable in jsdom.
- **Alternative considered:** a **Playwright** browser suite (now that the app has an online mode spanning two clients, plus a browser-direct LLM call and a mobile layout). *Now* — still declined: the online flow is exercised at the server seam with supertest and the UI with jsdom, and Playwright adds CI/lint cost for a course project; **but the sprint-7 review exposed the cost of this deferral** (jsdom enforces no CSP and models no egress, so a served-artefact defect was invisible — see the carried gaps below). *3 months* — if a **served-build smoke** or a browser-level two-client flow is wanted, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library + supertest, **plus a proposed served-build smoke** (carried gap).
- **Revisit when:** the online mode needs a browser-level two-client flow; a served-artefact defect (CSP/headers/egress) is found; or a new HIGH quality gap appears.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021) **and** (sprint-7 lesson) **runs the docs checker** and a proposed **served-build smoke**.
- **Carried gaps (from sprint 7 — to close in a later sprint):**
  - **The LLM provider CORS** — the browser-direct call may be blocked by the provider's CORS regardless of the CSP; there is **no test that the call actually succeeds live** (the fallback makes a block silent). Needs a **live verification** or a proxy decision (open-questions.md OQ-007).
  - **The online live verification** — the lobby seats/bots and a **real two-human match** on two browsers are unverified end-to-end (supertest exercises the server seam, not the browser) (open-questions.md OQ-009). **TASK-074 (sprint 9): PARTIALLY RESOLVED** — the served-build smoke (TST-131, `npm run smoke:served`) closes the served-artefact half (HTTP 200 + the CSP/security headers + the SPA fallback + the asset integrity + the `/api` 404); the **browser two-client step stays deferred** (Playwright off — DEC-018).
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


## Test Definitions — Sprint 9 (TST-115..TST-125)

> Derived from the sprint-9 REQs (REQ-021, REQ-108) and DESIGN (DES-035/036). Validation = from REQS ACs; verification = from DESIGN; policy = structural. **H3 headings** for the deterministic audit parser.

### TST-115 — The entry menu offers "Leave a like"; it opens the overlay (REQ-021 AC1)

- **Level:** integration (Testing Library / jsdom)
- **Validates:** REQ-021 AC1
- **Given** the entry menu, **when** it renders, **then** a control accessible-named "Leave a like" is present and activating it opens the likes overlay with a Name field, a 1/2/3 hearts control and a Send control; it is absent from the in-match pause overlay.

### TST-116 — Send stores {name, hearts, date}; nothing is stored before Send (REQ-021 AC2)

- **Level:** integration (client) + server
- **Validates:** REQ-021 AC2
- **Given** the overlay, **when** no Send has occurred, **then** no entry exists server-side; **when** Send is activated, **then** the server stores `{ name, hearts, date }` (the `date` is server-set, ISO-8601 UTC) and the overlay shows a `role="status"` confirmation.

### TST-117 — The overlay shows the last 10 (newest first); the server keeps ≤ 60 (REQ-021 AC3)

- **Level:** integration + unit
- **Validates:** REQ-021 AC3
- **Given** more than 60 stored likes, **when** the overlay renders, **then** it shows the last **10** newest-first; the store holds **at most 60** (the oldest dropped on write).

### TST-118 — Validation is server-authoritative: bad payloads → 400, nothing stored (REQ-021 AC4 / REQ-108)

- **Level:** integration (server)
- **Validates:** REQ-021 AC4, REQ-108
- **Given** a POST with an empty/whitespace name, a name > 40 chars, non-integer hearts, or hearts ∉ {1,2,3}, **when** it is sent, **then** it is rejected with **HTTP 400** and a machine-readable reason, and nothing is stored.

### TST-119 — The overlay is keyboard-operable and the hearts rating is not colour-only (REQ-021 AC5 / REQ-103)

- **Level:** integration (jsdom)
- **Validates:** REQ-021 AC5, REQ-103
- **Given** the overlay, **when** the player uses only the keyboard, **then** every control (Name, the hearts control, Send) is reachable and operable, and the heart count is conveyed as text (not colour alone).

### TST-120 — An oversized request body is rejected with 413 (REQ-108)

- **Level:** integration (server)
- **Validates:** REQ-108
- **Given** a POST body larger than 4 KB, **when** it is sent, **then** the response is **HTTP 413** and nothing is stored.

### TST-121 — The write path is rate-limited per IP; distinct XFF values are independent (REQ-108 / RVW-962)

- **Level:** integration (server)
- **Validates:** REQ-108
- **Given** `app.set("trust proxy", 1)`, **when** more than 5 writes arrive from one IP in a minute, **then** the 6th is **HTTP 429** and nothing more is stored; **when** two requests carry **distinct `X-Forwarded-For`** values, **then** they get **independent** buckets.

### TST-122 — Stored text is rendered as text, never HTML (REQ-108, no stored XSS)

- **Level:** integration (client)
- **Validates:** REQ-108
- **Given** a stored name containing `<script>alert(1)</script>`, **when** the overlay lists it, **then** it appears as literal text (no element is created; no `innerHTML` path).

### TST-123 — The store keeps ≤ 60, writes atomically, and fails closed (DES-035)

- **Level:** unit + policy
- **Validates:** REQ-021 AC3, REQ-108
- **Given** a missing, truncated or corrupt `LIKES_FILE`, **when** `readLikes()` runs, **then** it returns `[]` (no throw, no re-initialisation); writing serialises with `JSON.stringify` to a same-directory temp then renames; a boot does **not** truncate an existing file.

### TST-124 — A cross-site POST is rejected (same-origin guard, DES-036)

- **Level:** integration (server)
- **Validates:** REQ-108
- **Given** a POST whose `Origin`/`Sec-Fetch-Site` is cross-site, **when** it is sent, **then** the response is **HTTP 403** and nothing is stored.

### TST-125 — `src/likes/client.ts` is a listed network module (policy, REQ-105)

- **Level:** policy
- **Validates:** REQ-105
- **Given** the policy scan's network-free allow-list, **when** it runs, **then** it includes `src/likes/client.ts` (alongside `src/online/client.ts` and `src/game/llm.ts`) and flags any other `src/` network module.

<small>_TST-spec review pass: not auto-triggered (11 new TSTs < 20; no `quality_gap` TST). The **strategy review pass** fires this sprint — the domain is `web` but the sprint touches a **public write endpoint**; force with `--review-strategy` if wanted (recorded in the strategy review-pass line)._</small>

## Test Definitions — Sprint 9, TASK-074 (deferred UI acceptance + parity + OQ-009)

> The sprint-9 UI tasks (TASK-071 lean status, TASK-072 history seat colours, TASK-073 points leaderboard, TASK-075 human hand pane) shipped with tests OMITTED (DEC-047 — the user directive "do not do tests until 074"). TASK-074 is the SINGLE test home for sprint 9: the deferred acceptance tests land here, alongside the online-parity extension and the served-build smoke. Collected in `tests/play/{lean-status,history-seat-colours,points-leaderboard,human-hand-pane}.test.tsx`, `tests/online/online-parity.test.tsx` and `tests/served-build-smoke.test.ts`. **H3 headings** for the deterministic audit parser.

### TST-126 — The lean match status region: `Round N of M` shown, turn/bid/result sr-only (REQ-007, REQ-103)

- **Level:** unit + integration (Testing Library / jsdom)
- **Validates:** REQ-007, REQ-103
- **Given** the status region, **when** it renders, **then** `Round N of M` (and the match-end summary) are SHOWN, while the turn / bid / trick-result lines are in the DOM but clipped `sr-only` (never `display:none`) so the single `role="status"` live region still announces them; the trick-result line's suit glyph stays coloured.

### TST-127 — History seat colours: every name in its seat colour, the winner emphasised (REQ-013, REQ-103)

- **Level:** unit + integration (Testing Library / jsdom)
- **Validates:** REQ-013, REQ-103
- **Given** a trick-history line, **when** it renders, **then** each player's name is a `.seat-name` span carrying `data-seat` + `data-seat-color` (the text-safe seat colour from ONE seat index, DES-026), the trick winner is bold (`data-winner`), the name stays visible (never colour alone) and the suit glyphs stay red.

### TST-128 — The points panel is a lean leaderboard: Seat + Points only (REQ-014, REQ-103)

- **Level:** unit + integration (Testing Library / jsdom)
- **Validates:** REQ-014, REQ-103
- **Given** the points panel, **when** it renders, **then** its columns are exactly `["Player","Points"]` (no Bid/Result/Tricks, no removed `data-bid`/`data-status`/`data-pane` seams), each row is the seat identity (colour + `(Pn)` tag + name from ONE index), rows are sorted by points (winner first), and the winner is named only at match end.

### TST-129 — The human's bid + tricks show in the HAND panel, and only there (REQ-007, REQ-010, REQ-011, REQ-103)

- **Level:** unit + integration (Testing Library / jsdom)
- **Validates:** REQ-007, REQ-010, REQ-011, REQ-103
- **Given** the human's hand, **when** it renders with a status pane, **then** the pane shows the human's seat identity + live bid (blue, `colors.bid`) + tricks (green on a hit, red on a miss, neutral while unscored — never the +10 bonus), and the points panel does NOT repeat the human's bid/tricks.

### TST-130 — Online parity includes the sprint-9 UI and the shared hand (REQ-016 AC6)

- **Level:** integration (Testing Library / jsdom)
- **Validates:** REQ-016
- **Given** an online match, **when** it renders, **then** it mounts the SAME components/roles as the local game INCLUDING the sprint-9 changes — the SHARED `PlayerHand` (the hand is no longer inline) with the human's seat pane + the sorted hand + the "beats the trick" splitter, the lean status region, the lean leaderboard, the seat-coloured history and the sumup overlay's Bid + Status columns — and a dual render shows the same `role`/accessible-name set locally and online.

### TST-131 — The served build passes the smoke (OQ-009, REQ-016 AC6)

- **Level:** policy / integration (node — builds + serves `dist/client`, no browser)
- **Validates:** REQ-016
- **Given** the built app, **when** `tools/smoke-served-build.mjs` serves it via the production express host, **then** `/` answers 200 HTML, the CSP + security headers are present, the referenced hashed JS asset is served (immutable), the SPA fallback works and `/api/*` 404s; wired as `npm run smoke:served`. **SCOPE:** the live browser two-client match is NOT run (Playwright off, DEC-018) — **OQ-009 is partially resolved** (served-build half closed; browser half deferred with the reason recorded).
