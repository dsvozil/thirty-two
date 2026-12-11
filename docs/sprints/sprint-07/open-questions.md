---
gse:
  type: doc
  sprint: 7
  branch: gse/sprint-07/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [DEC-034, DEC-035]
    decided_by: [DEC-034, DEC-035]
---

# Open Questions — carried to Sprint 8

> **Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode)** at the close of sprint 7 (the final sprint, v0.7.0). These are the questions the close of the backlog leaves open; they are carried into `docs/sprints/sprint-08/`. Structured for the activity-entry scan (spec P6) — each entry carries a `resolves_in` tag and an `impact`.

## OQ-007 — The LLM provider CORS wall (verify or proxy)

- **Question:** the LLM opponent (REQ-019) calls the provider **browser-direct** (`api.openai.com` from `src/game/llm.ts`). The CSP now allows the origin (`connect-src … https://api.openai.com`), but the **provider's own CORS policy** may still block a browser-origin `fetch` **regardless of the CSP**. If it does, the LLM path is inert even with a valid key (the rule-based fallback holds silently). **Verify** a real browser-direct call to the provider, or route it through a **proxy** (which re-opens the key-handling decision, REQ-107).
- **resolves_in:** DESIGN
- **impact:** architectural
- **status:** resolved
- **resolved_at:** "2026-12-11"
- **resolved_in:** DESIGN
- **answer:** "Keep the call **browser-direct** (no proxy). The key stays in the browser, so REQ-107 holds. The provider-CORS risk is recorded: if `api.openai.com` refuses a browser-origin `fetch`, the LLM path is inert and the rule-based fallback (REQ-019 AC1) holds silently. Empirical verification is carried to TESTS (OQ-009). A proxy would require superseding REQ-107 and a security review — not chosen."
- **answered_by:** user
- **confidence:** verified
- **traces:** [REQ-019, REQ-107, DEC-037]
- **raised_at:** sprint 7 (release.md → Known Issues / carried to Sprint 8; the composition defect's tail)

## OQ-008 — The online DB volume / TTL decision

- **Question:** the online match state is stored in a **`node:sqlite`** store (REQ-106, `server/online/db.ts`), but the DB is **ephemeral in the container** (no volume) — rooms vanish on redeploy, and the rejoin window is bounded by an in-process TTL sweep (default 30 min). Decide: **declare a persistent volume** (rooms survive a redeploy) **or accept ephemeral** (rooms are session-scoped by design) — and confirm the TTL/rejoin window is the intended policy.
- **resolves_in:** DESIGN
- **impact:** architectural
- **status:** resolved
- **resolved_at:** "2026-12-11"
- **resolved_in:** DESIGN
- **answer:** "Accept **ephemeral** — rooms are session-scoped by design; no persistent volume is declared; the ~30-min in-process TTL / rejoin window stands as the intended policy (REQ-016 AC3). No new ops/retention surface."
- **answered_by:** user
- **confidence:** verified
- **traces:** [REQ-016, REQ-106, DEC-038]
- **raised_at:** sprint 6 (TASK-040 residue) — carried through sprint 7 (release.md → Known Issues)

## OQ-009 — The online live verification

- **Question:** the online mode (REQ-016) is exercised at the **server seam** (supertest) and the client UI in **jsdom**, but never end-to-end in a real browser: the **lobby seats/bots** selector (TASK-046) and a **real two-human match** on two browsers have not been observed live. Verify the lobby (seat + bot count) and a genuine two-client match in a browser.
- **resolves_in:** TESTS
- **impact:** behavioral
- **status:** resolved (partial)
- **resolved_at:** "2026-12-11"
- **resolved_in:** TESTS
- **answer:** "Served-build half CLOSED at sprint 9 (TASK-074): `tools/smoke-served-build.mjs` builds + serves the real `dist/client` through the production express host and probes 22 checks (200 HTML, the CSP + nosniff/XFO/Referrer-Policy, hashed-asset integrity, the SPA fallback, `/api/*` 404), wired as `npm run smoke:served` + TST-131. Browser half DEFERRED — a real two-client browser match needs Playwright (currently off, `testing.visual.enabled: false`) which requires a browser download unavailable offline; no such check is claimed."
- **answered_by:** agent
- **confidence:** verified
- **traces:** [REQ-016, TASK-074, TST-131]
- **raised_at:** sprint 7 (release.md → Known Issues / carried to Sprint 8)

## OQ-010 — Compact the backlog (TASK-018, deferred)

- **Question:** `backlog.yaml` is large (~1 500 lines); the sprint-7 release notes list **TASK-018** (move delivered TASKs to `backlog-archive.yaml`, keep the active backlog under ~200 lines — spec §13 resilience) as **deferred**. Complete the compaction so the active backlog stays bounded.
- **resolves_in:** PLAN
- **impact:** cosmetic
- **status:** resolved
- **resolved_at:** "2026-12-11"
- **resolved_in:** PLAN
- **answer:** "Accepted-deferred (user decision at the sprint-8 PLAN Gate). The compaction is NOT scheduled as a sprint-8 task; the backlog stays large for now — a deliberate deferral, not an oversight. TASK-018 status reconciled: it is recorded `delivered` in `.gse/backlog.yaml` but the compaction it describes was never executed (no `.gse/backlog-archive.yaml` exists; `backlog.yaml` is ~1,797 lines), so the `release.md` listing it as 'deferred' is the accurate state. A future sprint should either execute the compaction or retire TASK-018 with a superseding note. Recorded so the RVW-843 drift cannot recur silently."
- **answered_by:** user
- **confidence:** verified
- **traces:** [TASK-018]
- **raised_at:** sprint 7 (release.md → Known Issues / carried to Sprint 8); origin TASK-018 / `docs/ideas.md`

> **Note on TASK-018 state.** `release.md` lists TASK-018 as **deferred**, while `.gse/backlog.yaml` records it `status: delivered` — a state/artefact discrepancy of the kind flagged at the sprint-7 review (RVW-843, "the backlog state was never advanced"). Recorded here as carried, per the release notes, so the next `/gse:plan`/`/gse:reqs` reconciles it.
