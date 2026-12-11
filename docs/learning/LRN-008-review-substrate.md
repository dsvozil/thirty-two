---
gse:
  type: learning
  id: LRN-008
  sprint: 6
  status: done
  topic: "The review substrate — a measurement must read the same tree as the artefacts"
  created: "2026-12-11"
  updated: "2026-12-11"
  language: en
  traces:
    derives_from: [RVW-740, RVW-741, RVW-743, DEC-032]
---

# LRN-008 — The review substrate (truth-in-measurement, third surface)

**Origin:** Sprint 6's review. The devil's advocate filed four **HIGH** findings asserting the sprint's
requirements, decisions, design and test definitions were **fabricated** ("no Sprint-6 was ever
opened"). They were **rejected by evidence**: `REQ-016/017/106`, `DEC-032/033`, `DES-018..020` and
`TST-079..085` all exist and are committed — **on `main`**. The reviewers had read the **integration
worktree**, whose `docs/` and `.gse/` were the stale *seeded* copies: the code branch simply predated
the REQS/DESIGN commits (`f32914a` was not an ancestor of the reviewed tip).

## Why it matters

This is the project's **truth-in-measurement** class on a **third surface**:

| Sprint | Surface | The measurement read… |
|--------|---------|------------------------|
| 3 | a test assertion | …a *token* instead of the *rendered* thing |
| 5 | a parser | …**nothing** (an H3 regex against H4 headings) and reported a **pass** |
| 6 | a **review** | …the **wrong tree** — stale artefacts — and reported **fabrication** |

One rule across all three: **a measurement must read — and prove it read — the same input as the
artefacts it judges.** A check that reads a different input than intended is not merely noisy; it
**inverts** its verdict (a false pass in sprint 5, a false HIGH in sprint 6).

## The specific defect (orchestrator-owned)

The project keeps **docs/state on `main`** and **code on the sprint integration branch** (the
deliberate topology from sprint 4). A **branch-local review** therefore cannot see the sprint's own
requirements — the integration branch's `docs/` are whatever the seeded materialisation left there.
The reviewers (correctly, from what they could see) inferred fabrication from absence. The fix is not
to argue but to **co-locate**: land the sprint's REQS/DESIGN/DEC/TST on the integration branch
**before** REVIEW, so design↔code co-review reads one tree (`c3a1cfd` did this mid-sprint).

## The rule

> **Co-locate the substrate a review reads.** If the reviewer's checkout can differ from the tree the
> artefacts live in, the review is measuring a different system than the one under review — and a
> "missing" artefact is indistinguishable from a "missing" branch.

## How to apply

- **Before `/gse:review`, merge the sprint docs into the integration** (or point every reviewer at one
  tree). Record which tree the review read.
- **Distinguish "the artefact is absent" from "the artefact is not in *this* tree".** A grep that
  returns nothing across one checkout is not evidence of fabrication; it is evidence about that
  checkout. Cross-check the branch (`git merge-base --is-ancestor`) before asserting absence.
- **The DA's job is to challenge the producer — and it should also be able to say "my substrate is
  stale".** Here it produced a false HIGH; the orchestrator's *verification* is what rejected it. The
  pair worked: a confident wrong charge met an evidence-based check.

## Carried forward

- `config.yaml → review.custom_checks` gains: *the review tree carries the sprint's REQS/DESIGN/DEC/TST
  (or the review brief names a single tree)*.
- Proposed **LRN-009** (scoped reversal): when a sprint reverses a prior intent (INT-001 here), the
  reversal must be *scoped and recorded* (the local mode stays client-only; the online mode is the one
  exception) — not wholesale.
