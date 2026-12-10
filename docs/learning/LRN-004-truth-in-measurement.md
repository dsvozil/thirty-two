---
id: LRN-004
artefact_type: learning
title: "Truth in measurement — a test or token must name what it measures"
topic: truth-in-measurement
sprint: 3
status: done
mode: contextual
trigger: contextual
related_activity: /gse:review
author: agent
created: "2026-12-10"
traces:
  triggered_by: [TASK-005]
  derives_from: [RVW-109, RVW-110, RVW-111, RVW-112, LRN-002]
---

# Truth In Measurement — Names That Match What They Prove

> A short note from sprint 3's review. Four findings were not about the code at all — they
> were about **names and measurements that claimed more than they verified**. This is the
> "green but wrong" family: everything passes, and nothing is actually proven.

## Key Concepts

**A name is a claim.** When a token is called `focusRing`, everything downstream assumes it
controls the focus ring. In sprint 3, `colors.focusRing` was in fact applied to the
**selection** cue (the inset ring on the chosen card), not the focus ring (RVW-110). The
contrast test still passed — it verified the token's *declared* value against the page, not
the element the token was actually styling. So the test was green while REQ-103's focus
requirement was unverified. The fix was twofold: **rename** the token to `selectionRing`
(a name that matches its use), and **extend the contrast test to the composed/rendered
pairs** the components actually apply — e.g. the table's empty-cell placeholder and the
disabled-hand label — so a pair below 4.5:1 cannot slip through (RVW-109).

**A test that cannot fail is not evidence.** The UI layer repeated sprint 2's class
(LRN-002), twice:
- **TST-031 (tautological fixture).** The round-1 fixture dealt the bot exactly **one** card,
  so *every* implementation returns that card — the assertion "the bot answers with
  `decideCard`'s card" could not be false. The fix: a **round-2 fixture** where the bot holds
  **≥ 2 cards** and `decideCard` must *choose* its lowest beating (or lowest) card; the test
  now asserts the chosen card appears **and the other card does not** (RVW-111).
- **TST-037 (a click masquerading as a keypress).** "Keyboard activation" was tested with
  `fireEvent.click`, which cannot distinguish a keyboard-operable control from a
  mouse-only one — jsdom runs no default actions. The fix: **relabel honestly** — TST-037 now
  proves the **activation handler** (a distinct thing from keyboard operability); the real
  `Enter`/`Space` check is moved to the **manual** TST-039 checklist, where a browser can
  actually observe it (RVW-112).

**The common thread.** In each case the artefact's *name* and the artefact's *measurement*
had drifted apart. The test said "keyboard" but measured clicks. The token said "focus" but
styled selection. The fixture said "the bot chooses" but gave the bot no choice. A green
result hid the gap.

## How This Applies to Your Project

- **Project anchors:** `src/theme.ts` (`selectionRing`, renamed from `focusRing`); the
  contrast test (now over composed pairs); `TST-031` (falsifiable round-2 fixture);
  `TST-037` (activation handler, relabelled) + `TST-039` (the honest manual focus check);
  the UI coverage now switched on (`src/play` 97.5 %, RVW-114).
- The engine already had two of these fixed in sprint 2 (**LRN-002**): the tautological
  `TST-025` and the unobservable `>` boundary. Sprint 3's lesson is that the same discipline
  must reach the **UI layer** — component tests, colour tokens, and accessibility claims.
- **Rule of thumb:** read the assertion aloud with its name. *"This test proves keyboard
  operability."* Does the test dispatch a real key? If not, either strengthen it or rename it
  to what it truly proves — and move the unprovable part to an honest manual check.

## Quick Reference Card

| Concept | Summary |
|---------|---------|
| Name is a claim | A test/token name asserts what it covers — keep them aligned |
| Truth-in-measurement | Verify the **thing you name**, not merely something adjacent |
| Tautological fixture | An input that makes the assertion true for every implementation (TST-031, round 1) |
| Green but wrong | A passing test that cannot fail, or a passing test of the wrong element |
| The fixes | `focusRing` → `selectionRing`; contrast over **composed** pairs; a ≥ 2-card bot fixture; TST-037 relabelled honestly |
| Project anchors | `src/theme.ts`; TST-031 / TST-037 / TST-038; manual TST-039 |
| When to reach for it | Every UI/a11y/colour test, and any token or name you are about to introduce |
