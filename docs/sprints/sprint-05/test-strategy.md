---
gse:
  type: test
  sprint: 5
  branch: gse/sprint-05/integration
  carried_from: 4
  traces:
    derives_from: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027, TASK-029, TASK-030]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-101, REQ-102, REQ-103, REQ-104, REQ-105]
    decided_by: [DEC-027, DEC-028, DEC-029, DEC-030]
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 5

> TST ids are project-unique and never reused; TST **definitions** stay in the sprint where they were written. Only the `## Test Strategy` and `## Test Data` sections are carried to the next sprint.
>
> _Carried from `docs/sprints/sprint-04/test-strategy.md` (`carried_from: 4`). Sprint 5 is a **rules revision**, so the strategy states the changes and adds TST-061..077; REQ-003's tests (TST-009/010/011/017) are retired and TST-050/051 (the old help content) are superseded._

## Test Strategy

- **Domain:** web
- **Pyramid target (sprint 5):** Unit ~45% / Integration (engine + UI) ~40% / Policy ~15% — the **unit tier grows**: the rules revision is dominated by pure-engine changes (the rank deck, the N-player engine, bidding, points) that are unit-tested directly; the UI adds **bidding/table/panel** component tests. Browser **E2E stays deferred** (Playwright off — DEC-018); the UI is exercised by **Testing Library (jsdom)**.
- **Coverage target:** ≥ 60% lines on `src/game/**` (REQ-102) and `src/play/**` + `src/App.tsx` + `src/theme.ts` (RVW-114). Every **must**-priority REQ has at least one passing test — now REQ-001/002/005/006/007/008/010/011/012, **101,102,103,104,105**.
- **Framework:** Vitest + **@testing-library/react** (jsdom) + **supertest**. **No new dependency** (DEC-018).
- **Rationale:** (1) the revision rewrites the **engine core** (rank 7..14, DEC-027; N players, DEC-028; bidding + points, DEC-029), so the **unit tier proves the rules** — deck, deal, trick, rotation, bidding order + the no-total-hits boundary, and the points chain; (2) the UI gains a **bidding step**, a **cleared table + history panel** and a **points panel**, covered by the integration tier — the view proves **wiring, not rules** (REQ-007 AC6); (3) REQ-102 (**Must**) now names the prediction and multi-player rules, so each new rule gets a unit test; (4) REQ-103 (**Must**) extends to the **new controls** (bid buttons, disclosure, selectors) and the **bidding step's** focus semantics (RVW-406); (5) the help refresh (REQ-009, TASK-029) is validated by its rendered text.
- **Alternative considered:** add a **Playwright** browser suite now that matches can have **2–5 players** and the table reflows (RVW-405). *Now* — still declined: still **no routing** (`App` holds one state value); jsdom component tests exercise the flows, and Playwright adds CI/lint cost for little coverage. *3 months* — if real routing appears, or if the 5-player reflow needs real viewport measurement, revisit. *1 year* — a browser suite stays the regression net. Chosen instead: Testing Library; Playwright still deferred (DEC-018).
- **Revisit when:** real routing/URLs appear; the app gains a server-side feature; a security-sensitive module appears (the client-side API key, TASK-009); or a new HIGH quality gap is found.
- **CI:** *no CI pipeline exists yet* — the suite runs manually (`npm run test:run`); the **DELIVER preflight runs `npm run typecheck`** (REQ-104/DEC-021). When CI is added: unit + policy + typecheck on every push; integration on demand.

_Derivation: for each **new or changed** REQ (REQ-001/002/005/006/007/008/009/010/011/012/013/014/015) the acceptance criteria yield the validation tests below. **REQ-003** is retired → its tests (TST-009/010/011/017) are **retired**; REQ-009 changed → TST-050/051 are **superseded** by TST-075._

_Review passes: the **Strategy review pass** (spec §6.5) is **skipped** — no auto-trigger (domain `web`, sprint complexity 12 < 15, no `--review-strategy`). The **TST-spec review pass** is **skipped** — 17 new TSTs < 20 and no `quality_gap` TST. Both can be forced with `--review-strategy` / `--review-specs`._

## Test Definitions

_Sprint 5 TSTs (TST-061..077). Sprints 1–4 TSTs (001..060) stay in their sprints (TST-009/010/011/017 retired; TST-050/051 superseded by TST-075)._

### Unit Tests (engine — the rules revision)

#### TST-061 — the deck is the 32 common cards, ranks 7–A (REQ-001 AC5, DEC-027)

- **Validates:** REQ-001
- **Component:** `src/game/deck.ts` + `rankLabel` (`src/game/types.ts`)
- **Given:** `createDeck()`; **When:** its cards are read; **Then:** there are exactly 32 distinct cards — ranks `7..14` × suits `♥ ♦ ♠ ♣`; **And** `rankLabel` maps `7→'7'`, `10→'10'`, `11→'J'`, `14→'A'`; **And** a card's id is `rankLabel+suit` (`"7H"`, `"AH"`).
- **Level:** unit

#### TST-062 — a match deals r cards per seat for 2–5 players, distinct (REQ-001 AC1–4)

- **Validates:** REQ-001
- **Component:** `src/game/deck.ts` (`dealRound`)
- **Given:** a match with N players (2 ≤ N ≤ 5); **When:** round *r* is dealt; **Then:** each seat holds exactly *r* cards; **And** over a full 3-round match the 6N cards are distinct and 6N ≤ 32; **And** given 1 000 simulated matches across N = 2..5, every hand size is *r* and zero duplicate ids occur.
- **Level:** unit

#### TST-063 — a trick resolves by rank then suit among 2–5 cards (REQ-002, DEC-028)

- **Validates:** REQ-002
- **Component:** `src/game/scoring.ts` / `trick` (`compareCards`, `resolveTrick`)
- **Given:** `compareCards`; **When:** two equal-rank cards of every suit pair are compared; **Then:** the higher suit (♥<♦<♠<♣) is stronger; **And** given a trick with 2–5 played cards; **When:** it resolves; **Then:** the single highest card (rank, then suit) wins; **And** a comparison of two distinct cards is never a tie.
- **Level:** unit

#### TST-064 — turn order rotates around N players (REQ-005)

- **Validates:** REQ-005
- **Component:** `src/game/` turn order (`firstLeader`, `roundFirstLeader`, `nextLeader`)
- **Given:** a new match; **When:** it starts; **Then:** the match's first leader is random; **And** each round's first leader **rotates** to the next seat; **And** the winner of a trick leads the next trick.
- **Level:** unit

#### TST-065 — the bidding order runs from the leader's left to the leader (REQ-010 AC2)

- **Validates:** REQ-010
- **Component:** `src/game/` (`biddingOrder`)
- **Given:** a round with N players and a leader; **When:** the bidding order is computed; **Then:** it starts with the player to the leader's left and ends with the leader (the leader bids last).
- **Level:** unit

#### TST-066 — the no-total-hits constraint holds, incl. the r = 1 boundary (REQ-010 AC3/AC6)

- **Validates:** REQ-010
- **Component:** `src/game/` (`legalBids`, `validateBid`)
- **Given:** bids placed so far and a last bidder; **When:** `legalBids` is computed; **Then:** the value that would make the sum equal the tricks available is **excluded**, and `validateBid` rejects it with `RuleError`; **And** given *r* = 1: if the first bidder bids 0 the leader is forced to 0, if 1 then 1 — a legal value always remains; **And** a non-last bidder has no such restriction.
- **Level:** unit

#### TST-067 — scoring: hit = 10 + tricks, miss = tricks; the match by points (REQ-011)

- **Validates:** REQ-011
- **Component:** `src/game/scoring.ts` (`scoreRound`, `scoreMatch`)
- **Given:** a player bids *b* and takes *t*; **When:** the round is scored; **Then:** the score is 10 + *t* if *b* = *t*, else *t*; **And** a recorded pair (bid 1 / take 1 → 11; bid 0 / take 2 → 2) yields 13; **And** the match winner has the most points (tied → most total tricks → draw); **And** a three-way points tie ranks by total tricks, two remaining tied draw.
- **Level:** unit

#### TST-068 — the bot's card choice generalises to the strongest card played (REQ-006 AC1/AC2/DEC-028)

- **Validates:** REQ-006
- **Component:** `src/game/bot.ts` (`decideCard`, `meanRank`)
- **Given:** the bot plays after ≥ 1 card in a trick; **When:** it chooses; **Then:** it plays the lowest card that beats the **strongest card played so far** (else its lowest); **And** leading, it plays the lowest card whose rank strictly beats the **mean rank** of the unseen set (else its lowest); **And** the returned card is always in its hand.
- **Level:** unit

#### TST-069 — the bot's bid follows the selected policy and the constraint (REQ-006 AC8, REQ-015)

- **Validates:** REQ-006, REQ-015
- **Component:** `src/game/bot.ts` (`decideBid`)
- **Given:** a difficulty; **When:** the bot bids; **Then:** with **expected** it bids the count of its cards whose rank strictly beats the unseen mean (clamped 0..*r*); with **simple** it bids ⌊*r*/2⌋; **And** when last it adjusts off an equalising total; **And** the same input always yields the same bid (deterministic).
- **Level:** unit

#### TST-070 — a full 5-player match runs end to end (REQ-012)

- **Validates:** REQ-012
- **Component:** `src/game/session.ts` + engine
- **Given:** N = 5 and a seeded RNG; **When:** a full 3-round match is played (bidding → tricks → points) through the engine; **Then:** a valid `MatchResult` is produced, every seat played 6 distinct cards, and the points determine the winner.
- **Level:** unit

### Integration Tests (UI)

#### TST-071 — the menu picks the player count and the bidding difficulty (REQ-008 AC1/AC2, REQ-015 AC1/2)

- **Validates:** REQ-008, REQ-015
- **Components:** `src/App.tsx` + `src/play/Menu.tsx`
- **Given:** `<App/>` with no match; **When:** it renders; **Then:** a **player-count** group (default **2**) and a **bidding-difficulty** group (default Expected) are present, plus **Start match** and **How to play**; **And when** the player picks 4 players + Simple and activates **Start match**; **Then:** a match with 4 players begins and the bots bid with the Simple policy.
- **Level:** integration

#### TST-072 — the bidding step shows the hand and only legal bids (REQ-010 AC1, REQ-007 AC2, RVW-400/401)

- **Validates:** REQ-010, REQ-007
- **Components:** `src/play/` bidding step
- **Given:** a round about to start; **When:** the bidding step renders; **Then:** the human's hand is visible, only **legal** bid values are offered, bots bid one at a time (in order), and when the human bids last a **context line** explains the removed equalising value.
- **Level:** integration

#### TST-073 — the table clears into the history panel (REQ-013 AC1/AC2)

- **Validates:** REQ-013
- **Components:** `src/play/PlayPage.tsx` + `TrickHistory`
- **Given:** a live match; **When:** a trick resolves; **Then:** the table holds only the open trick and the finished trick (cards in turn order + winner) appears in the history panel. *(The bot-hand-hiding clause is **TST-035**, not here — RVW-544.)*
- **Level:** integration

#### TST-074 — the points panel shows points/bid + a hit/miss result; tricks on demand (REQ-014, REQ-013 AC3)

- **Validates:** REQ-014, REQ-013
- **Components:** `src/play/` points panel
- **Given:** a round scored; **When:** the panel renders; **Then:** a **Points** column and each player's **Bid** are shown, plus a non-colour **hit/miss** marker; **And** the **Tricks** value is behind a labelled disclosure (`aria-expanded`), collapsed by default; **And** no round-winner display remains.
- **Level:** integration

#### TST-075 — the help teaches the revised rules (REQ-009 AC1–3) — supersedes TST-050/051

- **Validates:** REQ-009
- **Component:** `src/play/HelpScreen.tsx`
- **Given:** `<HelpScreen/>` rendered; **When:** its text is read; **Then:** it contains the ranks `7 8 9 10 J Q K A` (A highest) and the suit order `♥ < ♦ < ♠ < ♣`, states **2–5 players** and **3 rounds**, and explains **round prediction** (bidding, the no-total-hits rule, the leader bids last) and the **points model** (hit = 10 + tricks; the match by points); **And** it includes worked examples (`8♥ vs 7♣ → 8♥`; `8♥ vs 8♣ → 8♣`); **And Back to menu** returns to the menu.
- **Level:** integration

#### TST-076 — the bidding step is accessible and the board is not dimmed (REQ-103, RVW-401/406)

- **Validates:** REQ-103
- **Component:** `src/play/` bidding step
- **Given:** the bidding step; **When:** it opens; **Then:** it is named by purpose ("Bidding"), focus is inside it and trapped, the human's hand remains visible at full contrast, and `Esc` is a **no-op** (bidding is required); **And** the `role="status"` announces the latest bid only.
- **Level:** integration

### Policy Tests

#### TST-077 — the revised rules are not reimplemented in the view (REQ-007 AC6, DEC-027/028/029)

- **Validates:** REQ-007
- **Enforces:** the new `src/play/` modules (bidding, table, history, points panel) import game behaviour **only** from `../game` and reimplement no rule (`compareCards`, `resolveTrick`, `legalBids`, `scoreRound`); no `rank`/`Bid` arithmetic in the view — extending the TST-034/TST-059 import-graph scan to the new modules.
- **Source:** REQ-007 AC6, DEC-027/028/029
- **Tool:** the existing import-graph scan (widened source set)
- **Level:** policy

#### TST-078 — the menu shows the game credit line (REQ-008)

- **Validates:** REQ-008
- **Component:** `src/play/Menu.tsx`
- **Given:** the entry menu; **When:** its rendered text is read; **Then:** it contains "inspired by Neanderthaler, dsvozil".
- **Level:** integration

### Retired / Superseded TSTs

- **TST-009, TST-010, TST-011** — validated REQ-003 (the old round/match scoring), now **retired** (REQ-011 replaces them; TST-067 supersedes).
- **TST-017** — **stays live**, re-scoped to REQ-001/002/005 (only its REQ-003 assertions drop) — RVW-547/584.
- **TST-050, TST-051** — validated REQ-009's old content (values 1–8, the old winner rule) → **superseded by TST-075**.
- **TST-046/047/048/049/052/053/054** — REQ-008/009/103 tests remain valid; TST-046 is extended by TST-071 (the menu now has selectors).

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| seeded RNG fixtures | deterministic shuffle / first leader | `tests/` fixtures |
| 1 000-match simulation (2–5 players) | TST-062 invariants | generated in-test |
| worked trick sequences | TST-063 trick resolution over 2–5 cards | inline in the test |
| bid sequences | TST-066 no-total-hits, incl. the r = 1 boundary | inline in the test |
| scoring fixtures | TST-067 hit/miss + the points tie-break chain | inline in the test |
| bot role samples | TST-068/069 worked cards + bids (both policies) | inline in the test |
| fixture deals (N seats) | deterministic hands for the UI tests (1–5 seats) | inline in the test |
| seeded session RNG | deterministic `startMatch` deals and leaders | inline in the test |
| declared colour-token pairs | the REQ-103 contrast test (incl. the new controls) | `src/theme.ts` |
| **bidding/table fixtures (sprint 5)** | a mid-bidding session + a scored round for the panel tests | inline in the test |
