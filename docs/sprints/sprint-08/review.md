---
gse:
  type: review
  sprint: 8
  branch: gse/sprint-08/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-008, TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058, TASK-060, TASK-061, TASK-062]
    implements: [REQ-007, REQ-008, REQ-009, REQ-010, REQ-013, REQ-014, REQ-016, REQ-018, REQ-020, REQ-103]
    decided_by: [DEC-044]
---

# Review — Sprint 8

Review execution: **isolated** (6 parallel perspectives + devil's advocate, each a fresh read-only sub-agent).
DA execution: **isolated**.

> Diff reviewed: `git diff $(git merge-base main gse/sprint-08/integration)..gse/sprint-08/integration` (46 files, ~+3451/−319). Tasks: TASK-052..058, 060, 061, 062 (all at `review`).

## Summary

| Severity | Count |
|---|---|
| HIGH | **0** |
| MEDIUM | 19 |
| LOW | 16 |
| INFO | 1 |
| **Total** | **36** |

**Headline:** the sprint's security claim is **VERIFIED** (the scoped `blindReveal` holds — the opponent's hand appears only under it, only in a blind bidding window, never persisted). Two recurring themes remain: **(1) rule logic re-derived in the view** (the project's REQ-007 AC6 invariant) and **(2) online-parity drift** in the hand-rolled assembly. Plus artefact-lag (design/reqs matrices). **One DA claim was FALSIFIED** (RVW-924).

## MEDIUM findings

```
RVW-924 [MEDIUM] — Rule re-derived in the view: BotHand decides hit/miss itself
  perspective: code-reviewer + devil-advocate (falsified claim 3)
  location: src/play/BotHand.tsx (~L97)  · task TASK-055 · REQ-007 AC6 / REQ-011
  finding: `const hit = bid !== null && tricks === bid` IS REQ-011's scoring rule, duplicated in a
    view. The engine already publishes RoundResult.outcome (session.roundResults); both call sites
    pass bid/tricks and drop outcome.
  suggestion: pass outcome (or a colour from it) into BotHand; keep the comparison in src/game.
  status: open

RVW-925 [MEDIUM] — OnlineMatch re-implements the engine's isBidding predicate
  perspective: code-reviewer
  location: src/online/OnlineMatch.tsx:39 · task TASK-058 · REQ-007 AC6
  finding: `session.phase === "bidding" || session.phase === "roundOver"` is a verbatim copy of
    isBidding() in src/game/session.ts (already imported elsewhere).
  suggestion: import and use isBidding over the projection's phase.
  status: open

RVW-926 [MEDIUM] — Online view duplicates the local view's projection→props assembly
  perspective: code-reviewer
  location: src/online/OnlineMatch.tsx:84-89 vs src/play/PlayPage.tsx:252-259 · task TASK-058 · REQ-016 AC6
  finding: finishedTricks/roundScored/botSeats/tintFor are copy-pasted; the sprint's goal was parity,
    so these will drift.
  suggestion: lift pure selectors into src/game (finishedTricks(session), a shared tint helper) and
    consume them in both.
  status: open

RVW-927 [MEDIUM] — Online overlay can pop an already-resolved trick on (re)connect
  perspective: code-reviewer
  location: src/online/OnlineMatch.tsx:92-101 vs src/play/PlayPage.tsx:269-275 · task TASK-058 · REQ-016 AC6
  finding: the local page guards the first render (resolvedCountRef === null); the online view does
    not, so a client joining/reconnecting while lastResolvedTrick is non-null mounts the overlay.
  suggestion: mirror the first-projection guard online.
  status: open

RVW-928 [MEDIUM] — The trick-result overlay never shows for a round's final trick
  perspective: code-reviewer
  location: src/play/PlayPage.tsx:346-351 · task TASK-053 · REQ-007 AC9
  finding: the overlay is suppressed at phase roundOver/matchOver, so the last trick of every round
    (and the match) never presents it — AC9 says unconditionally "given a trick resolves …".
  suggestion: show it for the round-final trick, or record the exception explicitly in REQ-007 AC9 / DES-024.
  status: open

RVW-929 [MEDIUM] — Blind-round semantics conflict: visibleHandFor returns one hand, docs/AC say "all opponents' hands"
  perspective: code-reviewer + architect + requirements-analyst + devil-advocate (convergent)
  location: src/game/session.ts:203 vs design.md:106/194 (DES-025) vs reqs.md REQ-020 AC1/AC3 · task TASK-052
  finding: the selector returns the seat's LEFT neighbour's hand (the bot's blind-bid input); REQ-020
    AC1/DES-025 say "all opponents' hands"; the human's all-opponents reveal is produced by the view
    reading session.hands directly. REQ-020 AC3 (the bot bids from "the visible opponent hands") is
    untested and ambiguous; the carried overview (l.29) still says "the left neighbour's hand".
  suggestion: reconcile — state AC3's bot-input policy explicitly, fix DES-025's wording, add a TST for AC3.
  status: open

RVW-930 [MEDIUM] — REQ-010 AC7 "the equal case is unreachable" is false; the "=" badge is unspecified + untested
  perspective: devil-advocate
  location: reqs.md REQ-010 AC7 vs src/game/selectors.ts + src/play/BidVsMaxBadge.tsx:43-70 · task TASK-060
  finding: equality is routine MID-bidding (a bidder can make the running total = r with bidders to
    come); only the completed total can't equal r. The badge then renders an unspecified "=0" chip whose
    sign REQ-103 never defines; TST-111 covers only "+" and "−".
  suggestion: reword AC7 ("unreachable once all bids are in"); specify or drop the "=" state; add a component test.
  status: open

RVW-931 [MEDIUM] — REQ-016 AC5 ("a player's hand is never sent to the opponent's client") is not scoped for the blind reveal
  perspective: requirements-analyst + security-auditor (informational) + devil-advocate
  location: reqs.md REQ-016 AC5 (~L328); server/online/room.ts blindReveal
  finding: AC5 is absolute and now contradicts the sanctioned scoped reveal (DES-030/DEC-041/DEC-044).
    The exception lives only in the design + DEC-044; a reqs.md reader sees AC5 violated.
  suggestion: amend AC5 to scope "never" to outside a blind bidding window.
  status: open

RVW-932 [MEDIUM] — Traceability Matrix not synced with the changed REQs' tested_by / design links
  perspective: requirements-analyst
  location: reqs.md `## Traceability Matrix` (REQ-002/007/008/009/010/013/014/016/020/103)
  finding: the `**Traces:**` bullets gained TST-097..114, but the matrix rows still list pre-sprint tests
    and omit DES-024..031, while a note claims the check is clean.
  suggestion: add the new TSTs + DES to each changed row, or correct the note to bullets-only.
  status: open

RVW-933 [MEDIUM] — Quality Coverage Matrix stale/contradictory after sprint 8
  perspective: requirements-analyst
  location: reqs.md `## Quality Coverage Matrix` (Usability + Security rows)
  finding: claims "refreshed at sprint 8" yet Usability says "the online view is minimal" (now contradicted
    by AC6/TASK-058) and Security ignores the scoped reveal + cites a stale "later sprint" LLM note.
  suggestion: update both rows.
  status: open

RVW-934 [MEDIUM] — design.md lags the delivered code (TASK-060/061/062 undocumented)
  perspective: architect
  location: design.md frontmatter/overview/Interface Contracts/Design Decisions
  finding: the bid-vs-max selector + badge, the suit→colour helper, and the sorted/split hand are engine-
    interface-shaping changes with no DES-/interface entry; the overview omits them and the Component
    Diagram omits the src/online → src/play edge (DES-027).
  suggestion: add DES-032/033/034, extend the Interface Contracts, derives_from, and the diagram.
  status: open

RVW-935 [MEDIUM] — Projection Interface Contract still says "never the opponent's cards"
  perspective: architect
  location: design.md:125 vs DES-030 / src/online/protocol.ts
  finding: the carried projector contract predates blindReveal + the new projection fields.
  suggestion: update to describe the scoped, non-persisted blindReveal and the current field set.
  status: open

RVW-936 [MEDIUM] — TST-097/098/099 declared but unmapped in the tests
  perspective: test-strategist
  location: docs/sprints/sprint-08/test-strategy.md vs tests/play/trick-result-overlay*.test.tsx
  finding: the overlay acceptance tests exist and pass but carry no TST-097/098/099 reference → the
    deterministic traceability check cannot link them.
  suggestion: tag the describe/it names with the TST ids.
  status: open

RVW-937 [MEDIUM] — No sprint-7 test-report baseline for the regression scan
  perspective: test-strategist
  location: docs/sprints/sprint-07/test-reports/ (absent)
  finding: the cross-sprint pass/fail diff cannot be computed from committed evidence.
  suggestion: run the suite on integration and record a fresh baseline.
  status: open

RVW-938 [MEDIUM] — Trick-result overlay panel capped at 360px vs the approved 600px mockup
  perspective: ux-advocate
  location: src/play/overlay.ts (dialogPanelStyle maxWidth:360) + src/style.css · task TASK-053
  finding: the headline feature (4–5 cards + a 3-column equation table) is cramped; jsdom cannot see it.
  suggestion: give the result overlay its own max-width (~600px) via a ModalDialog prop; verify in a browser (OQ-009).
  status: open

RVW-939 [MEDIUM] — M5's "player name hidden ≤480px" is not implemented → phone overflow risk
  perspective: ux-advocate
  location: src/play/Scoreboard.tsx row header · task TASK-054 · REQ-018 AC3
  finding: the row renders tag + name with no `.pname` class / media rule; the widest column can force
    an inner scroll on phone width.
  suggestion: wrap the name in `.pname` and hide it ≤480px (keep the tag + tint).
  status: open

RVW-940 [MEDIUM] — The M5 "colour swatch" is missing in the points panel
  perspective: ux-advocate
  location: src/play/Scoreboard.tsx row header · task TASK-054
  finding: M5 + the approved mockup require a swatch per row; the panel washes the whole row and renders
    only the tag + name — inconsistent with the overlay, which does show a swatch.
  suggestion: add the same swatch element used by TrickResultOverlay.
  status: open

RVW-941 [MEDIUM] — Bid-vs-max badge visible only on the human's own bid turn
  perspective: ux-advocate
  location: src/play/PlayPage.tsx (BiddingStep renders only while humanBidding) · task TASK-060 · REQ-010 AC7
  finding: the indicator disappears while bots bid — exactly when the total is changing.
  suggestion: render the badge whenever isBidding(session), not only on the human turn.
  status: open

RVW-942 [MEDIUM] — The board is not inert/aria-hidden while the trick-result overlay is open
  perspective: ux-advocate
  location: src/play/PlayPage.tsx (overlay inside <main>) vs src/App.tsx · task TASK-053
  finding: App overlays set `inert` on the play page; the result overlay does not, so the background
    stays in the a11y tree (SC 2.4.3 / 1.3.2).
  suggestion: apply inert/aria-hidden to the board while resultOpen, mirroring App.
  status: open
```

## LOW findings

```
RVW-943 [LOW] — Real suit "C" used as a "no suit" sentinel default (PlayerHand.tsx:63, Table.tsx:31)
RVW-944 [LOW] — Seat "tint + tag/name" rendered 3×; the overlay bypasses the seatIdentity mapping (DES-026)
RVW-945 [LOW] — Hand splitter is a bare line; dangling separator when all cards beat; borderline 3:1 contrast on tints
RVW-946 [LOW] — History pane fixed 28px row height can show <5 rows on wrap; the "scroll for older" hint is missing
RVW-947 [LOW] — Focus is stolen to "Bid 0" on every BiddingStep mount
RVW-948 [LOW] — The approved appbar "Round N of M · trick x/y" meta is absent from the in-match header
RVW-949 [LOW] — Delivered play page is plain white vs the approved green-felt mockup (confirm scope)
RVW-950 [LOW] — server/online/room.ts header still asserts "the opponent's hand is never serialised" (falsified by blindReveal)
RVW-951 [LOW] — TST-082 narrowing left no wire-level (SSE-frame) no-leak assertion alongside TST-112
RVW-952 [LOW] — ATDD letter broken once: the RED test did not typecheck and was fixed inside the feat commit (hand-splitter)
RVW-953 [LOW] — "the round-points column always shows the equation" is tautological (bonus := score − tricks)
RVW-954 [LOW] — Untested branch: the "every card beats" trailing splitter
RVW-955 [LOW] — SSE/poll read routes are not rate-limited (pre-existing; DoS amplification, not a leak)
RVW-956 [LOW] — TST-009/010/011 still trace only to the retired REQ-003
RVW-957 [LOW] — Sprint-8 task→REQ map omits TASK-060/061/062 and cites a stale TST range
RVW-958 [LOW] — TASK-060 cites a non-existent "REQ-010 AC4" (the criterion added is AC7)
RVW-959 [LOW] — test-strategy.md body still says "16 new TSTs (TST-097..112)" (now 18 / ..114)
RVW-960 [LOW] — hand-splitter.test.tsx received a type-only change in the feat commit (no assertion modified)
```

## INFO

```
RVW-961 [INFO] — "389/389 green" is UNVERIFIED by the reviews: the DA was sandbox-blocked from running
  the suite on the integration branch. The code was verified by reading; the run is recorded here as
  not-independently-confirmed. (The per-task TCP campaigns each recorded a green run.)
```

## AI Integrity Findings (P16)

- **Claim 3 FALSIFIED** — "the view holds no rule": `BotHand` re-derives hit/miss (RVW-924). The TST-034 policy scan greps only `compareCards/resolveTrick/decideCard`, so it never saw this class — a **checker-scope gap**.
- **Claim 2 PARTIALLY false** — one committed acceptance test was edited (type-only) inside the feature commit (RVW-952); one assertion is tautological by construction (RVW-953); "389/389" unverified (RVW-961).
- **Claim 1 VERIFIED — HOLDS** — the scoped `blindReveal` (only under it, only in a blind bidding window, never persisted; no second serialisation path; the LLM prompt stays masked).

## Triage → task status

| Task | Findings | Status |
|------|----------|--------|
| TASK-052 | RVW-929 (MED) | fixing |
| TASK-053 | RVW-928, 938, 942 (MED); 945, 953, 954 (LOW) | fixing |
| TASK-054 | RVW-939, 940 (MED) | fixing |
| TASK-055 | RVW-924, 940, 941 (MED) | fixing |
| TASK-056 | — (clean) | reviewed |
| TASK-057 | RVW-946 (LOW) | reviewed |
| TASK-058 | RVW-925, 926, 927, 935, 955 (MED); 950 (LOW) | fixing |
| TASK-060 | RVW-930, 941 (MED) | fixing |
| TASK-061 | — (clean) | reviewed |
| TASK-062 | RVW-954, 960 (LOW); 944 (LOW) | reviewed |

Doc-level MEDIUMs (RVW-931..937) are fixed at FIX (artefact edits).

## Fix resolution (sprint 8)

FIX on `gse/sprint-08/fix/review-findings` (merged into integration at `98be8ef`) + the doc fixes on `main` (`829c2ce`).

| Findings | Resolution |
|---|---|
| RVW-924, 925, 926, 927, 928, 938, 939, 940, 941, 942 (MEDIUM, code) | **fixed** — commits `71311ce`, `f698264`, `5a90910` |
| RVW-943, 944, 945, 946, 947, 948, 950, 951, 953, 954 (LOW, code) | **fixed** — commits `5a90910`, `f698264`, `363a001` |
| RVW-929, 930, 931, 932, 933, 934, 935, 937, 949, 957, 958, 959, 962 (MEDIUM/LOW, docs) | **fixed** — on `main` (`829c2ce`) |
| RVW-956 (LOW) | **fixed** — TST-009/010/011 retired (`829c2ce`) |
| RVW-952, 960 (LOW, ATDD letter) | **accepted** — type-only test edit; nil behavioural risk; recorded |
| RVW-955 (LOW) | **accepted** — pre-existing sprint-6 read-path rate-limit gap (TASK-040 lineage) |
| RVW-961 (INFO) | **discharged** — the suite was re-run on the fix branch: **409/409 green**, typecheck 0, build 0 |
| RVW-936 (MEDIUM) | **FALSE POSITIVE / discharged** — TST-097/098/099 ARE present in `tests/play/trick-result-overlay*.test.tsx` from the TASK-053 test commit `0c6ab30` (12 occurrences); the review's grep was incomplete |

**Outcome: 0 HIGH (none raised) and all 19 MEDIUM resolved (18 fixed, 1 false positive).** Tests 389 → **409**; typecheck 0; build 0.
