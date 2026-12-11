---
gse:
  type: learning
  id: LRN-010
  sprint: 8
  status: done
  topic: "An invariant is only as strong as the scope of the check that enforces it"
  created: "2026-12-11"
  updated: "2026-12-11"
  language: en
  traces:
    derives_from: [RVW-924, RVW-925, RVW-926]
---

# LRN-010 — Scope-matched checks: the check must name the class, not the symbols

**Origin:** Sprint 8. The project has a standing invariant — **the UI holds no rule** (REQ-007 AC6):
every predicate (trick comparison, scoring, whose turn) lives in `src/game/`. It is enforced by a
policy test (TST-034) that scans the view modules and forbids three symbols: `compareCards`,
`resolveTrick`, `decideCard`. A view that *re-derived* a rule without using those names would pass.

It did. `BotHand` recomputed the hit/miss scoring rule — `bid !== null && tricks === bid` — which is
REQ-011's rule, expressed without any of the three forbidden names. The scan was green; the invariant
was violated. It took the **devil's advocate** to falsify the sprint's own claim that "the view holds
no rule" (RVW-924). The same sprint, the online view re-implemented `isBidding` and copy-pasted the
local projection→props assembly (RVW-925/926/927).

## The rule

> **An invariant is only as strong as the scope of the check that enforces it.**
> A scan that names **three functions** cannot enforce a rule expressed in a **fourth**. The
> enforcement must cover the **class** the invariant forbids, not a list of symbols you happened to
> think of when you wrote the test.

This is a new variant of the measurement-substrate family (LRN-006 `measurement-substrate`,
LRN-008 `review-substrate-freshness`). The prior variants were *does the check read the right data?*
and *does the check run at all?* This one is: **does the check's scope match the claim it makes?**

## Two corollaries

> **1. Assert the class, not the symbol.** "No rule in the view" should be checked by importing the
> rule set and scanning for any *derivation* over the rule inputs (bid, tricks, score, card order) —
> or by asserting the view modules import **only** from `src/game/` and contain no arithmetic on
> game values. Grepping for three names is a checklist, not an invariant.

> **2. Share the derivation, not the render (the parity rule).** Beyond the seam, sprint 8 found the
> online view **copying** the local assembly. Sharing *components* is not parity — sharing the
> *selector* is. When two views must agree, lift the shared derivation into the engine and consume it
> in both; a copy drifts silently.

## Why it matters

A green check that cannot see the violation is **worse than no check**: it manufactures confidence.
The "view holds no rule" guarantee was cited across sprints; in sprint 8 it was a **near-miss caught
only because a devil's advocate read the code against the claim**. The fix (pass `outcome` from the
engine; lift `finishedTricks`/`roundScored`/`isBidding` into `src/game`) is small — the scarce
resource is the *detection*, and detection is bounded by the checker's scope.

## How to apply

- **When writing a policy/invariant test:** ask *what is the class of thing I forbid?* — and assert
  that class (an import boundary, a type, a derivation), not the symbols you first pictured.
- **When a claim is load-bearing** ("the view holds no rule", "no hand crosses the wire"): make the
  check's scope at least as broad as the claim, and let an adversarial pass try to express the
  forbidden thing *without* the names the scan looks for.
- **When two views diverge:** treat "share the selector" as the parity mechanism; copying an assembly
  is drift deferred, not parity achieved.
- **Reconcile, don't delete, a prior test:** TST-082 (sprint 6, "the opponent's hand never crosses the
  wire") was **reconciled** to the new scoped blind reveal (DEC-044) so the invariant's history stays
  legible.

## Carried forward

- Sprint 8's follow-up: extend the TST-034 policy scan to the scoring/outcome class; lift the online
  assembly into shared selectors.
- The methodology already carries `truth-in-measurement` (name ↔ measurement) and
  `checker-must-run-and-be-fed` (run + feed the check). This note adds the **third question**:
  *does the check's scope match its claim?*
- Reinforces LRN-005 (`ui-domain-seam`), LRN-006 (`measurement-substrate`) and LRN-008
  (`review-substrate-freshness`).
