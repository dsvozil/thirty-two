---
id: LRN-003
artefact_type: learning
title: "Engineering a check, not recording a lesson"
topic: engineering-checks
sprint: 3
status: done
mode: contextual
trigger: contextual
related_activity: /gse:fix
author: agent
created: "2026-12-10"
traces:
  triggered_by: [TASK-005]
  derives_from: [RVW-107, DEC-020, RVW-108, RVW-035]
---

# Engineering A Check — When A Lesson Has To Run

> A short note sparked by sprint 3's single HIGH finding. The story is not about a bug —
> it is about a **lesson that was recorded three times and implemented zero times**, until
> it was turned into a step that *runs* on its own.

## Key Concepts

**A recorded lesson is not a fix.** Every sprint retrospective can produce a sentence like
"before delivery, check that every requirement's reverse links are filled". That sentence
is harmless — and useless — until something *executes* it. Sprint 3 found the same
corrective action in three places:

- the sprint-1 compound (RVW-027/RVW-032 — traceability unsynced),
- the sprint-2 compound (RVW-068 — REQ-006's own reverse links empty),
- the sprint-3 `reqs.md` itself (`reqs.md:235` repeated the reminder),

…and it had still not happened. REQ-007 and REQ-103 shipped with empty `tested_by`
bullets and empty matrix rows, and the carried design contract shipped stale
(RVW-107, the sprint's only HIGH).

**The telling detail: the check already existed.** `config.yaml → review.custom_checks`
already carried the line *"Reverse traces: every REQ's tested_by + matrix row are synced
before DELIVER"*. The rule was written. Nobody had ever **run** it. The defect was not a
missing rule — it was that the methodology had **no difference between a recorded check
and an executed one**.

**The fix: make it run.** DEC-020 turned the recorded rule into an **executed preflight**:
at `/gse:deliver` Step 1 the workflow runs `python3 tools/project-audit.py --check traceability`
plus a reverse-link scan, and **blocks** on any active requirement with an empty reverse
link. A step that runs cannot be forgotten. The `custom_check` line was rewritten to say
"now EXECUTED at /gse:deliver … not just recorded".

**The general rule.** A corrective action is done when it is an **executable step** — a
preflight, a hook, or a test — not when it appears in a retrospective. If a lesson cannot
be expressed as something the machine does on a trigger, it is still an **open** finding.

## How This Applies to Your Project

- **The worked example** is the reverse-trace check: recorded in sprint 1 and 2, executed
  from sprint 3 (DEC-020). It is cheap, read-only, and already partly built
  (`tools/project-audit.py`).
- The project already has the right instinct elsewhere: **TST-018** (framework-free scan),
  **TST-029** (no-network scan), **TST-034** (the play page imports rules only from
  `src/game/`), and the seam policy test (RVW-070) are all "rules that run". The reverse-trace
  preflight is the same idea applied to the *methodology's own process*.
- **Where the instinct is still missing** (sprint 3's residue): the doc count was hand-written
  and drifted again (RVW-117 — "90 tests" vs 94); the UI layer was born unmeasured (RVW-114);
  the falsifiability question is asked of engine tests but not UI tests (RVW-111/112). Each
  should become an executed check, exactly as the reverse-trace rule did.
- **Rule of thumb for future sprints:** when the retrospective says "we must remember to…",
  stop and ask *"what will make this happen without anyone remembering?"* If the answer is
  nothing, the lesson is not yet done.

## Quick Reference Card

| Concept | Summary |
|---------|---------|
| Recorded lesson | A sentence in a retrospective / a `custom_check` line — inert until executed |
| Executed check | A preflight/hook/test that runs on a trigger and can block |
| The sprint-3 case | Reverse-trace rule recorded 3×, executed 0× → HIGH (RVW-107) → DEC-020 |
| The fix | `/gse:deliver` Step 1 runs `project-audit.py --check traceability` + a reverse-link scan, and blocks |
| How to tell them apart | Ask: "what runs this?" If nothing, it is an open finding, not a closed one |
| Project anchor | DEC-020; `config.yaml → review.custom_checks`; `tools/project-audit.py` |
| When to reach for it | Every "we must remember to…" item in a compound or a review |
