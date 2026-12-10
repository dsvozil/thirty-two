---
id: LRN-001
artefact_type: learning
title: "Property-based and statistical testing — the shuffle-uniformity check"
topic: property-based-testing
sprint: 1
status: done
mode: contextual
trigger: contextual
related_activity: /gse:fix
author: agent
created: "2026-12-10"
traces:
  triggered_by: [TASK-001]
  derives_from: [RVW-029, TST-004c, DEC-002]
---

# Property-based And Statistical Testing — How Your Project Uses It

> A short note sparked by sprint 1's shuffle test. It explains the idea behind the
> χ² "uniformity" test added in FIX (TST-004c) and when you'd reach for this kind of
> test instead of an ordinary example test.

## Key Concepts

**Example test vs property test.** An ordinary test checks *one* case: "shuffle this
specific deck with seed 42 and assert this exact order." A **property test** checks a
*rule that must always hold*, over many generated inputs: "no matter the seed, the
output is a permutation of the input" (that is your `TST-004b`). Both are useful.

**Where example tests go blind.** Your permutation test proves the shuffle doesn't lose
or duplicate a card — but a *biased* shuffle (one that sends a card to the top 40 % of
the time) still passes it. The bug hides in the *distribution*, which a single example
never looks at.

**Statistical (distribution) tests.** To catch bias, you run **many** trials and check
the *outcome counts* look fair. The classic tool is the **χ² (chi-square) goodness-of-fit
test**: compute how far the observed bucket counts are from the expected ones, and compare
that number against a threshold. In `TST-004c` you bucket the landing *position* of 3 cards
over **32 000 seeded shuffles** and assert the χ² statistic stays under a ceiling. The real
Fisher–Yates scores ≈ 28 (31 degrees of freedom); a naive-modulo shuffle scores ≈ 130 000 —
a gap you can't miss.

**Vocabulary.** *seeded* = the random generator is driven by a fixed number so runs repeat;
*bucket* = the category each outcome falls into (here, a position); *degrees of freedom (df)*
= buckets − 1, which sets the threshold.

## How This Applies to Your Project

- `src/game/rng.ts` — the injected seedable RNG (DEC-002) is what makes 32 000 reproducible
  shuffles possible; without it the test would be flaky.
- `tests/game/deck.test.ts` — `TST-004b` is the permutation (property) test; `TST-004c` is the
  χ² (statistical) test added in FIX for **RVW-029** ("DES-002's promised shuffle-uniformity
  test is absent").
- The probe you saw in the FIX commit: run the χ² on the real shuffle (~28) and on a biased
  one (~1.3e5) *before* writing the assertion — evidence first, threshold second.
- The same idea applies later: any "uniform", "fair" or "balanced" claim (a bot that picks
  from equally-good moves, a deal that must not favour `Player1`) is a candidate for a
  distribution test.

## Quick Reference Card

| Concept | Summary |
|---------|---------|
| Example test | One specific input → one specific output |
| Property test | A rule that must hold for *all* inputs (e.g. output is a permutation) |
| Statistical test | Run many trials; check the *counts* match the expected distribution |
| χ² goodness-of-fit | Sum of (observed − expected)² / expected, compared to a threshold set by df |
| Degree of freedom | buckets − 1 |
| When to use it | Whenever the requirement says "uniform", "fair", "balanced" or "no bias" |
| Project anchor | `TST-004c` over 32 000 seeded shuffles; real ≈ 28, biased ≈ 1.3e5 |
