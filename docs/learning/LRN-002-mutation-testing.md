---
id: LRN-002
artefact_type: learning
title: "Mutation testing — proving that a test can fail"
topic: mutation-testing
sprint: 2
status: done
mode: contextual
trigger: contextual
related_activity: /gse:fix
author: agent
created: "2026-12-10"
traces:
  triggered_by: [TASK-004]
  derives_from: [RVW-069, RVW-073, TST-025, RVW-070]
---

# Mutation Testing — Proving That A Test Can Fail

> A short note sparked by sprint 2's review. Two of its findings were not about the code at
> all — they were about **tests that could not fail**. This explains the idea behind
> "mutation testing" and the cheap version of it you already applied twice in FIX.

## Key Concepts

**A test that cannot fail is not evidence.** A green test only means "the assertion held on
this input". If the assertion would *also* hold for a broken implementation, it proves nothing.
Sprint 2 hit this twice:

- **RVW-069 — the tautological test.** `TST-025` compared a call *to itself* (`fromA` vs `fromB`
  built from identical arguments), so it passed for *any* implementation — including a cheating
  bot. The "the bot never reads your hand" guarantee was asserted by a test that would pass
  even if the bot read your hand.
- **RVW-073 — the unfalsifiable boundary.** `REQ-006` says "value **strictly greater** than the
  mean" (`>`). But no dealable hand has an integer unseen mean, so the `>` vs `>=` difference
  is *unobservable in play*. A mutant that changed `>` to `>=` survived the whole suite.

**Mutation testing.** The idea: deliberately **mutate** the code (flip `>` to `>=`, swap a
return, delete a branch) and re-run the tests. If the suite still passes, the mutant "survived"
— a gap in the tests. If a test fails ("kills" the mutant), that test genuinely observes the
behaviour. A suite's *mutation score* = mutants killed / mutants generated.

**You don't need a mutation-testing tool to get the benefit.** The FIX pass used the manual,
low-cost version: **before writing the assertion, predict which mutation it must catch, and
make sure it does.**

- For `TST-025`, the fix was to assert the *contract* (type-level + a varied hidden input via a
  cast) rather than an invariance that a cheater also satisfies — now a cheating bot fails.
- For the `>` boundary, the fix added a **boundary test on a crafted non-dealable hand** whose
  unseen mean is *exactly* a held value, so the strict-vs-equal distinction becomes observable
  and a `>=` mutant is killed.

## How This Applies to Your Project

- `tests/game/bot.test.ts` — `TST-025` (rewritten, RVW-069) and the new strict-boundary test
  (RVW-073) are the two concrete "kill the mutant" cases.
- The **seam policy test** (RVW-070) is the same instinct applied to architecture: instead of a
  comment promising "core files never import the bot policy", a test *asserts* it — if someone
  adds the import, the test goes red. A rule that nothing can falsify is a wish, not a rule.
- The project already leans this way: `TST-018` (framework-free scan), `TST-029` (no-network
  scan), `TST-004c` (χ² distribution test). All are "assertions that can genuinely fail".
- Rule of thumb for future sprints: **when a reviewer can imagine a wrong version that still
  passes the test, the test has a mutation hole** — add the input or the assertion that the
  wrong version would fail.

## Quick Reference Card

| Concept | Summary |
|---------|---------|
| Mutation | A small deliberate change to the code (`>`→`>=`, invert a branch, swap a return) |
| Survived mutant | The suite still passed → the tests do not observe that behaviour |
| Killed mutant | A test failed → that test genuinely checks the behaviour |
| Mutation score | killed / generated — the higher, the stronger the suite |
| Tautological test | An assertion true for every implementation (e.g. comparing a call to itself) |
| Unfalsifiable test | The real distinction is unobservable on any reachable input |
| Cheap version | Predict the mutation your assertion must catch, then confirm it does |
| Project anchors | `TST-025` (was tautological → rewritten, RVW-069); the `>` boundary test (RVW-073); the seam policy test (RVW-070) |
| When to reach for it | On any security/invariant test ("cannot read X", "never calls Y", "must reject Z") |
