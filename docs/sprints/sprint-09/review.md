---
gse:
  type: review
  sprint: 9
  branch: gse/sprint-09/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-009, TASK-065, TASK-066, TASK-067, TASK-068, TASK-069, TASK-071, TASK-072, TASK-073, TASK-074, TASK-075, TASK-076, TASK-077]
    implements: [REQ-007, REQ-008, REQ-010, REQ-011, REQ-013, REQ-014, REQ-016, REQ-021, REQ-103, REQ-105, REQ-108]
    decided_by: [DEC-045, DEC-046, DEC-047, DEC-048, DEC-049]
---

# Review — Sprint 9

Review execution: **isolated** (6 parallel perspectives + devil's advocate).
DA execution: **isolated**.

> Diff: `git diff $(git merge-base main gse/sprint-09/integration)..gse/sprint-09/integration`. Task range TASK-065..077. **The full suite was re-run on the integration branch: 510/510 (74 files) green** — which closes the DEC-049 verification gap for TASK-076/077 *existence*, though not their *behavioural* coverage (see RVW-1005).

## Summary

| Severity | Count |
|---|---|
| HIGH | **6** |
| MEDIUM | 15 |
| LOW | 13 |
| **Total** | **34** |

**Themes:** **(A) online-parity wiring drift** (RVW-1000/1001 + MEDIUMs) — the local view changed, the online view did not follow (the REQ-016 AC6 class, recurring a 2nd time); **(B) artefact/traceability lag** (RVW-1002/1003/1004) incl. an **active-REQ contradiction**; **(C) the DEC-047/049 untested UI** (RVW-1005 + MEDIUMs); **(D) rule-in-view** (the overlay + the leaderboard); **(E) security residuals** (the trust-proxy assumption; `/data` unprovisioned); **(F) doc lag**.

The security design pass landed in full (no HIGH leak class) and the round-sumup fix (TASK-068) is engine-side and correct.

## HIGH findings

```
RVW-1000 [HIGH] — Online suppresses the trick-result overlay on a round's FINAL trick (parity + REQ-007 AC9)
  perspective: code-reviewer + ux-advocate
  location: src/online/OnlineMatch.tsx:136-141 (`showOverlay = … && phase !== "roundOver" && phase !== "matchOver"`) vs src/play/PlayPage.tsx (the suppression was REMOVED locally, RVW-928) · task TASK-074
  finding: the local page shows the overlay unconditionally (REQ-007 AC9); the online view still suppresses it at roundOver/matchOver, so the online player never sees the last trick of a round, nor the match-end one.
  suggestion: drop the two phase guards online; keep the count-growth + dismissedKey guards (mirror PlayPage).
  status: open

RVW-1001 [HIGH] — Online leaderboard may show a different quantity than the local one (parity)
  perspective: ux-advocate (Moderate confidence)
  location: src/online/OnlineMatch.tsx:259-265 (`points={session.roundScores}`) vs src/play/PlayPage.tsx:640-647 (`points={scoredPoints(session)}`) · task TASK-074
  finding: local feeds the cumulative `scoredPoints`; online feeds `session.roundScores` — if the projection's `roundScores` is per-round, the two leaderboards disagree on the one score panel.
  suggestion: pass the projection's cumulative points (or align the selector); verify against src/online/protocol.ts.
  status: open

RVW-1002 [HIGH] — REQ-014 AC1 is contradicted by the delivered leaderboard (DEC-048 over-reached)
  perspective: requirements-analyst + ux-advocate
  location: docs/sprints/sprint-09/reqs.md REQ-014 AC1 vs .gse/decisions.md DEC-048 · task TASK-073
  finding: REQ-014 AC1 still mandates the predicted-tricks + tricks columns the leaderboard removed; DEC-048 amended only REQ-013 AC3. An approved active AC is unmet.
  suggestion: amend REQ-014 AC1 to "seat identity + total points, sorted winner-first" (+ `Changed: sprint 9`) and record the DEC-048 impact on REQ-014 AC1.
  status: open

RVW-1003 [HIGH] — Traceability Matrix not synced for the sprint-9 REQs
  perspective: requirements-analyst
  location: docs/sprints/sprint-09/reqs.md Traceability Matrix (REQ-021/108 rows still "(TESTS)"; REQ-105's row lacks TST-125)
  finding: the `tested_by` bullets were synced but the matrix rows were not — they disagree.
  suggestion: write the TST list into REQ-021/108 rows + add TST-125 to REQ-105's row (a single pass).
  status: open

RVW-1004 [HIGH] — TASK-074's new TSTs (126..131) are linked to no REQ (the ~8th reverse-trace recurrence)
  perspective: requirements-analyst
  location: docs/sprints/sprint-09/reqs.md (REQ-007/010/011/013/014/016/103 — no TST-126..131 in any `tested_by` or row) · task TASK-074
  finding: the tests exist but the reverse trace was not propagated (nor will the deterministic check see it).
  suggestion: add TST-126..131 to the matching REQ `tested_by` bullets + Matrix rows (same FIX pass as RVW-1003).
  status: open

RVW-1005 [HIGH] — TASK-076/077 behaviour has NO test (the DEC-049 untested delta)
  perspective: test-strategist + requirements-analyst + code-reviewer
  location: src/play/BlindHand.tsx (new) + src/play/PlayPage.tsx + src/online/OnlineMatch.tsx; TCP-037/038
  finding: the pane-in-a-blind-round (BlindHand) and the play-phase bid-vs-max badge are asserted by NO test; the 510/510 green is consistency, not behavioural, evidence (P15). TASK-076 is `priority: must`.
  suggestion: backfill two acceptance tests (the pane present in a blind round, local + online; the badge present during play, local + online) and run the suite; or an explicit acceptance DEC.
  status: open
```

## MEDIUM findings

```
RVW-1006 [MEDIUM] — TASK-077 (should) play-phase badge untested (the same DEC-049 delta, narrower) · src/play/PlayPage.tsx:450-457 · suggestion: the badge assertion (see RVW-1005).
RVW-1007 [MEDIUM] — Online renders no board chrome (header / progress line / How-to-play / New match) · src/online/OnlineMatch.tsx:143-291 vs PlayPage's `.play-page`/`.play-board`/`.game-header` · REQ-008 AC8 + REQ-018 (the phone breakpoint targets the local classes). suggestion: a shared BoardChrome/wrapper.
RVW-1008 [MEDIUM] — Online badge window differs (hidden while the bots bid → the total is invisible online exactly when it changes) · src/online/OnlineMatch.tsx:163-168 vs PlayPage · REQ-010 AC7. suggestion: render whenever the round is bidding, both views.
RVW-1009 [MEDIUM] — Online live region never announces the bid or the trick result · src/online/OnlineMatch.tsx:150-156 (no `bid`, `result={null}`) vs PlayPage:513-521 · REQ-103. suggestion: supply `bid`/`result` from the projection.
RVW-1010 [MEDIUM] — Online has no post-play focus move and no inert board under the overlay · src/online/OnlineMatch.tsx vs PlayPage:264-282/329-335/437 · REQ-103 / SC 2.4.3. suggestion: reuse the local focus discipline + the inert wrapper.
RVW-1011 [MEDIUM] — Rule re-derived in the view: the overlay re-computes `tricks === bid` (trickStatus) · src/play/TrickResultOverlay.tsx:75-90 · REQ-007 AC6 (same class as RVW-924). suggestion: expose a live-status engine selector (or a DEC accepting it).
RVW-1012 [MEDIUM] — Rule re-derived in the view: the leaderboard duplicates the engine tie-break · src/play/Scoreboard.tsx (`sortByScore`) · REQ-011 AC2. suggestion: an engine selector for the ordered seats, or a guard test asserting the two comparators agree.
RVW-1013 [MEDIUM] — Online wording is copy-pasted (turnPhrase/summaryText) · src/online/OnlineMatch.tsx vs src/play/PlayPage.tsx · REQ-016 AC6 (parity is copy here, not structure). suggestion: a shared phrase builder.
RVW-1014 [MEDIUM] — The likes list conveys the heart rating only via an aria-hidden glyph · src/play/LikesDialog.tsx:267-269 · REQ-021 AC3/AC5 + REQ-103. suggestion: an sr-only textual rating per row.
RVW-1015 [MEDIUM] — The lean status removes the only VISIBLE "whose turn" cue (a disabled hand reads as broken) · src/play/StatusRegion.tsx:64-78 · REQ-018/UX. suggestion: a short visible cue in the header progress line (keep the sr-only region).
RVW-1016 [MEDIUM] — Quality Coverage Matrix not refreshed for sprint 9 (REQ-108 missing from Security; REQ-021 from Usability; no Step 7.5 table) · reqs.md. suggestion: refresh it (+ REQ-108/REQ-021).
RVW-1017 [MEDIUM] — OQ-009 "resolved (partial)" is a non-enum status → the deferred browser half is neither pending nor a TASK · reqs.md:618 + sprint-07/open-questions.md. suggestion: keep OQ-009 pending with a note, or raise a TASK for the browser verification.
RVW-1018 [MEDIUM] — TASK-076 changes REQ-007 AC10 behaviour without a REQ amendment · reqs.md REQ-007 AC10. suggestion: amend REQ-007 AC10/11 (pane alongside the reveal) + a DEC-.
RVW-1019 [MEDIUM] — Security: the per-IP limit rests on the trust-proxy deployment assumption (a forged XFF rotates buckets if the origin is ever reachable) · server/app.ts:112. suggestion: an explicit trusted-proxy CIDR (env) + a deploy assertion; socket-address fallback.
RVW-1020 [MEDIUM] — Security: `/data` is never provisioned/chowned for the non-root container; the write path isn't fail-closed → a 500 on every Send · Dockerfile:63 + server/likes/store.ts. suggestion: create+chown the dir (or default under `data/`), wrap `addLike` in a bounded 5xx.
```

## LOW findings

```
RVW-1021 [LOW] — Duplicated `createRateLimiter`/`envNumber` (server/likes/router.ts vs server/online/*): extract to server/http/rate-limit.ts.
RVW-1022 [LOW] — Two hand-rolled seat swatches (SeatPane vs SeatChip): render SeatChip's swatch in the pane.
RVW-1023 [LOW] — `seatTextColors[2]` duplicates the `colors.trickHit` hex (a "one source" comment that is not): reference the token.
RVW-1024 [LOW] — `readLikes()` unused in production (a test-only seam): note or drop.
RVW-1025 [LOW] — Two outcome→colour mappings (SeatPane.trickColor vs TrickResultOverlay.statusColor): one shared helper.
RVW-1026 [LOW] — LikesDialog double round-trip (submit then re-list) + an untyped error cast: prepend the saved entry locally; a narrow error type.
RVW-1027 [LOW] — `roundComplete` inferred per-seat via `.some()` (a round-level fact): pass a boolean.
RVW-1028 [LOW] — design.md still says v0.8.0 (the lean UI not reflected).
RVW-1029 [LOW] — design.md: the shared SeatPane/BlindHand/CardLabel have no Interface Contract / diagram node; the likes server nodes + server/http/origin.ts absent.
RVW-1030 [LOW] — design.md Data Model omits seatTextColors (the two-palette alignment invariant).
RVW-1031 [LOW] — design.md likes interface block omits the 403 response the code returns.
RVW-1032 [LOW] — sr-only uses deprecated `clip: rect(0 0 0 0)` (prefer clip-path: inset(50%)).
RVW-1033 [LOW] — TST-123 has a static source-shape case (redundant with the behavioural case); a stale TST-125 mapping (folded into TST-057).
```

## AI Integrity Findings (P16) — devil's advocate

_Verdicts: the **parity** claim and the **round-sumup fix** are **FALSIFIED**; the likes endpoint is **partially** falsified (2 real defects); one standard-review suspicion (`roundScores` vs `scoredPoints`) is **falsified the other way — not a bug**. 2 new HIGH found._

```
RVW-1034 [HIGH] — Online suppresses the trick-result overlay on a round's final trick (dup of RVW-1000, VERIFIED)
  src/online/OnlineMatch.tsx re-adds the exact roundOver/matchOver suppression the local page removed (RVW-928); REQ-007 AC9 is unconditional. TST-130 only pushes a MID-round fixture, so it passes while parity is broken.
RVW-1035 [HIGH] — The likes store write is not fail-closed: a write failure throws an unhandled 500 and leaves memory ahead of disk
  server/likes/store.ts addLike(): `likes.push(like)` then `persist()` (unwrapped), and router.ts calls it unguarded → an fs error (read-only/full volume) returns an HTML 500 (not the JSON error shape) AND the entry is in memory but not on disk (a GET serves it; a restart loses it). Contradicts the store's own FAIL-CLOSED invariant + REQ-021 AC2 / REQ-108 "never lose or corrupt an entry". Suggestion: commit to memory only after a successful write; bound the error to a JSON 5xx.
RVW-1036 [HIGH] — The round-boundary sumup reports the WRONG (empty, unscored) round
  session.ts roundResults(): `history.find(r => r.number === session.round)` — at a NON-final boundary the session has already advanced `round` to the next (undealt) round, so the just-COMPLETED round is not found → `scored:false`, `bids:[]`, `tricks:0`. The overlay still opens at that boundary → the sumup for a completed round renders "points not final yet" with empty bids. The TASK-068 fix is correct mid-round + at the match end, but broke the non-final boundary (its tests never cover it). Suggestion: at phase roundOver/matchOver resolve the round being displayed (the last history entry), not `session.round`; add a non-final-boundary fixture. Shares the boundary with RVW-1034 — fix together.
RVW-1037 [MEDIUM] — Online status region drops the bid + trick-result lines (AT gap)
  src/online/OnlineMatch.tsx passes `result={null}` and no `bid`; the projection carries `bids` + `lastResolvedTrick`, so it is a choice. An AT user online never hears the latest bid / trick result.
RVW-1038 [MEDIUM] — The online board is not `inert` behind the open overlay (SC 2.4.3); no focus-in/restore
  src/online/OnlineMatch.tsx has no inert wrapper / focus effects (PlayPage has both, RVW-942/115).
RVW-1039 [MEDIUM] — The 400 path is not rate-limited (invalid-payload flood)
  server/likes/router.ts validates before the bucket; an absent Origin is treated as same-origin, so a non-browser client floods unlimited invalid POSTs (JSON parse + regex each) with no 429.
RVW-1040 [MEDIUM] — `trust proxy 1` makes the per-IP buckets forgeable if the deployment is not exactly one trusted hop
  The same image run directly (docker run -p 3000:3000, as the Dockerfile documents) trusts a client XFF → the rate-limit key rotates per request. Coolify/Traefik is assumed, not asserted. Suggestion: an explicit TRUST_PROXY env, default false without a declared proxy.
RVW-1041 [MEDIUM] — REQ-021 AC2 claims a "persistent volume" the shipped container does not have
  Dockerfile says "the container has NO volume"; OQ-008 resolved "accept ephemeral". Likes are lost on redeploy — the REQ asserts a persistence the artefact does not provide.
RVW-1042 [MEDIUM] — TST-130 "parity" is STRUCTURAL, not behavioural; the REQ-016/007/013/014 matrix rows omit TST-126..131
  TST-130 asserts role/name presence only — RVW-1034/1037/1038 pass it while parity is broken. Refresh the matrix rows too.
RVW-1043 [LOW] — FALSIFIED (not a bug): the online leaderboard `roundScores` vs the local `scoredPoints` — `scoredPoints` is a trivial accessor of `roundScores`; the two are equal. (Closes the RVW-1001 suspicion as unfounded.)
```

**Honest assessment of DEC-047/049:** together they let the sprint's UI enter integration largely unverified, and the one consolidation test (TST-130) checks structure, not behaviour — a plausible contributor to RVW-1034 (a behaviour a structural test cannot catch). DEC-049's own trigger (**run the full suite before DELIVER**) must be honoured, not assumed, and "suite green" must not be read as "parity verified".

## Final totals

| Severity | Count |
|---|---|
| HIGH | **8** |
| MEDIUM | 21 |
| LOW | 13 |
| INFO/falsified | 1 |

**HIGH:** RVW-1000 (=1034 parity overlay) · RVW-1001 · RVW-1002 · RVW-1003 · RVW-1004 · RVW-1005 · RVW-1035 (store write) · RVW-1036 (round boundary). *(RVW-1001 is discharged by RVW-1043 — the two leaderboards are equal — so the effective HIGH count is 7.)*

## Triage → task status

| Task | Findings | Status |
|------|----------|--------|
| TASK-065 | RVW-1021..1026 (LOW) | fixing (LOW-advisory) |
| TASK-068 | — clean | reviewed |
| TASK-069 | RVW-1011 (MED) | fixing |
| TASK-071 | RVW-1015 (MED) | fixing |
| TASK-072 | RVW-1015 (MED dup) | fixing |
| TASK-073 | RVW-1002, 1012 (MED/HIGH) | fixing |
| TASK-074 | RVW-1000, 1001, 1007, 1008, 1009, 1010, 1013 (HIGH/MED) | fixing |
| TASK-075 | RVW-1011 (MED, shared) | fixing |
| TASK-076 | RVW-1005, 1018 (HIGH) | fixing |
| TASK-077 | RVW-1006 (MED) | fixing |
| TASK-066, 067 | — clean | reviewed |

Plus cross-cutting: RVW-1003/1004 (matrix + TST links), RVW-1016/1017/1019/1020 (artefacts + security), the doc LOWs.

## Fix resolution (sprint 9)

FIX on `gse/sprint-09/fix/review-findings` (merged into integration) + the artefact/REQ fixes on `main`. Attended: the user chose the scope at a Gate per group (all parity · both DA bugs with regression tests · trace sync + behavioural TST-130 · amend all three REQs · backfill the 076/077 tests · rule-in-view → engine · all three security · MEDIUMs + cheap LOWs).

| Findings | Resolution |
|---|---|
| RVW-1000/1034, 1007–1010, 1013, 1037, 1038 (parity) | **fixed** — the online overlay at a boundary; a shared `BoardChrome` (header/progress/help/new-match); a unified badge window; the live region gets bid+result; an `inert` board + focus; shared `phrases.ts` |
| RVW-1035 (store write), 1036 (round boundary) | **fixed** — memory commits only after a successful persist (a bounded JSON 503); `displayedRound()` resolves the displayed round at a boundary. Regression tests RED-first |
| RVW-1011, 1012 (rule-in-view) | **fixed** — `trickStatus()` + `orderedSeats()` in the engine; the views consume them |
| RVW-1019/1040, 1020, 1039 (security) | **fixed** — explicit `TRUST_PROXY` (default safe); the Dockerfile provisions/chowns `/data`; a pre-validation request bucket |
| RVW-1002, 1018, 1041 (REQs) | **fixed** — REQ-014 AC1 + DEC-048 corrected; REQ-007 AC10 de-scoped + **AC11**/DEC-050; REQ-021 AC2 → ephemeral |
| RVW-1003, 1004, 1042 (traceability) | **fixed** — the matrix rows + tested_by bullets synced (TST-126..131); TST-130 made behavioural |
| RVW-1005, 1006 (076/077 tests) | **fixed** — backfilled (local + online pane-in-blind-round; play-phase badge) |
| RVW-1014, 1015 (UX MEDIUMs) | **fixed** — an sr-only rating per likes row; one short visible turn cue in the header |
| RVW-1021–1023, 1025, 1027 (LOWs) | **fixed** — shared `rate-limit.ts`; one `SeatSwatch`; `seatTextColors[2]` references `colors.trickHit`; one `trickColor`; a `roundComplete` engine selector |
| RVW-1016, 1017, 1028–1031 (artefacts) | **fixed** — the quality matrix + REQ-108/021; OQ-009 kept `pending`; the design overview refreshed to v0.9.0 |
| RVW-1001 / 1043 | **falsified** — the two leaderboards are equal (`scoredPoints` is a `roundScores` accessor) |
| RVW-1024, 1026, 1032, 1033 | **accepted/deferred** — a test-only seam, a code smell, a cosmetic `clip`, a redundant static case |

**Outcome:** all HIGH + MEDIUM resolved; the LOWs fixed or accepted. **541/541 tests** (78 files); typecheck 0; build 0; check-docs 0.
