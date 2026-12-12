---
gse:
  type: alignment
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    decided_by: []
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Alignment — Sprint 2

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-03/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 8 (REQ-001, 002, 003, 004, 005, 006, 101, 102) |
| REQs added this sprint           | 1 (REQ-006 — bot-opponent) |
| REQs changed this sprint         | 1 (REQ-006 — within-sprint amendments: AC7 added at FIX (RVW-076), REQ-101's metric extended to the bot decision (RVW-075), the `tested_by`/matrix reverse links synced (RVW-068); the `**Changed:**` bullet stays `—` because REQ-006 was created and amended within the same sprint) |
| REQs retired this sprint         | 0 |
| TSTs added this sprint           | 10 (TST-020…029) |

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — REQ-006 already carries the `bot-opponent` slug (`game-setup`, `trick-resolution`, `scoring`, `documentation`, `turn-order`, `bot-opponent`, `game-rules`).

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability --json`). Command run: `python3 "$(cat .gse/registry)/tools/project-audit.py" --check traceability --json`. The command exited non-zero (exit 1) with one MEDIUM finding; its raw output is reproduced verbatim below._

```json
{
  "audit_version": "0.2.0",
  "timestamp": "2026-12-10T13:32:04.674251+00:00",
  "project_root": "/home/student/ai4se/miniproject",
  "phase": "Phase 1 deterministic (checks 1-16)",
  "checks": [
    "traceability"
  ],
  "findings": [
    {
      "id": "AUD-001",
      "severity": "MEDIUM",
      "category": "traceability",
      "title": "Must REQ without TST: REQ-102",
      "detail": "REQ-102 (priority Must, status approved) in docs/sprints/sprint-03/reqs.md is not validated by any TST in docs/sprints/ or docs/archive/ (per spec §P6 — Traceability).",
      "evidence": "no **Validates:** / **Implements:** / frontmatter validates: link to REQ-102",
      "recommendation": "Add a TST with **Validates:** REQ-102 via /gse:tests, or lower its priority.",
      "auto_fixable": false,
      "fix_command": null
    }
  ]
}
```

| Severity | Finding | IDs |
|----------|---------|-----|
| MEDIUM | Must REQ without TST (no `**Validates:**`/`**Implements:**` link to REQ-102; it is a meta-requirement satisfied by the coverage report + TST-001..018) | REQ-102 ↔ (none) |

_Interpretation (P15 — High confidence):_ REQ-102 is the maintainability **meta** requirement ("every rule is covered by an automated test"), and no single TST `**Validates:**` it — the check therefore flags it. This is **the same finding as sprint 1's alignment** (sprint-1 Theme D territory): the meta-REQ is structurally link-less, not a lost trace. It is not a regression; it is the expected shape of a meta-REQ. Recommendation unchanged: add a policy/meta check with `**Validates:** REQ-102`, or record the meta-link explicitly at the next `/gse:tests`.

_One-directional traceability (sprint 2's RVW-068, fixed at FIX):_ REQ-006's own `**tested_by**` bullet and its Traceability-Matrix row were empty while `design.md`/DES-004 and TST-020..029 all linked *to* REQ-006. FIX synced them (commit `aa6b501`), so the matrix is now bidirectional for every REQ.

_Known stale trace carried into `sprint-03/reqs.md` (flagged, P15 — High confidence):_ REQ-102's `**tested_by**` bullet and matrix cell cite **98.48 % lines** — that is the **sprint-1** close figure. Sprint 2 closed at **98.69 % lines** (`TCP-002`). The stale figure is carried verbatim by consolidation (it is an approved artefact of sprint 2, and a reqs edit belongs to `/gse:reqs`); the next `/gse:reqs` should refresh it. This is exactly the sprint's recurring theme — *artefacts lagging the code* — appearing inside the traceability layer itself.

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md, one line each._

- **Architecture Overview** — the bot is now delivered and described as a **peer inside `src/game/`**, not a separate future component (DEC-013; reconciled at FIX, RVW-072 — DEC-012 had patched only the diagram labels, not this prose: the sprint-1 "partial design amendment" lesson RECURRED).
- **Component Diagram** — Bot no longer drawn as an external `BOT --> RE` component; the "engine core never imports the bot policy" one-way rule is now **enforced by a policy test** (added at FIX, RVW-070), not a comment.
- **Interface Contracts** — added `meanValue` and `decideCard`; `meanValue` now throws `RuleError` on empty (RVW-071); `playRound`/`playMatch` (sprint-1 FIX) remain.
- **Data Model** — added the `BotInput` row (`{ hand, unseen, playedCard? }`, `playedCard` absent ⇒ the bot leads); `hand` made `readonly` (RVW-077).
- **Shared State** — no change ("No shared state identified").
- **Technology Choices** — the seam policy test and the extended TST-029 network/model scan (now recursive and `https`-aware, RVW-082/083) recorded; coverage floor tooling unchanged.

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID | Question | From file |
|-------|----------|-----------|
| (none) | — | — |

_All intent open questions are resolved: OQ-001 (PLAN), OQ-002 (REQS), OQ-003 (DESIGN — deferred by the user to the TASK-009 sprint). No `status: pending` entries remain. The two behavioural questions raised during sprint-2 FIX (RVW-073 "is the comparison strictly greater?" and RVW-074 "is the leading rule the intended strategy?") were answered by the user in-session (both **kept**), but were **not** recorded as structured OQ- entries — see the compound's Axe 2 Theme B._

## REQ id guard

No REQ id lost: OK

_(The traceability check returned no HIGH "REQ id lost" finding — all 8 REQ ids present in sprint 2 are carried into `docs/sprints/sprint-03/reqs.md`. The one MEDIUM finding — REQ-102 without a `**Validates:**` TST — is a meta-REQ link observation, not a lost id; no override DEC- is required.)_
