---
gse:
  type: learning
  id: LRN-011
  sprint: 9
  status: done
  topic: "A presence assertion is not a behaviour assertion — a green parity test can hide a broken behaviour"
  created: "2026-12-12"
  updated: "2026-12-12"
  language: en
  traces:
    derives_from: [RVW-1034, RVW-1035, RVW-1036, TST-130]
---

# LRN-011 — Structural vs behavioural evidence: assert the behaviour, not the presence

**Origin:** Sprint 9. The sprint shipped an **online-parity** claim (REQ-016 AC6: the online view must
match the local single-human game) and one consolidation test, **TST-130**, that asserted the online
view mounts the **same roles / accessible names** as the local game. The suite was green. The
devil's advocate **falsified the claim**: the online view re-asserted the `roundOver`/`matchOver`
suppression the local page had removed, so the online player **never saw the last trick of a round**
(RVW-1034); the online board had **no chrome**, no **live-region bid/result**, no **focus move** and
**no `inert`** backing (RVW-1007..1010/1037/1038). TST-130 passed the whole time, because it tested
**presence**, not **behaviour**.

The same sprint, two more real bugs hid behind a green suite: an **unwrapped store write** that left
memory ahead of disk and returned an HTML 500 (RVW-1035) and a **round-boundary sumup** that resolved
the wrong (already-advanced) round cursor (RVW-1036).

## The rule

> **A test asserts the behaviour it names, or it asserts nothing.**
> "The online view mounts the same roles as the local view" is a **presence** assertion. Parity is a
> **behaviour**: the same overlay appears at the same moment, the same live region announces the same
> thing, the same focus/inert discipline holds. A presence check passes while every one of those
> behaviours is broken.

This is the **fourth question** in the measurement-substrate family (LRN-006 `measurement-substrate`,
LRN-008 `review-substrate` — *does the check read the right data? does it run?* — LRN-010
`scope-matched-checks` — *does its scope match the claim?*). It asks: **does the assertion verify a
behaviour, or merely a shape?**

## Two corollaries

> **1. Prefer the state change to the structural cue.** Assert the *value/state* the feature changes
> (the overlay is present **at a round boundary**; the live region **contains the bid**; the store
> **did not commit** on a failed write), not the element's existence or its role. Where a role *is*
> the contract (accessibility), assert the role **and** the behaviour it carries.

> **2. "Suite green" is the absence of known failures, not the presence of verified behaviour.**
> When a feature is checked by a single test, name what that test actually measures in its **evidence
> label** — a structural test is not behavioural verification.

## Why it matters

The sprint's quality bar read as "541/541 green, parity verified". The green suite was real — and
**wrong about the thing it was cited for**. The only perspective that caught the defects was the
**devil's advocate reading the behaviour** against the claim; the six standard perspectives passed it.
A presence test that cannot see the broken behaviour is **worse than no test**: it manufactures
confidence (LRN-010's point, on the *evidence* axis rather than the *scope* axis).

## How to apply

- **When writing a parity / regression test:** assert the behaviour the claim names — the overlay at
  the boundary, the announced text, the focus target, the store's commit/no-commit — not that the same
  roles render.
- **When tests are deferred** (e.g. the sprint-9 DEC-047): the deferral's **single test home** must
  assert behaviour, not presence — a deferred structural test is a deferred non-verification.
- **When a fix closes a falsified bug:** commit a **failing behavioural regression test first**
  (RED), as the two sprint-9 DA bugs did (round-boundary sumup; fail-open store).
- **When reading a green suite for a load-bearing claim:** ask *what would this test still pass if the
  behaviour were broken?* If the answer is "everything", the test does not verify the claim.

## Carried forward

- Sprint 9's follow-up: a review `custom_check` — *"every parity/regression claim asserts a behaviour,
  not a presence"*; and **TASK-079** (pool) audits the online-parity/UI tests for behavioural
  assertions.
- Reinforces LRN-004 (`truth-in-measurement` — a name must match its measurement), LRN-006
  (`measurement-substrate`), LRN-008 (`review-substrate`) and LRN-010 (`scope-matched-checks`). This
  note adds the **evidence axis**: *is the assertion behavioural?*
