---
gse:
  type: learning
  id: LRN-009
  sprint: 7
  status: done
  topic: "Verify the integration, not the parts — and the served build, not the suite"
  created: "2026-12-11"
  updated: "2026-12-11"
  language: en
  traces:
    derives_from: [RVW-800, RVW-820, DEC-035]
---

# LRN-009 — Verify the integration, not the parts

**Origin:** Sprint 7's final review. The sprint was produced by **two parallel streams**. Stream A
(TASK-031) added a **Content-Security-Policy**; stream B (TASK-009) added an **LLM opponent** that
`fetch`es the provider **directly from the browser**. Each change was correct in isolation. **Together
they broke a Must requirement** (REQ-019 AC2): the CSP's `connect-src 'self'` refuses the cross-origin
call, the adapter silently falls back to the rule-based bot, and **the LLM opponent is dead in the
deployed app** — while **every test stays green**, because **jsdom enforces no CSP**.

## The two rules

> **1. Verify the integration, not the parts.** Two correct changes can compose into a broken whole.
> A CSP and a browser-direct `fetch` are individually fine and jointly fatal. The unit of *verification*
> must match the unit of *integration*.

> **2. Verify the served build, not the suite.** "302 tests green" measures the code under a test
> harness (jsdom: no CSP, no network egress, no layout). It is **not** evidence that the **served
> artefact** works. A green suite and a working deployment are different claims.

## Why it matters

A suite that passes while production is broken is the **false-assurance failure** the project keeps
hitting — now on the largest surface yet (the deployed whole). The sprint's own mobile test has the same
shape: it asserts **structure** (the stylesheet contains a breakpoint) because **jsdom computes no
layout** — it cannot prove "no horizontal scroll" any more than jsdom can prove "the CSP allows the call".

## How to apply

- **Enumerate the interactions at review time.** For each new cross-cutting change (a header, an egress,
  a router, an auth boundary), ask *what else in this sprint does it touch?* — and verify the pair.
- **Make a served-build smoke part of DELIVER/deploy.** Probe the **live** artefact: the version, the key
  endpoints (`/`, the API, a 4xx path), and the **security headers** — the sprint-7 deploy did exactly
  this and confirmed the CSP fix in production (the check the suite could not make).
- **Know the harness's blind spots.** jsdom: no CSP, no layout, no real network. Treat anything in those
  blind spots as **unverified**, and say so (the mobile AC1, the LLM egress).
- **Parallel streams need a composition + merge-integrity step** before DELIVER (DEC-035).

## Carried forward

- `config.yaml → review.custom_checks` gains: *cross-feature composition (a security header vs an egress;
  a CSP vs a fetch is verified together)* and *verify the served build (the live version + endpoints +
  headers), not just the suite*.
- **Sprint 8** carries the open questions: the LLM provider **CORS** (LRN-009's unresolved half), the DB
  volume/TTL, and the online live verification.
