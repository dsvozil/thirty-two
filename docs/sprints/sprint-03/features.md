# Thirty-Two — Sprint 3 features

> The playable page and its accessibility story · React over the pure `src/game/` session · 109 tests green

This page describes the features added in **sprint 3** of *Thirty-Two*, a browser card duel against a
rule-based bot. Sprint 3 puts the sprint-1 engine and the sprint-2 bot behind a **single browser
screen**: the playable match page, and the accessibility work that makes it usable without a mouse.
Both features sit on the pure, framework-free TypeScript in `src/game/` — the page is a **view-only**
layer that dispatches intents to the new `session.ts` state machine and never holds a rule of its own
(REQ-007 AC5, DEC-001).

| Feature | Rule | Requirement | Module |
|---------|------|-------------|--------|
| Playable match page | U1 | REQ-007 | `src/play/`, `src/game/session.ts` |
| Accessible, keyboard-first play | U2 | REQ-103 | `src/play/`, `src/theme.ts` |

## Playable match page (U1)

The page is a **single browser screen** and the project's only UI, built as a one-way chain **UI →
session → engine**. `PlayPage.tsx` owns the match in one `useReducer` and dispatches intents;
`src/game/session.ts` (DES-005/DEC-017) is the pure state machine (`startMatch` / `playerPlay` /
`botStep`) assembled from the engine's `deck`, `trick`, `turn` and `scoring` functions and the bot's
`decideCard`; the React components only render it. Top to bottom the screen shows the header with
`New match`, the turn/result line, the bot's hand, the table, your hand and the scoreboard.

Play is **sequential**: the leader opens the trick, the follower answers **after seeing the leader's
card**, `resolveTrick` names the winner and the trick winner leads the next (REQ-002, REQ-005). Your
cards are real `<button>`s — clicking or activating one plays it — and the bot then plays
automatically on its turn, after a short pause, through `botStep` → `decideCard`, deciding from public
information only.

The bot's hand is drawn **face-down** by `BotHand` as exactly *r* patterned cards, each a `role="img"`
labelled `face-down card`. Only the **count** is exposed — never a value or suit — so no bot card id
reaches the DOM or any accessible name (REQ-007 AC6). The page therefore cannot leak hidden
information, and the bot's own decisions already respect the same public-information rule (REQ-006
AC3).

The trick is **revealed** on the `Table` — the leader's card and, once the follower has answered, the
follower's card — and the result is printed by the single `role="status"` region, e.g. `7♥ beats 3♥ —
you take the trick`. The **running scoreboard** is a real `<table>` (`aria-label="Scoreboard"`, row
headers `You`/`Bot`, an `R1 R2 R3 Tricks` record); the winner's `Tricks` cell increments by one. At
the last trick of round 3 the session sets `phase: "matchOver"` and the summary shows the **final
result** — for instance `Draw — rounds 1–1, tricks 3–3`, the drawn example of REQ-003. `New match` (a
real `<button>`, accessible name `New match`) starts a fresh match from a new shuffle with a newly
drawn first leader (REQ-005), and is available at any time.

The page holds **no rule logic** (REQ-007 AC5): an import-graph policy test (TST-034, extending the
sprint-1 framework-free scan TST-018) asserts that the play-page modules import game behaviour only
from `src/game/` and reimplement no `compareCards` / `resolveTrick` / `decideCard`. The UI is
view-only over the pure session. All of this runs on the existing suite — **109 tests pass**, and
`src/game/` (engine, bot and the new `session.ts`) sits at **98.13 % line coverage**.

![The play page, top to bottom: the New match header, a status line saying You lead, the bot's hand drawn face-down as a count of cards, the table with the trick's two cards and its result, your hand as playable cards, and the scoreboard with rounds and tricks](features/img/play-page.svg)

*One screen: bot hand face-down, the table, your hand, the scoreboard.*

## Accessible, keyboard-first play (U2)

Accessibility here is a **product-quality choice** (REQ-103, WCAG 2.1 AA) — the page is the project's
only UI and must be usable without a mouse. Four success criteria are in scope: **2.4.7** focus
visible, **1.4.3** contrast, **1.4.11** non-text contrast and **1.4.1** use of colour.

**Keyboard operability.** Every control is a native element: each card is a `<button>`, `New match` is
a `<button>`. Tab reaches them and `Enter` / `Space` activates them (reachability TST-036, activation
TST-037). While it is not your turn the hand is **disabled** — non-focusable and non-clickable —
which also enforces sequential play (REQ-007 AC3).

**Visible focus.** A focused card shows an outline **independent** of the selection cue; the focus
ring and the selected-card inset ring coexist and are told apart by **shape**, not colour (RVW-105).
Because jsdom does not compute CSS, focus **visibility** is a recorded **manual** checklist item
(TST-039/DES-006) — the automated suite proves reachability only.

**Contrast from declared tokens.** The colours live in `src/theme.ts` as **named tokens** (DES-009),
the single artefact the contrast test reads. A unit test (TST-038) computes the WCAG
relative-luminance ratio from those hex values: body **text ≥ 4.5:1** on the background, and the
**card border ≥ 3:1 against both surfaces** a played card touches — the page background **and** the
grey table. That two-surface check is why the border token is the darkened `#8a8a8a`: the preview's
`#949494` passed on white (3.03:1) but failed on the table grey (2.76:1, RVW-101).

**State not by colour alone.** Whose turn it is, the trick result, the match summary and the selected
card are all carried by **text, labels and attributes** — the `role="status"` line and `aria-pressed`
— never by colour alone (WCAG 1.4.1, TST-040).

**One live region.** A **single polite `role="status"` region** (`StatusRegion`, DES-008/RVW-100)
announces whose turn it is and then the trick result and the final summary — one region, so turn and
result never double-announce. On an illegal move the page catches the engine's `RuleError` and shows
a **fixed generic message** in a `role="alert"` region, never interpolating session or hand state, so
an error can never leak a card id (RVW-097/RVW-104). The scoreboard is named, uses `<th scope="row">`
row headers, and the bot's face-down cards expose their **count** — all part of the same accessible
structure.

![The accessibility story in three parts: a card as a keyboard-operable button with a visible focus ring; contrast verified from declared colour tokens (text at least 4.5 to 1, card border at least 3 to 1 on both surfaces); a single role=status live region for the turn and the result](features/img/accessibility.svg)

*Keyboard, contrast, one live region — WCAG 2.1 AA.*
