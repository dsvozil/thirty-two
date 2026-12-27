# Decision Journal

<!-- Append DEC-NNN entries below. Gate/Inform: full format. Auto-tier: logged in decisions-auto.log. -->

### DEC-001 — Framework-free rules module

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** The rules engine lives in a framework-free pure module (`src/game/`), with no React/DOM imports, enforced by a policy test.
- **Context:** Sprint 1 builds the rules engine; the course stack is React, and the core must stay testable and reusable by the future play page (TASK-005) and bot (TASK-004).
- **Options considered:** (A) rules inside React components; (B) framework-free `src/game/` module; (C) a separate npm package.
- **Chosen:** B — framework-free `src/game/` module.
- **Excluded alternative:** C (separate npm package) — over-engineering for a single app; adds workspace/build cost with no present benefit.
- **Rationale:** keeps the logic pure and unit-testable (REQ-102); the play page and bot import the same module unchanged.
- **Consequence horizon:**
  - **Now:** rules are pure functions, testable without the DOM.
  - **3 months:** the UI and the bot consume the module with no rewrite.
  - **1 year:** the rules could be extracted to a package if a second client appears.
- **Reversibility:** Low cost
- **Review trigger:** if the game gains a second client (e.g. a CLI).
- **Traces:**
  - derives_from: [REQ-001, REQ-002, REQ-003, REQ-005]
  - impacts: [DES-001, TASK-001, TASK-002, TASK-003]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-002 — Injected seedable RNG

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** `shuffle` and the random first leader take an injected seedable random generator.
- **Context:** two rules are random (the shuffle and the first leader of the match); the tests must be deterministic.
- **Options considered:** (A) use `Math.random` directly; (B) inject a seedable RNG.
- **Chosen:** B — injected seedable RNG.
- **Excluded alternative:** A (`Math.random`) — makes the random rules impossible to reproduce, giving flaky tests.
- **Rationale:** REQ-001 AC4 (1 000 matches) and REQ-005 AC1 (random first leader) need reproducible randomness.
- **Consequence horizon:**
  - **Now:** deterministic tests for the random rules.
  - **3 months:** the same RNG can seed replays/analysis if wanted.
  - **1 year:** the RNG can be swapped without touching the rules.
- **Reversibility:** Low cost
- **Review trigger:** if randomness is ever supplied by the environment instead of the engine.
- **Traces:**
  - derives_from: [REQ-001, REQ-005]
  - impacts: [DES-002, TASK-001, TASK-002]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-003 — Card model and ordering

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** a card is `{ suit, value }` with a unique id; comparison is by value first, then by suit rank (♥<♦<♠<♣).
- **Context:** the whole rule set depends on a single card model and a single ordering rule.
- **Options considered:** (A) pack a card into one integer (`value*4 + suit`); (B) a structured `{ suit, value }` with a `compareCards` function; (C) parallel value/suit arrays.
- **Chosen:** B — structured card + `compareCards`.
- **Excluded alternative:** A (integer encoding) — opaque and awkward to render in the future UI.
- **Rationale:** matches REQ-002; the card renders directly and `compareCards` is the single source of truth for ordering.
- **Consequence horizon:**
  - **Now:** one card type across the engine.
  - **3 months:** the UI renders `{ suit, value }` with no conversion.
  - **1 year:** the suit order lives in one place if it ever changes.
- **Reversibility:** Low cost
- **Review trigger:** if a trump/ordering variant is added (out of scope today).
- **Traces:**
  - derives_from: [REQ-002]
  - impacts: [DES-003, TASK-002, TASK-003]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-004 — Component diagrams: Mermaid with an ASCII fallback

- **Sprint:** 1
- **Type:** cosmetic
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** Component diagrams are authored in **Mermaid**, with the **ASCII form kept as a fallback**.
- **Context:** the design's component diagram; the repo is public on GitHub (which renders Mermaid natively) and the REQ-004 docs task renders Markdown to HTML. Originally an inform-tier choice (ASCII only) — the user promoted it to a Gate.
- **Options considered:** (A) ASCII only; (B) Mermaid only; (C) Mermaid primary + ASCII fallback.
- **Chosen:** C — Mermaid primary, ASCII fallback.
- **Excluded alternative:** a committed PNG/SVG image — not diffable and drifts from the text source.
- **Rationale:** readable as a real diagram on GitHub and in the HTML page, while staying portable (ASCII) and text-diffable.
- **Consequence horizon:**
  - **Now:** the component diagram renders as a picture on GitHub.
  - **3 months:** the REQ-004 feature page can embed the same Mermaid.
  - **1 year:** diagrams stay text-diffable and maintainable.
- **Reversibility:** Low cost
- **Review trigger:** if the docs renderer drops Mermaid support.
- **Traces:**
  - derives_from: [REQ-004]
  - impacts: []
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-005 — Preview-ahead the sprint-2 play page during sprint 1 (methodology deviation)

- **Sprint:** 1
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:preview
- **Branch:** gse/sprint-01/integration
- **Decision:** Preview the sprint-2 play page (TASK-005) during sprint 1, as a disposable scaffold mockup, instead of skipping PREVIEW.
- **Context:** `/gse:preview` states "Do NOT preview-ahead": favouring just-in-time previews, because future-sprint scope can evolve and it blurs sprint boundaries. Sprint 1 is the rules engine only, with no user-visible artefact, so the standard handling is to skip PREVIEW. The user asked to validate the game-screen direction early.
- **Options considered:** (1) skip PREVIEW (methodology-correct, recommended); (2) preview-ahead the sprint-2 UI now.
- **Chosen:** 2 — preview-ahead, kept as a disposable scaffold (`src/GamePreview.tsx`).
- **Excluded alternative:** a runnable UI wired to real state — set aside because the RulesEngine does not exist yet (sprint 1), so it could not be more than a mockup.
- **Rationale:** the user wanted early feedback on the screen before sprint 2; keeping it a clearly-marked, logic-free scaffold limits the deviation and gives TASK-005 a starting point.
- **Consequence horizon:**
  - **Now:** a disposable preview artefact and a scaffold are on record.
  - **3 months:** TASK-005 (sprint 2) reuses the scaffold as its PRODUCE base.
  - **1 year:** the sprint boundary is documented, so the deviation stays visible.
- **Reversibility:** Low cost
- **Review trigger:** at sprint 2 PRODUCE, confirm the scaffold still matches TASK-005 scope.
- **Traces:**
  - derives_from: [TASK-005]
  - impacts: [TASK-005]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-006 — Preview sample data shows the value-then-suit tie-break

- **Sprint:** 1
- **Type:** cosmetic
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:preview
- **Branch:** gse/sprint-01/integration
- **Decision:** the preview's sample data shows the equal-value tie-break (`5♥` vs `5♣` → the higher suit, clubs, wins) and opens on the `5♣`.
- **Context:** the mockup's sample data shapes what a reviewer validates and what TASK-005 starts from. Originally an inform-tier choice (fixed samples); the user promoted it to a Gate.
- **Options considered:** (1) a plain mid-match sample; (2) the equal-value suit tie-break sample; (3) a round-3 three-card snapshot.
- **Chosen:** 2 — the suit tie-break sample.
- **Excluded alternative:** random sample data — set aside because a preview must be deterministic.
- **Rationale:** makes REQ-002's value-then-suit rule visible at a glance, rather than showing arbitrary cards.
- **Consequence horizon:**
  - **Now:** the preview demonstrates the distinctive rule.
  - **3 months:** the demo can reuse the same scenario.
  - **1 year:** a clearer artefact for onboarding.
- **Reversibility:** Low cost
- **Review trigger:** at TASK-005 if the sample no longer fits the built screen.
- **Traces:**
  - derives_from: [REQ-002]
  - impacts: [TASK-005]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-007 — TASK-001 producer choices (Inform tier)

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-001)
- **Branch:** gse/sprint-01/feat/deck-deal
- **Decision:** low-stakes choices made autonomously by the producer while implementing TASK-001, accepted as-is at closure (P16 Inform-tier summary): (a) seedable PRNG = **mulberry32** (DEC-002 required only "seedable"); (b) module file split `types.ts · rng.ts · deck.ts · index.ts`; (c) a typed **`RuleError`** thrown at the boundary for a bad round / short deck (the RVW-011 contract); (d) test file split `deck.test.ts` / `match.test.ts`.
- **Context:** DEC-002 named the mechanism (injected seedable RNG) but not the algorithm; the design left the intra-module file split to the producer.
- **Options considered:** not applicable (Inform tier).
- **Chosen:** as listed above.
- **Rationale:** smallest deterministic PRNG that fits; one concern per file; typed boundary errors match the design's hardening decision.
- **Reversibility:** Low cost
- **Traces:**
  - derives_from: [TASK-001, DEC-002]
  - impacts: [TASK-001]
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent (accepted by user)

### DEC-008 — Players are identified by an alias; `resolveTrick` signs on the alias

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-002 closure)
- **Branch:** gse/sprint-01/feat/trick-resolution
- **Decision:** every player has an **alias** (a stable identifier); `resolveTrick(leader, leaderCard, followerCard)` takes the leader's alias and returns the **winner's alias**. Adding a player later means adding its alias — the engine does not assume exactly two fixed players.
- **Context:** the producer's `resolveTrick(leaderCard, followerCard, leader = "human")` worked but kept a silent default; the user asked for a general alias-based identity so further players can be added in later sprints.
- **Options considered:** (1) keep the optional `leader` default; (2) make the leader a required fixed `Player` union; (3) return the winning card; (chosen) an alias-based identity.
- **Chosen:** alias-based identity — `PlayerId` alias; `resolveTrick` takes and returns an alias.
- **Excluded alternative:** the optional `leader = "human"` default — set aside because a 2-arg call on a bot-led trick silently attributes the win to the human.
- **Rationale:** removes the silent default, matches REQ-005 (the leader varies), and keeps the engine open to more players later.
- **Consequence horizon:**
  - **Now:** `resolveTrick` uses aliases; the two current players use aliases `human` and `bot`.
  - **3 months:** a new player only needs a new alias — no signature change.
  - **1 year:** the engine stays player-count agnostic.
- **Reversibility:** Low cost
- **Review trigger:** when a third player is actually added (the deal/round structure will then need its own decision).
- **Traces:**
  - derives_from: [TASK-002, REQ-005]
  - impacts: [DES-003, TASK-002, TASK-003]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-009 — Player aliases are `Player1`…`PlayerN` (role-agnostic); display names are a later layer

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-003 closure)
- **Decision:** the engine identifies players by role-agnostic aliases **`Player1`, `Player2`, … `PlayerN`** — an alias says nothing about bot vs human. The two current players are `Player1` and `Player2`. A **later feature** will let players choose their own display names while the alias stays the internal identity. (Refines DEC-008, which introduced aliases but used `human`/`bot`.)
- **Context:** the producer used `'human'`/`'bot'` aliases and an `otherPlayer` helper; the user wants aliases that carry no role, so more players can be added (`Player3`…`PlayerN`) and so display names can be layered on later.
- **Options considered:** (1) keep `human`/`bot`; (2) role-agnostic `PlayerN` aliases.
- **Chosen:** 2 — `PlayerN` aliases.
- **Excluded alternative:** keeping `human`/`bot` — bakes a role into the engine identity and blocks adding players.
- **Rationale:** role-agnostic and extensible; a display name (later) maps to an alias without changing the engine.
- **Consequence horizon:**
  - **Now:** aliases are `Player1`/`Player2`; the helper returns the other alias.
  - **3 months:** `Player3`… can be added with no signature change.
  - **1 year:** chosen display names sit on top of stable aliases.
- **Reversibility:** Low cost
- **Review trigger:** when the display-name feature is planned, or a third player is added.
- **Traces:**
  - derives_from: [DEC-008, TASK-002, TASK-003]
  - impacts: [DES-003, TASK-001, TASK-002, TASK-003, TASK-011]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-010 — TASK-010 producer choices (Inform tier)

- **Sprint:** 1
- **Type:** cosmetic
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-010)
- **Branch:** gse/sprint-01/docs/feature-doc
- **Decision:** low-stakes choices made autonomously for the sprint feature document, accepted as-is at closure (P16 Inform-tier summary): (a) **no new dependency** — the Markdown→HTML renderer is a pure-JS Node script (`tools/render-features.mjs`), `package.json` unchanged; (b) feature diagrams are **SVG**, not PNG; (c) a `(R#)` heading suffix renders as a tag pill so the source Markdown stays free of raw HTML; (d) a **TST-019 correction** decoding HTML entities (`&amp;`→`&`) in the heading check — the assertion strength is unchanged.
- **Context:** REQ-004 requires a Markdown source, a rendered HTML page with one `<img>` per feature, and committed SVG/PNG images. The project's "zero new technology" stance pushed the renderer to be dependency-free.
- **Options considered:** not applicable (Inform tier). (Considered implicitly: a dev-only markdown library vs a pure-JS constrained renderer.)
- **Chosen:** as listed above (dependency-free renderer; SVG).
- **Rationale:** keeps the module dependency-free and the artefact portable; SVG is text-diffable and renders anywhere.
- **Reversibility:** Low cost
- **Traces:**
  - derives_from: [TASK-010, REQ-004]
  - impacts: [TASK-010]
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent (accepted by user)

### DEC-011 — Accept RVW-039: keep the preview scaffold in `src/` as the TASK-005 base

- **Sprint:** 1
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:fix (RVW-039 resolution)
- **Branch:** gse/sprint-01/integration
- **Decision:** keep the DEC-005 preview scaffold (`src/GamePreview.tsx`, `src/GamePreviewMain.tsx`, `preview.html`) in `src/` as the PRODUCE base for TASK-005, and accept RVW-039 as a **documented, bounded** deviation.
- **Context:** the review found sprint-2 UI code (interactive React, unreferenced, untested) inside sprint 1's diff, with no owner/removal plan and an empty `coherence.scope_changes`.
- **Options considered:** (1) keep + accept; (2) relocate under `docs/sprints/sprint-01/preview/`; (3) revert/delete.
- **Chosen:** 1 — keep + accept.
- **Excluded alternative:** relocate to `docs/` — set aside because the scaffold's purpose is to be the PRODUCE base for a `src/` component; a relocation adds a copy step for no real isolation benefit.
- **Rationale:** DEC-005 already sanctioned the deviation; `coherence.scope_changes` now records it; TASK-005 owns the scaffold next and will replace the placeholders.
- **Consequence horizon:**
  - **Now:** `src/` carries the preview scaffold, unreferenced by the app bundle.
  - **3 months:** TASK-005 turns it into the real play page.
  - **1 year:** negligible — it is replaced or absorbed.
- **Reversibility:** Low cost
- **Review trigger:** if TASK-005 is descoped, delete the scaffold.
- **Traces:**
  - derives_from: [RVW-039, DEC-005]
  - impacts: [TASK-005]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-012 — Advisor ticket #1 declined; sprint order swapped (bot before the page)

- **Sprint:** 2
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:plan
- **Branch:** gse/sprint-02/integration
- **Decision:** decline advisor ticket #1 and **swap the sprint order** — the **bot (TASK-004) is built in sprint 2**, the **playable page (TASK-005) in sprint 3** — so the page has its opponent when it is built. This supersedes the card's Sprint slicing (which had the page in sprint 2 and the bot in sprint 3).
- **Context:** advisor ticket #1 observed that TASK-005's acceptance criterion ("a full match played end to end against the bot") cannot be met while the bot is a later sprint.
- **Options considered:** (1) decline + reorder (bot first); (2) build the page against a placeholder opponent in sprint 2; (3) pull the bot into sprint 2 alongside the page (over budget).
- **Chosen:** 1 — decline + reorder.
- **Excluded alternative:** a placeholder opponent — set aside because the user prefers the real rule-based bot before the UI, so the page is genuinely testable end-to-end when it lands.
- **Rationale:** ordering the dependency first removes the gap without a throwaway stub and keeps each sprint within budget.
- **Consequence horizon:**
  - **Now:** sprint 2 delivers the bot heuristic; the page moves to sprint 3.
  - **3 months:** the page plays the real bot from day one.
  - **1 year:** no lasting effect.
- **Reversibility:** Low cost
- **Review trigger:** if the demo needs the page earlier, the sprints can be re-ordered again.
- **Traces:**
  - derives_from: [TASK-004, TASK-005]
  - impacts: [TASK-004, TASK-005]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-013 — The bot is a stateless pure strategy function

- **Sprint:** 2
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-02/integration
- **Decision:** the bot is a **pure, stateless function** `decideCard(input: BotInput): Card` (framework-free, public-information only); the played-card *memory* refinement is deferred to TASK-015 (difficulty).
- **Context:** sprint 2 builds the opponent (REQ-006); it must be deterministic, testable, legal, and must never read the opponent's hand.
- **Options considered:** (1) a stateful bot object/class; (2) a pure function over `{ hand, unseen, playedCard? }`.
- **Chosen:** 2 — a pure function.
- **Excluded alternative:** a stateful bot object — set aside: the baseline needs no state, and a pure function is trivially testable (matches REQ-006 AC3 and DEC-001).
- **Rationale:** public-information-only is enforced by the *input shape* (the bot receives the unseen set, not the opponent's hand); the function is framework-free.
- **Consequence horizon:**
  - **Now:** one pure function + `meanValue`.
  - **3 months:** the difficulty parameter (TASK-015) adds data, not state.
  - **1 year:** the bot stays swappable behind the same contract (e.g. the LLM opponent, TASK-009).
- **Reversibility:** Low cost
- **Review trigger:** if the bot ever needs memory (difficulty) or the LLM opponent lands.
- **Traces:**
  - derives_from: [REQ-006]
  - impacts: [DES-004, TASK-004]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-014 — TASK-004 producer choices (Inform tier)

- **Sprint:** 2
- **Type:** architectural
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-004)
- **Branch:** gse/sprint-02/feat/bot
- **Decision:** low-stakes choices made autonomously while implementing the bot, accepted as-is at closure (P16): (a) a local `lowestOf` helper in `bot.ts` rather than importing `play.ts`'s `lowestCard` — keeps the module coupled only to `types` + `trick`; (b) `meanValue([])` returns `0` with a documented rationale (the branch is unreachable in play, per REQ-006 AC5, and is the module's one uncovered line).
- **Context:** the bot needed a minimum-card helper and a mean over a possibly-empty set (never empty when leading, per REQ-006).
- **Reversibility:** Low cost
- **Traces:**
  - derives_from: [TASK-004, REQ-006]
  - impacts: [TASK-004]
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent (accepted by user)

### DEC-015 — TASK-014 producer choices (Inform tier)

- **Sprint:** 2
- **Type:** cosmetic
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-014)
- **Branch:** gse/sprint-02/docs/feature-doc
- **Decision:** low-stakes choices made autonomously while producing the sprint-2 feature document, accepted as-is at closure (P16): (a) reused `tools/render-features.mjs`'s existing `[input] [output]` CLI — no script change; (b) **one** section for the bot (REQ-004: one section per *feature*, not per role); (c) tagged the section `R4` to match sprint 1's convention; (d) generalised the doc-contract test **in place** with a `SPRINTS` table rather than adding a sibling file; (e) the doc's "59 tests green" figure was verified against the final run before commit (the sprint-1 count-drift lesson applied).
- **Context:** the recurring per-sprint doc (REQ-004) is a sprint-2 instance of the sprint-1 pattern.
- **Reversibility:** Low cost
- **Traces:**
  - derives_from: [TASK-014, REQ-004]
  - impacts: [TASK-014]
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent (accepted by user)

### DEC-016 — Accept advisor #2: push every branch at each sprint's end

- **Sprint:** 3
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:plan
- **Branch:** gse/sprint-03/integration
- **Decision:** adopt `git push --all origin` **at each sprint's end** — run at `/gse:deliver` after the merge into `main` and **before** the branch/worktree cleanup — so the sprint's branches, `main` and the tags are all backed up on `origin`. Also push every branch now.
- **Context:** advisor ticket #2 observed that during a sprint the code and tests live only on local `integration`/feature branches and reach GitHub only at delivery, so there is no mid-sprint backup. The course brief (step 6) says the same ("push every branch … after each sprint").
- **Options considered:** (1) push branches during the sprint at every activity close; (2) push all branches at each sprint's end (**chosen**); (3) decline.
- **Chosen:** 2 — push all branches at each sprint's end.
- **Excluded alternative:** pushing at every activity close — set aside as noisy; one push per sprint end matches the course and the advisor's concern.
- **Rationale:** delivers the backup benefit without per-activity churn; the branches still exist at that moment (cleanup is after).
- **Consequence horizon:**
  - **Now:** sprint branches are pushed before cleanup.
  - **3 months:** GitHub always holds the latest sprint's work.
  - **1 year:** no lasting effect.
- **Reversibility:** Low cost
- **Review trigger:** if push churn becomes noisy, revisit.
- **Traces:**
  - derives_from: [TASK-006]
  - impacts: []
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-017 — Interactive match orchestration as a pure session module

- **Sprint:** 3
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-03/integration
- **Decision:** the interactive match (start, player plays, bot answers, round/score roll-ups) lives in a new **pure, framework-free** module `src/game/session.ts` (`startMatch` / `playerPlay` / `botStep`); the React page is view-only and dispatches intents to it.
- **Context:** `src/game/` ships `playRound`/`playMatch` — auto-players that run a whole round/match to completion — but an interactive page must **step** the match. REQ-007 AC5 forbids any rule logic in the UI, so the stepping must live in `src/game/`. Where it lives was the key sprint-3 architectural choice.
- **Options considered:** (A) a new pure `src/game/session.ts`; (B) a React reducer/hook in `src/` calling engine primitives; (C) extend `play.ts` with a step-wise driver.
- **Chosen:** A — a new pure `src/game/session.ts`.
- **Excluded alternative:** B (UI-side reducer) — the turn/round sequencing is game logic; placing it in the UI would satisfy AC5 by review only, not by structure, and would re-open the DEC-001 boundary.
- **Rationale:** keeps the DEC-001 boundary intact (UI → engine only), makes the interactive path unit-testable like the engine, and lets the import-graph policy test enforce it.
- **Consequence horizon:**
  - **Now:** one small pure module + tests; the UI stays thin.
  - **3 months:** the interactive path is testable without the DOM; the bot/LLM swap (TASK-009) touches only the session's policy seam.
  - **1 year:** the same session shape could drive another front end.
- **Reversibility:** Medium cost
- **Review trigger:** if the session duplicates logic already in `play.ts` (candidate for a shared core), revisit.
- **Traces:**
  - derives_from: [REQ-007, DEC-001]
  - impacts: [DES-005, TASK-005]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-018 — No new dependency for the play page's accessibility checks

- **Sprint:** 3
- **Type:** technology
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-03/integration
- **Decision:** REQ-103 is verified **without a new dependency** — keyboard reachability via Testing Library; contrast via an in-repo WCAG-luminance unit test over the declared token pairs; focus **visibility** recorded as a documented manual checklist item (jsdom cannot compute CSS).
- **Context:** REQ-103 (Must) requires keyboard operability, a visible focus ring and contrast ratios. jsdom cannot observe a CSS focus ring; the obvious remedy is axe-core, but the course stack is "zero new technology" and the sprint budget is 4/4.
- **Options considered:** (A) no new dependency (in-repo contrast test + manual focus-visibility check); (B) add axe-core (+ a vitest adapter) as a dev dependency.
- **Chosen:** A — no new dependency.
- **Excluded alternative:** B (axe-core) — a genuinely broader automated scan, set aside for the zero-new-technology constraint and the budget; revisit if accessibility grows beyond this single page.
- **Rationale:** honest scope — the design states what is automated (keys, contrast) and what is manual (focus visibility), rather than claiming jsdom asserts what it cannot.
- **Consequence horizon:**
  - **Now:** no dependency, budget unchanged; a small manual step in the review.
  - **3 months:** if more pages appear, reconsider axe-core.
  - **1 year:** no lasting effect.
- **Reversibility:** Low cost
- **Review trigger:** a second UI page, or a course requirement for automated a11y.
- **Traces:**
  - derives_from: [REQ-103]
  - impacts: [DES-006, TASK-005, TASK-017]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-019 — The play page replaces the starter App entry

- **Sprint:** 3
- **Type:** scope-shaping
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-03/integration
- **Decision:** `src/App.tsx` renders the play page (the `GamePreview` scaffold retires); the starter "Items" screen and its `api.ts`/server are left in place but unreferenced, pending the deploy sprint (TASK-006).
- **Context:** the course starter ships an example "Items" page wired to an express API; the project is an offline in-browser game (REQ-101) and needs the game to be the app.
- **Options considered:** (A) repurpose `App.tsx` for the play page, leave the starter files; (B) repurpose App and delete the unused starter api/server now.
- **Chosen:** A — repurpose App, leave the starter files.
- **Excluded alternative:** B — deleting the server now is out of sprint-3 scope (deploy is deferred to TASK-006) and risks breaking the build script.
- **Rationale:** smallest change that makes the game the app; starter cleanup folds into the deploy task.
- **Consequence horizon:**
  - **Now:** the app shows the game.
  - **3 months:** the starter files are removed at the deploy sprint.
  - **1 year:** no lasting effect.
- **Reversibility:** Low cost
- **Review trigger:** at TASK-006 (deploy), remove the unused starter files.
- **Traces:**
  - derives_from: [REQ-007]
  - impacts: [DES-007, TASK-005, TASK-006]
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent

### DEC-020 — Execute the reverse-trace check at DELIVER, don't just record it (fix for RVW-107)

- **Sprint:** 3
- **Type:** methodology-deviation
- **Tier:** Inform
- **Date:** 2026-12-10
- **Activity:** /gse:fix
- **Branch:** gse/sprint-03/fix/rvw-107
- **Decision:** the reverse-trace requirement (every active REQ's `tested_by` bullet + Traceability-Matrix row non-empty, and every carried design section matching the code) becomes an **executed pre-DELIVER preflight**: at `/gse:deliver` Step 1 the orchestrator runs `python3 tools/project-audit.py --check traceability` plus a reverse-link scan, and blocks on any active REQ with an empty reverse link. `config.yaml → review.custom_checks` now names this check as executed, not merely recorded.
- **Context:** RVW-107 (HIGH) — the sprint-2 compound recorded this corrective action, `reqs.md:235` repeated it, and `config.yaml` even carried the custom_check — yet REQ-007/REQ-103 shipped with empty reverse links for a **third** sprint. The defect was not a missing rule; it was that a recorded rule was never run. The methodology treats "recorded" as if it were "implemented".
- **Options considered:** (A) record the lesson again; (B) make the existing check an executed DELIVER preflight (project-audit + reverse-link scan); (C) a git pre-push hook.
- **Chosen:** B — execute the check that already existed.
- **Excluded alternative:** C (a git hook) — heavier for a course project and fires at the wrong moment (push, not delivery); B runs exactly when traceability matters.
- **Rationale:** a step that runs cannot be forgotten; the check is cheap, read-only and already partially built (`project-audit.py`).
- **Consequence horizon:**
  - **Now:** REQ-007/REQ-103 reverse links are synced; the check runs at DELIVER.
  - **3 months:** reverse-trace drift is caught at delivery, not discovered after.
  - **1 year:** the traceability guarantee is mechanical rather than aspirational.
- **Reversibility:** Low cost
- **Review trigger:** if the check proves noisy or slow, refine it.
- **Traces:**
  - derives_from: [RVW-107, RVW-108]
  - impacts: []
  - supersedes: []
- **Status:** accepted
- **Decided by:** agent

### DEC-021 — Advisor ticket #4 accepted: the v0.3.0 typecheck defect is a must-fix, and DELIVER runs the typecheck

- **Sprint:** 4
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:plan
- **Branch:** gse/sprint-04/integration
- **Decision:** accept advisor ticket #4 — fix the `npm run typecheck` defect on v0.3.0 (4 TS2322 errors in `tests/theme.test.ts`, introduced by the sprint-3 fix `e75929a`), and add `npm run typecheck` to the DELIVER preflight (the config custom_check, next to the DEC-020 reverse-trace check) so a type error cannot ship again. Tracked as **TASK-023**.
- **Context:** a fix made *after* TCP-003's "typecheck: clean" broke the type-check; vitest does not type-check and `npm run build` compiles only the server sources, so nothing caught it before delivery. One line of the sprint-3 delivery evidence is no longer true.
- **Options considered:** (A) accept into sprint 4; (B) keep in the pool; (C) decline.
- **Chosen:** A — accept into sprint 4 (as recommended by the agent).
- **Excluded alternative:** C (decline) — the defect is on a *delivered* release; leaving it means the next test refactor has no type safety net.
- **Rationale:** cheap (1 point), restores a true delivery-evidence line, and turns a recurring evidence gap (checks run before the last change) into an executed gate.
- **Consequence horizon:**
  - **Now:** `npm run typecheck` is green; DELIVER runs it.
  - **3 months:** type errors are caught at delivery, not after.
  - **1 year:** the evidence claim is mechanical.
- **Reversibility:** Low cost
- **Review trigger:** if the DELIVER preflight grows slow.
- **Traces:**
  - derives_from: [REQ-102]
  - impacts: [TASK-023]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-022 — Advisor ticket #3 accepted, reframed: TASK-006 is delivered (the deploy is live); the leftovers move to TASK-022

- **Sprint:** 4
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:plan
- **Branch:** gse/sprint-04/integration
- **Decision:** accept advisor #3's intent but reframe it — the deploy was performed **out-of-band** on 2026-12-10 (`/gse:deploy` → the shared server, `https://miniproject-v07.gse.streamtex.org`, healthy, Coolify built the course Dockerfile), so **TASK-006's acceptance criterion is met** and TASK-006 is marked `delivered`. Its residual (the RVW-096 starter-API cleanup: `server/`, `src/api.ts`, the unauthenticated `/api/items`) is folded into **TASK-022**, which already carried the sprint-3 cleanups.
- **Context:** advisor #3 (written against `origin/main` at `34a2942`) said "the deploy left sprint 3 — take it first in sprint 4". It could not see the out-of-band deploy (and no `.gse/deploy.json` is committed). The *advice* — secure the demo deploy and its leftovers — is honoured; the *letter* (a full deploy task) is already satisfied.
- **Options considered:** (A) accept as recommended (reframed); (B) accept #4 only and decline #3; (C) keep both in the pool.
- **Chosen:** A.
- **Excluded alternative:** B (decline #3) — it would drop the RVW-096 security-surface cleanup that TASK-006 owned.
- **Rationale:** records the real deploy state honestly, keeps the security cleanup, and frees the sprint budget for the defect + discoverability work.
- **Consequence horizon:**
  - **Now:** TASK-006 closed as delivered; TASK-022 owns the starter-API cleanup.
  - **3 months:** the shipped artefact's API surface is cleaned.
  - **1 year:** no lasting effect.
- **Reversibility:** Low cost
- **Review trigger:** at TASK-022.
- **Traces:**
  - derives_from: [RVW-096]
  - impacts: [TASK-006, TASK-022]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-023 — The menu and help are overlays over a preserved board

- **Sprint:** 4
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-04/integration
- **Decision:** `src/App.tsx` owns a single `Screen = 'menu' | 'help' | null` state; `Menu` and `HelpScreen` render as an **overlay** on top of a mounted `PlayPage`. The match is **preserved** behind the overlay and resumes when it closes (a pause menu); the overlay is a modal surface (focus trap + Esc). **No router**, no new dependency.
- **Context:** sprint 4 adds a main menu (REQ-008) and a help screen (REQ-009) to an app that currently renders `PlayPage` directly. The user proposed an overlay rather than a screen swap — it preserves the match and needs no routing.
- **Options considered:** (A) an overlay over the live board (chosen); (B) a `screen` state machine that swaps the view (discards the match); (C) a router — rejected (a new dependency, DEC-018).
- **Chosen:** A — an overlay, match preserved.
- **Excluded alternative:** B (screen swap) — it would make "return to the menu" destructive (REQ-008 AC5 originally said "discarded"); an overlay keeps the board and is simpler.
- **Rationale:** the board keeps its state, the UI stays view-only, the overlay is testable by role, and the zero-new-technology rule holds. REQ-008 was amended ("discarded" → "preserved / resumes").
- **Consequence horizon:**
  - **Now:** the menu/help float over the board; the match survives a menu visit.
  - **3 months:** a pause menu is the natural home for future settings (TASK-011 names, TASK-015 difficulty).
  - **1 year:** the overlay layer scales to more panels without a router.
- **Reversibility:** Low cost
- **Review trigger:** if a second-level navigation (e.g. settings → sub-page) appears, revisit the no-router choice.
- **Traces:**
  - derives_from: [REQ-008, REQ-009, OQ-004]
  - impacts: [DES-010, TASK-020, TASK-021]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-024 — The starter API is stripped from the express server, which stays as the static host

- **Sprint:** 4
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-04/integration
- **Decision:** delete `server/db.ts` and `src/api.ts`; remove the `/api/*` routes so `server/app.ts` is **static-only** (no database, no write endpoint); `server/index.ts` keeps serving `dist/client` with the SPA fallback on `PORT` (default 3000). **express stays** as the static file server — and remains the sole runtime dependency. `npm start`, the course Dockerfile and the deploy contract are unchanged.
- **Context:** RVW-096/REQ-105 require the unauthenticated starter API (a `POST /api/items` write route) out of the shipped artefact. The live deploy works because `npm start` runs the express server (the course webapp-ts Dockerfile's `START_CMD`, health check on port 3000) — so the serving layer must keep working.
- **Options considered:** (A) replace express with a hand-written minimal Node `http` static server; (B) **keep express, strip the API** (chosen); (C) build a Vite static bundle and serve it with nginx (a new Dockerfile).
- **Chosen:** B — keep express as the static host, remove the API.
- **Excluded alternative:** A (a hand-written static server) — it removes the express dependency but adds a hand-rolled static-file server, i.e. a new attack surface (path traversal, MIME handling) to own and test for no functional gain; C (nginx) — it diverges from the course Node convention and changes the deployed port (3000 → 80), forcing a Coolify reconfiguration and a redeploy.
- **Rationale:** the smallest change that removes the unauthenticated surface: `express.static` + its SPA fallback are already path-safe and battle-tested, the deploy contract is untouched (zero deploy risk), and no new code owns static-file serving.
- **Consequence horizon:**
  - **Now:** `/api/items` is gone; the app is served exactly as before.
  - **3 months:** express remains (accepted) — a known, low-cost dependency kept for static serving.
  - **1 year:** no lasting effect; if a server-side feature ever appears, the dependency is already there.
- **Reversibility:** Low cost
- **Review trigger:** if express's static host is ever replaced (e.g. a CDN or a static host in front), revisit.
- **Traces:**
  - derives_from: [REQ-105, RVW-096, TASK-006]
  - impacts: [DES-011, TASK-022]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-025 — Postpone the sprint-4 fix and defer DELIVER (methodology deviation)

- **Sprint:** 4
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:fix
- **Branch:** gse/sprint-04/integration
- **Decision:** the 10 HIGH+MEDIUM (and 17 LOW) sprint-4 review findings are **not fixed now** — the FIX activity is postponed and the findings are carried by **TASK-024** for a later, rules-settled sprint. **The sprint IS delivered with those findings open** — the user's explicit override of the deliver guardrails (the four TASKs are `fixing`, not `reviewed`; and REQ-008/009/104/105's reverse links are empty — RVW-159, the 4th recurrence). Sprint 4 is tagged **v0.4.0**; its release notes list the accepted findings.
- **Context:** the user's rationale — the game rules may change in a further sprint (the common 7→A deck, TASK-019; prediction, TASK-007/008), which would rewrite the help content. The orchestrator's analysis: only the **help copy** (RVW-178 + the worked examples) is rules-coupled; the other nine HIGH/MEDIUM findings (the traceability HIGH, the accessibility, safety, test-honesty, design-contract and server items) are **rules-independent** and would not be invalidated. The user chose to postpone all of them nonetheless.
- **Options considered:** (A) fix the rules-independent findings now and postpone only the help copy; (B) postpone all; (C) fix only the HIGH.
- **Chosen:** B — postpone all.
- **Excluded alternative:** A (fix the rules-independent ones now) — it would have kept DELIVER unblocked and closed the 4th traceability recurrence; set aside by the user.
- **Rationale:** the user prefers to absorb the whole fix into a later sprint when the rules are settled, rather than fix now and re-touch.
- **Consequence horizon:**
  - **Now:** the four TASKs are delivered from `fixing` (the override); the 10 HIGH/MEDIUM findings ship **open** and are listed in the release notes.
  - **3 months:** TASK-024 clears the findings (including the 4th recurrence's traceability) in a rules-settled sprint.
  - **1 year:** if TASK-024 is never taken, the traceability defect (the HIGH) persists — the DELIVER gate will keep warning on it.
- **Reversibility:** Low cost
- **Review trigger:** at the next `/gse:plan`, prioritise TASK-024 (especially RVW-159, the HIGH — it is rules-independent).
- **Traces:**
  - derives_from: [RVW-159, RVW-168]
  - impacts: [TASK-024]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-026 — Sprint 5 scope: an 11-point rules-revision sprint (over-budget override) + TASK-028 parked

- **Sprint:** 5
- **Type:** budget-override
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:plan --strategic
- **Branch:** gse/sprint-05/integration
- **Decision:** Sprint 5 selects **five tasks totalling 11 complexity points against a budget of 4** — a deliberate **Hard guardrail override**. Tasks: **TASK-019** (common deck 7→A, 3) · **TASK-025** (up to five players, 3) · **TASK-007** (round prediction, 3) · **TASK-026** (trick history, 1) · **TASK-027** (points panel, 1). **TASK-028** (online multiplayer) is **parked** in the pool for its own epic sprint.
- **Context:** the user's `docs/plan_sprint5.md` named TASK-007 + TASK-019; `docs/moreideas.md` added four ideas, captured as TASK-025..028. The user asked to include the whole set. The orchestrator and the coach flagged the over-commit: velocity is a stable 4 pts/sprint across four sprints; the sprint contains a ~9-point engine rewrite (TASK-019 + TASK-025 + TASK-007); TASK-027 depends on TASK-007; and TASK-028 contradicts INT-001 (client-only) and needs its own security review.
- **Options considered:** (A) spread across two sprints (orchestrator + coach recommended); (B) all five now, accept over-budget; (C) all five now + durably raise `budget_per_sprint` to 11; (D) discuss.
- **Chosen:** B — all five now, over-budget accepted as a one-off.
- **Excluded alternative:** A (spread across two sprints) — it would have kept each sprint within the four-sprint 4-point calibration and reduced the engine-rewrite risk; set aside by the user.
- **Rationale:** the user prefers to land the whole "rules revision + table UX" set in one sprint rather than sequence it.
- **Consequence horizon:**
  - **Now:** Sprint 5 carries 11 pts against a budget of 4 (275 %); REVIEW will flag the over-budget; the riskiest deliverable (the N-player engine) lands first.
  - **3 months:** if the sprint proves too large, partial delivery and a carryover to Sprint 6 are the fallback (the plan orders the tasks so the rules core lands first).
  - **1 year:** the 4-point calibration history is a signal to re-anchor if over-budget sprints recur.
- **Reversibility:** Low cost (tactical replan can defer tasks to Sprint 6).
- **Review trigger:** at REVIEW, confirm the sprint did not silently drop scope; if more than one task is unfinished, run `/gse:plan --tactical`.
- **Traces:**
  - derives_from: []
  - impacts: [TASK-019, TASK-025, TASK-007, TASK-026, TASK-027]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-027 — The deck is a numeric rank 7..14 (10=10, J=11, Q=12, K=13, A=14) with a display label

- **Sprint:** 5
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design (resolves OQ-006)
- **Branch:** gse/sprint-05/integration
- **Decision:** the engine's `CardValue` ordinal `1..8` is replaced by a numeric **`Rank = 7..14`** (10=10, J=11, Q=12, K=13, A=14); a `rankLabel(rank)` maps a rank to its display (`'7'`…`'10'`, `'J'`, `'Q'`, `'K'`, `'A'`) and card ids become `rankLabel + suit` (`"7H"`, `"JH"`, `"AH"`). `compareCards` and the bot's mean stay numeric over the rank.
- **Context:** REQ-001/REQ-002 now require the common 7–A deck; the engine held abstract values 1–8. The comparison RULE is unchanged — only the representation and the labels.
- **Options considered:** (A) numeric rank 7..14 + label; (B) keep the ordinal 1..8 and add a display label; (C) a string rank union `'7'..'A'` with an order map.
- **Chosen:** A — numeric rank 7..14.
- **Excluded alternative:** B (keep the ordinal 1..8) — the internal value would stop equalling the shown rank (value 1 displays as "7"), a maintenance wart a reviewer flags; C was rejected as comparison would move from arithmetic to a lookup for no readability gain at this size.
- **Rationale:** the model matches the domain (a card has a rank 7–A); comparison and the bot mean stay simple arithmetic; the churn (fixtures moving from 1–8 to 7–14, plus the label map) is mechanical and the engine is being rewritten for N players anyway.
- **Consequence horizon:**
  - **Now:** every card fixture and card-id assertion moves to ranks 7–14; `rankLabel` is new; the UI renders ranks (including `10`).
  - **3 months:** the "values 1–8" language is gone from the code, docs and help.
  - **1 year:** the rank model is stable and matches a standard deck, easing a future suit/rank change.
- **Reversibility:** Medium cost (fixtures + label layer; no rule logic).
- **Review trigger:** if a future variable-size deck (e.g. 6–A) needs non-contiguous ranks, revisit the numeric union.
- **Traces:**
  - derives_from: [OQ-006, REQ-001, REQ-002]
  - impacts: [DES-013, TASK-019]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-028 — The engine generalises in place to 2–5 players

- **Sprint:** 5
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-05/integration
- **Decision:** the rule engine generalises **in place** from two hard-coded aliases (`Player1`/`Player2`) to an **N-player table** (2–5): a deal is a `Record<PlayerId, readonly Card[]>`; a `Trick` records the played cards **in turn order**; `resolveTrick` returns the single highest card's owner; turn order **rotates** around the table; the session tracks all seats.
- **Context:** REQ-012 requires matches of 2–5 players; REQ-002/REQ-005 generalise the trick and turn order.
- **Options considered:** (A) generalise the engine in place to N players; (B) keep the two-player engine and add an N-player shim on top.
- **Chosen:** A — generalise in place.
- **Excluded alternative:** B (a shim) — it would duplicate the trick/rotation logic and break the single-source-of-truth engine (DEC-001), inviting drift.
- **Rationale:** one engine, one rule set; the two-player case is N=2, so no behaviour is lost.
- **Consequence horizon:**
  - **Now:** the engine types and the session change; all engine tests are re-run over N=2..5.
  - **3 months:** further table features (5-player scoring, more rounds) build on the general engine.
  - **1 year:** the engine stays the single source of truth (DEC-001) with no duplicate rule paths.
- **Reversibility:** High cost (the core engine + session + UI).
- **Review trigger:** if the N-player generalisation proves to complicate the two-player hot path, revisit.
- **Traces:**
  - derives_from: [REQ-012, REQ-001, REQ-002, REQ-005]
  - impacts: [DES-014, TASK-025]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-029 — Round prediction: a bidding phase and a points-based match

- **Sprint:** 5
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-05/integration
- **Decision:** the session gains a **bidding phase** before each round (`Phase` gains `bidding`); each player holds a `Bid`; bidding runs from the leader's left to the leader (the leader last) and the **last bidder cannot make the total equal the tricks available** (no-total-hits; the UI never offers that value, the engine rejects it with `RuleError`). Scoring becomes **points**: a hit = 10 + tricks, a miss = tricks; points sum over rounds; the match result is by points (tie → most tricks → draw). REQ-003's round/match scoring is retired.
- **Context:** REQ-010/REQ-011 (round prediction + the points model); the trick winner is still needed to set the next leader, but the match no longer scores round wins.
- **Options considered:** (A) a bidding phase in the session + points scoring (retire REQ-003); (B) keep the rounds/tricks match result and add points as a parallel display.
- **Chosen:** A.
- **Excluded alternative:** B (keep the old match scoring) — it contradicts the elicitation (the match is won by points) and would leave two competing winners, the exact confusion REQ-011 removes.
- **Rationale:** one scoring model; the bidding phase is a small, testable extension of the existing phase machine (DES-005).
- **Consequence horizon:**
  - **Now:** the session state machine and scoring change; REQ-003's tests (TST-009..011) are retired.
  - **3 months:** the points model is the single match outcome; the history/points panels read it.
  - **1 year:** prediction is the game's scoring core; a future difficulty/rounds change builds on it.
- **Reversibility:** High cost (scoring is pervasive).
- **Review trigger:** if the no-total-hits rule proves confusing for 2 players, revisit its boundary (RVW-304).
- **Traces:**
  - derives_from: [REQ-010, REQ-011, REQ-003]
  - impacts: [DES-015, TASK-007]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user

### DEC-030 — Two deterministic bot bid policies behind a bidding-difficulty setting

- **Sprint:** 5
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design (resolves OQ-005)
- **Branch:** gse/sprint-05/integration
- **Decision:** the bot has **two deterministic bid policies** — **expected-tricks** (the count of its cards whose rank strictly beats the unseen mean, from REQ-006) and **simple** (a fixed value, ⌊*r*/2⌋) — and the player selects between them with a **bidding-difficulty selector** in the menu (new **REQ-015**, a lightweight REQ amendment added at DESIGN). Both clamp to `0..r` and, when bidding last, adjust off an equalising total (`bid−1`, or `1` if `bid` is 0).
- **Context:** OQ-005 deferred the bid policy; the user asked for **both** policies, player-selectable.
- **Options considered:** (A) both policies behind a difficulty setting; (B) a single fixed policy.
- **Chosen:** A.
- **Excluded alternative:** B (a single policy) — the user explicitly wanted both.
- **Rationale:** reuses REQ-006's "beats the mean" signal for the smart bid, keeps a trivial fallback, and adds a small, testable setting.
- **Consequence horizon:**
  - **Now:** the menu gains a bidding-difficulty control; the bot module gains two policies; REQ-015 added; the sprint grows by one small feature.
  - **3 months:** the difficulty setting is the seed of a broader bot-difficulty control (TASK-015).
  - **1 year:** bot difficulty is a first-class, player-facing concept.
- **Reversibility:** Low cost (one selector + two pure functions).
- **Review trigger:** align the bidding difficulty with the future bot-difficulty levels (TASK-015).
- **Traces:**
  - derives_from: [OQ-005, REQ-015, REQ-006]
  - impacts: [DES-016, TASK-007]
  - supersedes: []
- **Status:** accepted
- **Decided by:** user


### DEC-032 — The online mode gets a stateful, server-authoritative architecture (reverses INT-001)

- **Sprint:** 6
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-06/integration
- **Decision:** online play (REQ-016) is served by a **stateful server** (the existing express host, extended) that owns the **authoritative** match state; clients are thin — they POST intents (play a card / place a bid) and render the state the server pushes. The server keeps each player's **hidden hand private** and sends each client only what that player may see. **INT-001's client-only clause is superseded for the online mode only** (the local match stays client-only, REQ-105).
- **Context:** the user wants to play against another human over the network; the game is currently client-only. A trusted client or a peer-to-peer design would leak the hidden hands.
- **Options considered:** (A) server-authoritative; (B) peer-to-peer WebRTC; (C) a thin relay that trusts clients.
- **Chosen:** A — server-authoritative.
- **Excluded alternative:** B (P2P — no persistence, NAT/TURN complexity, and each peer would hold the other's secret state) and C (a trusting relay — trivially cheatable: the opponent's hand would leak to the client).
- **Rationale:** only a server-authoritative model both **hides the hands** (REQ-016 AC5) and **persists** the match (REQ-106); the pure engine already exists and can run server-side unchanged (DEC-001).
- **Consequence horizon:** Now — a real server + DB surface reappears (the sprint-4 removal is partially undone); 3 months — the online mode is the app's server-backed feature; 1 year — the server is a maintained surface needing its own security posture.
- **Reversibility:** High cost (a new server, DB and protocol).
- **Review trigger:** the mandatory design-time security review (Step 5.5).
- **Traces:** derives_from [REQ-016, REQ-106, INT-001]; impacts [DES-018, DES-019, TASK-028, TASK-037]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-033 — Transport = Server-Sent Events; store = node:sqlite (no new dependency)

- **Sprint:** 6
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-06/integration
- **Decision:** the client↔server channel is **Server-Sent Events (SSE)** for server→client state pushes plus plain `POST` for client→server intents (both express-native, **no new dependency** — DEC-018); the persistence store is **`node:sqlite`** (Node 22's built-in SQLite — the same engine the removed starter used, restored as an explicit DEC-032 reversal), holding a rooms table + per-room match state.
- **Context:** the epic needs a transport and a database while the project holds a strict "zero new technology" rule (DEC-018).
- **Options considered:** (A) SSE + `node:sqlite`; (B) WebSocket (`ws`) + `better-sqlite3`; (C) SSE + a JSON file store.
- **Chosen:** A.
- **Excluded alternative:** B (both are new dependencies — violates DEC-018) and C (a file store is not a database; the user asked for a database).
- **Rationale:** both choices are built into Node 22 / express, so the zero-new-technology rule holds while still delivering a real DB and a real push channel.
- **Consequence horizon:** Now — `node:sqlite` is experimental (a startup warning; pin the Node version); 3 months — revisit if `node:sqlite` stabilises or a dependency is authorised; 1 year — the store may migrate to a client-server DB if the app scales.
- **Reversibility:** Medium cost (the transport is small; the store is behind a repository seam).
- **Review trigger:** if SSE proves insufficient for turn latency, or `node:sqlite` breaks.
- **Traces:** derives_from [REQ-016, REQ-106, DEC-018]; impacts [DES-018, TASK-028, TASK-037]; supersedes [].
- **Status:** accepted
- **Decided by:** user


### DEC-035 — Sprint 7 produced by two parallel streams (35 pts over budget)

- **Sprint:** 7
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:produce · /gse:review
- **Branch:** gse/sprint-07/integration
- **Decision:** the final sprint ("integrate all remaining tasks", the user's directive) ran the **whole remaining backlog (21 tasks)** as **two parallel isolated streams** (frontend / backend) on their own branches, merged into the integration by the orchestrator (4 UI conflicts resolved by a sub-agent). Budget: **37 vs 4** (DEC-034) — a deliberate closure sprint.
- **Context:** the user asked to open the last sprint, integrate all remaining tasks, make the UI work on a smartphone, and "go very quick". The normal per-task PRODUCE loop was compressed.
- **Options considered:** (A) the standard per-task worktree/produce loop; (B) two parallel streams merged at the end.
- **Chosen:** B.
- **Excluded alternative:** A — slower; the user asked for speed.
- **Rationale:** speed; the streams were disjoint enough (front-end vs engine/server) to parallelise.
- **Consequence horizon:** Now — the merge cost a hand-resolved conflict pass + a flaky suite; REVIEW found the composition defect (the CSP×LLM). 3 months — one closure sprint is fine if it is a one-off. 1 year — parallel streams need a merge-integrity step.
- **Reversibility:** Low cost.
- **Review trigger:** the next sprint that would use parallel streams.
- **Traces:** derives_from [PLN-007]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** user (directive "go very quick")

### DEC-036 — Sprint 8 scope: 7 tasks (11 pts) accepted over budget; the demo design deferred

- **Sprint:** 8
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:plan --strategic
- **Branch:** gse/sprint-08/integration
- **Decision:** at the sprint-8 PLAN Gate the user chose "take everything else" from the 8 captured moreideas items — **TASK-052..058 = 11 pts vs the 4-pt budget (2.75x, accepted over-budget)** — and **skipped TASK-059** (the "priority" demo design), which stays in the pool. Additionally the user recorded that **the GUI may be revised if it is not to their liking**.
- **Context:** the /gse:go capture pass added 8 user requests (docs/moreideas.md lines 15-22) to the pool; the sprint-8 promotion estimated them and presented the budget guardrail (11/4).
- **Options considered:** (A) a coherent 4-pt slice; (B) the blind-round family (4 pts); (C) all 8 items over-budget; (D) a custom scope.
- **Chosen:** D — the 7 non-demo items (11 pts), accept over-budget.
- **Excluded alternative:** A/B coherent 4-pt slices — rejected by the user; they wanted the whole set except the demo design.
- **Rationale:** the items are small and largely independent; a smaller slice would leave the pool fragmented across many sprints.
- **Consequence horizon:** Now — a 2.75x over-commit; partial delivery is possible; the health `complexity_budget` dimension is penalised by the 37-vs-4 and 11-vs-4 compares (the coach flagged `budget_per_sprint: 4` as no longer describing reality → /gse:hug --update). 3 months — over-budget sprints are now the norm (13/13/37/11); the budget config should be re-anchored. 1 year — an un-re-anchored budget keeps scoring the health dashboard against a fiction.
- **Reversibility:** Low cost (tactical replan can defer items).
- **Review trigger:** the sprint-8 close (velocity) and the pending /gse:hug --update.
- **Traces:** derives_from [PLN-008, TASK-052, TASK-053, TASK-054, TASK-055, TASK-056, TASK-057, TASK-058]; impacts [TASK-059]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-037 — Keep the LLM provider call browser-direct (no proxy)

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-08/integration
- **Decision:** the LLM opponent keeps calling the provider **browser-direct** (`src/game/llm.ts` → `api.openai.com`); no server proxy is introduced.
- **Context:** OQ-007 — the provider's own CORS policy may refuse a browser-origin `fetch` regardless of the CSP; a proxy would route the player's key through the project's server.
- **Options considered:** (A) browser-direct + verify at TESTS; (B) server proxy (supersede REQ-107).
- **Chosen:** A.
- **Excluded alternative:** B — routing the key through the server violates REQ-107 ("never through the project's server") and re-opens the key-handling security review.
- **Rationale:** preserves REQ-107; no new server/secret surface; the rule-based fallback keeps the game playable if CORS blocks.
- **Consequence horizon:**
  - **Now:** the LLM path may be inert in some browsers if the provider blocks CORS; the fallback holds.
  - **3 months:** if empirically blocked, a proxy decision (superseding REQ-107) becomes necessary.
  - **1 year:** the browser-direct secret pattern is either validated or replaced project-wide.
- **Reversibility:** Medium cost.
- **Review trigger:** OQ-009 empirical browser verification at TESTS; any provider CORS block.
- **Traces:** derives_from [OQ-007, REQ-019, REQ-107]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-038 — The online match store stays ephemeral (no volume); the TTL/rejoin window is the policy

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-08/integration
- **Decision:** the online match state stays in an **ephemeral** `node:sqlite` store (no persistent volume); rooms are session-scoped and the ~30-min in-process TTL / rejoin window is the intended policy.
- **Context:** OQ-008 — the DB is ephemeral in the container (rooms vanish on redeploy); decide volume vs ephemeral and confirm the TTL.
- **Options considered:** (A) ephemeral + confirm TTL; (B) persistent volume.
- **Chosen:** A.
- **Excluded alternative:** B — a persistent volume adds a storage/retention surface and a data-lifecycle question for no delivered requirement.
- **Rationale:** matches the delivered design and the session-scoped intent; no new ops surface.
- **Consequence horizon:**
  - **Now:** rooms vanish on redeploy; rejoin is bounded by the TTL.
  - **3 months:** acceptable while online play is a demo; revisit if users expect persistence.
  - **1 year:** a persistence expectation would re-open this.
- **Reversibility:** Low cost (add a volume later).
- **Review trigger:** user requests persistent rooms or match history.
- **Traces:** derives_from [OQ-008, REQ-016, REQ-106]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-039 — The trick result is shown as an overlay, not a screen or route

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-08/integration
- **Decision:** each finished trick's result is presented as a **dismissible overlay** over the board (played cards in seat colours, the winner, per-player round points + tricks) — not a separate screen or route.
- **Context:** REQ-007 AC9 (TASK-053) adds a trick-result presentation; the app deliberately has no router (DEC-018/DEC-023 — overlays preserve the board).
- **Options considered:** (A) an overlay over the board; (B) a dedicated result screen/route.
- **Chosen:** A.
- **Excluded alternative:** B — a route would remount the board (losing the live match) and contradict the no-router overlay pattern.
- **Rationale:** consistent with the menu/help overlay shell (DEC-023); the board is preserved; the overlay reads existing session selectors only (no rule in the view — REQ-007 AC6).
- **Consequence horizon:**
  - **Now:** small view-only addition; reuses the modal shell.
  - **3 months:** the overlay pattern stays the single presentation mechanism.
  - **1 year:** if a router is ever introduced, overlays remain the board-preserving choice.
- **Reversibility:** Low cost.
- **Review trigger:** a UX request for a full result screen.
- **Traces:** derives_from [REQ-007, REQ-011, TASK-053]; impacts [DES-024]; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-040 — The online mode reuses the local view components (parity by sharing)

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-08/integration
- **Decision:** the online match view **imports the same play-page components** as the local game (trick-result overlay, bidding step, history panel, points panel); no separate "minimal" online view is maintained.
- **Context:** REQ-016 AC6 (TASK-058) requires online view/logic parity; the sprint-6 online view was minimal (no trick history/bidding helper — the TASK-040 residue).
- **Options considered:** (A) share the local view components online; (B) keep a separate minimal online view and add features piecemeal.
- **Chosen:** A.
- **Excluded alternative:** B — a second view drifts from the local one (exactly the TASK-040 residue) and doubles the UI to maintain.
- **Rationale:** one view implementation guarantees parity structurally; parity is asserted per component.
- **Consequence horizon:**
  - **Now:** the online view grows to full parity; a few props (projection vs session) must be reconciled.
  - **3 months:** UI changes propagate to both modes for free.
  - **1 year:** the shared-view boundary is the single place to evolve the play UI.
- **Reversibility:** Medium cost (splitting back out).
- **Review trigger:** an online-only UI need that cannot share the local components.
- **Traces:** derives_from [REQ-016, TASK-058, TASK-040]; impacts [DES-027]; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-041 — The online blind reveal is a scoped, server-owned projection

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design (security design pass — RVW-909, HIGH)
- **Branch:** gse/sprint-08/integration
- **Decision:** online, a blind round is served by a **scoped, server-computed blind-reveal payload** — each client receives the other players' hands **only during the blind bidding window**; never persisted, dropped when bidding ends, never produced by the local `visibleHandFor` selector. The server owns blind-round authority online (`Projection.blindReveal`, valid only in a blind bidding window).
- **Context:** DES-025 extends the blind reveal to the final round and DES-027 requires the online view to reuse the local components; the sprint-6 hidden-state invariant (DES-019/REQ-016 AC5) forbids sending a hand to another client, and `Projection` carries no opponent cards. Without an explicit design the reveal could be implemented as a projection collapse — a live hidden-state leak.
- **Options considered:** (A) a scoped server-computed reveal payload; (B) serialise all hands to all clients as a side effect of the local selector.
- **Chosen:** A.
- **Excluded alternative:** B — a projection collapse violates the hidden-state invariant and leaks every hand outside the intended reveal window.
- **Rationale:** keeps the reveal an explicit, scoped server decision; outside the blind bidding window no client receives another hand.
- **Consequence horizon:**
  - **Now:** an extra scoped projection field + a reveal-window drop.
  - **3 months:** the hidden-state invariant stays structurally intact.
  - **1 year:** the "reveal = scoped server payload" pattern generalises to any future visibility rule.
- **Reversibility:** Low cost.
- **Review trigger:** any new round-visibility rule; the security review at sprint 8 REVIEW.
- **Traces:** derives_from [REQ-016, REQ-020, REQ-007, RVW-909]; impacts [DES-030]; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-042 — The LLM prompt carries public information only, in every round

- **Sprint:** 8
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design (security design pass — RVW-910, HIGH)
- **Branch:** gse/sprint-08/integration
- **Decision:** the blind-round bid policy (DES-025) applies to the **rule-based** bot only. The LLM adapter masks non-public cards in **every** round — the provider never receives another player's hand, blind round or not (REQ-019 AC4/REQ-107 unchanged). A policy test asserts no hand array reaches the LLM prompt in any round.
- **Context:** the blind reveal extends what a bot "sees"; the LLM opponent shares the `BotInput` seam. Feeding the visible hands to an LLM-driven seat would send the human's hand to `api.openai.com` — a REQ-107-class egress exception introduced silently by a rule change.
- **Options considered:** (A) mask the LLM prompt to public information in every round; (B) let the blind policy feed the LLM seam.
- **Chosen:** A.
- **Excluded alternative:** B — leaks another player's (incl. the human's) hand to a third-party provider.
- **Rationale:** REQ-107's "public information only" is absolute; a rule extension must not create an egress exception.
- **Consequence horizon:**
  - **Now:** a masked prompt builder + a policy test.
  - **3 months:** the prompt seam stays the single LLM egress point.
  - **1 year:** the "no non-public card leaves the client" invariant holds across all rules.
- **Reversibility:** Low cost.
- **Review trigger:** any change to the bot/LLM input seam.
- **Traces:** derives_from [REQ-019, REQ-107, REQ-020, RVW-910]; impacts [DES-031]; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-043 — Sprint 8 reverse-trace completion accepted as deliberate (docs-only, beyond TASK-052 scope)

- **Sprint:** 8
- **Type:** scope-shaping
- **Tier:** Inform
- **Date:** 2026-12-11
- **Activity:** /gse:produce (TASK-052, unattended)
- **Branch:** gse/sprint-08/feat/last-round-blind
- **Decision:** accept the docs-only reverse-trace completion (the 8 sprint-8 changed REQs' `tested_by` gaps filled in `reqs.md`) delivered under TASK-052, beyond its strict scope.
- **Context:** Scope Reconciliation flagged it as an addition beyond the planned REQ-020 trace; it is the only way the committed `check-docs` policy test goes green.
- **Options considered:** (A) accept as deliberate; (B) revert and re-do per-REQ.
- **Chosen:** A.
- **Rationale:** docs-only traceability, no code impact, required for the policy test.
- **Consequence horizon:** Now — the audit is green; 3 months — traceability current; 1 year — no impact.
- **Reversibility:** Low cost.
- **Review trigger:** none.
- **Traces:** derives_from [TASK-052]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-044 — TST-082 reconciled to the scoped online blind reveal (implements DEC-041)

- **Sprint:** 8
- **Type:** security
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:produce (TASK-058, unattended)
- **Branch:** gse/sprint-08/feat/online-parity
- **Decision:** reconcile the sprint-6 TST-082 ("the opponent's hand never crosses the wire") to the scoped blind reveal — online, the opponent's hand appears ONLY under the never-persisted `blindReveal` field during a blind bidding window, and NOWHERE outside it. Implements the user-approved DES-030/DEC-041.
- **Context:** round 1 is always blind, so the online flow reaches a blind bidding window; implementing REQ-020 parity online (REQ-016 AC6) necessarily sends the opponents' hands during that window.
- **Options considered:** (A) scope TST-082 to the `blindReveal` field; (B) do not send the blind reveal online.
- **Chosen:** A.
- **Excluded alternative:** B — forfeits the online blind-round rule (REQ-020) approved for this sprint.
- **Rationale:** the reveal is the rule; scoping it to a window-limited, never-persisted, server-computed field keeps the hidden-state invariant outside the window.
- **Consequence horizon:** Now — the invariant holds outside the window (TST-082 + TST-112); 3 months — the reveal is the single audited hand-crossing path; 1 year — no projection collapse.
- **Reversibility:** Medium cost.
- **Review trigger:** the sprint-8 REVIEW — verify the scoping + that blindReveal is never persisted.
- **Traces:** derives_from [REQ-016, REQ-020, DES-030, DEC-041, TASK-058]; impacts [TST-082]; supersedes [].
- **Status:** accepted (flagged for REVIEW)
- **Decided by:** agent (unattended) — implements the user-approved DEC-041

### DEC-045 — The likes store is persistent (scopes DEC-038's ephemeral decision to the online rooms)

- **Sprint:** 9
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:reqs
- **Branch:** gse/sprint-09/integration
- **Decision:** the "Leave a like" entries are stored as a JSON file on a **persistent volume** declared by `gse:deploy` — a **second** server-persistence surface, **persistent** (unlike the online rooms, which stay ephemeral per DEC-038). This revises INT-001's "no server, no persistence" for the likes — the same kind of scoped revision DEC-032 made for online play.
- **Context:** REQ-021 AC2 requires the entries to survive a redeploy; DEC-038 accepted an ephemeral store for the online rooms.
- **Options considered:** (A) a persistent JSON file on a mounted volume; (B) reuse the ephemeral store (entries vanish on redeploy).
- **Chosen:** A.
- **Excluded alternative:** B — the user explicitly wants the likes on the persistent drive.
- **Rationale:** the user's request; a small bounded data set; a volume is the right home for user content that must survive redeploys.
- **Consequence horizon:**
  - **Now:** a volume is declared; the file survives redeploys.
  - **3 months:** the likes persist; a backup/retention question may arise.
  - **1 year:** the project's first persistent user data on the server.
- **Reversibility:** Low cost.
- **Review trigger:** a retention/privacy request; the deploy volume change.
- **Traces:** derives_from [REQ-021, REQ-108, TASK-065]; impacts [DEC-038, INT-001]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-046 — The public likes endpoint: server-authoritative validation + a per-IP token bucket + text-safe rendering

- **Sprint:** 9
- **Type:** security
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design
- **Branch:** gse/sprint-09/integration
- **Decision:** `POST /api/likes` validates **server-side** (name trimmed 1..40; hearts ∈ {1,2,3}) → 400; caps the request body at **4 KB** → 413; applies a **per-IP token bucket (≤ 5 writes / minute)** → 429 (nothing stored); stored text is rendered as **text nodes** (never HTML). The client (`src/likes/client.ts`) is UX only and a listed `src/` network module (REQ-105/DEC-045). The CSP is unchanged (same-origin `connect-src 'self'`).
- **Context:** the app's first public unauthenticated write surface (REQ-108). No accounts, so the defences are validation + rate-limiting + size caps + safe rendering.
- **Options considered:** (A) in-process token bucket + server validation + text-node rendering; (B) a third-party WAF/captcha.
- **Chosen:** A.
- **Excluded alternative:** B — a new dependency/service for a course guestbook; disproportionate.
- **Rationale:** the smallest bound that makes a public write safe; no new dependency.
- **Consequence horizon:**
  - **Now:** the endpoint is bounded.
  - **3 months:** a spam wave may need a captcha (revisit).
  - **1 year:** the pattern generalises to future public writes.
- **Reversibility:** Low cost.
- **Review trigger:** abuse observed; the sprint-9 review's security pass.
- **Traces:** derives_from [REQ-021, REQ-108, TASK-065]; impacts [DES-036]; supersedes [].
- **Status:** accepted
- **Decided by:** agent

### DEC-047 — Sprint 9: TASK-071/072/073/075 run WITHOUT a new GSE acceptance test (user directive)

- **Sprint:** 9
- **Type:** methodology-deviation
- **Tier:** Inform
- **Date:** 2026-12-11
- **Activity:** /gse:produce
- **Branch:** gse/sprint-09/integration
- **Decision:** the four final UI-polish tasks — TASK-071 (lean status line), TASK-072 (history seat colours), TASK-073 (points leaderboard), TASK-075 (human hand bid/tricks) — are produced WITHOUT a new GSE acceptance test / TST. Implementation only; the existing suite must stay green (existing tests updated in the same commit where behaviour changed).
- **Context:** the user's directive ("omit gse tests for tasks: 71,72,73,75"); these are cosmetic UI changes on already-tested surfaces (the shared play components carry 456 tests at TASK-067).
- **Options considered:** (A) omit the new tests for these four; (B) ATDD per the config (`testing.strategy: auto` → atdd).
- **Chosen:** A.
- **Excluded alternative:** B — the default; overridden by the user's explicit directive.
- **Rationale:** the user's call; the surfaces are covered by existing tests; the changes are presentational.
- **Consequence horizon:**
  - **Now:** no new acceptance tests for four UI tweaks.
  - **3 months:** pinned only by existing (behavioural) tests.
  - **1 year:** a regression in one of these four tweaks is caught by the human UX pass, not the suite — the known jsdom-blind class.
- **Reversibility:** Low cost.
- **Review trigger:** the sprint-9 review (reduced coverage) + `/gse:audit`.
- **Traces:** derives_from [TASK-071, TASK-072, TASK-073, TASK-075]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-048 — Sprint 9: the points panel becomes a lean leaderboard; REQ-013 AC3 amended

- **Sprint:** 9
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:produce (TASK-073)
- **Branch:** gse/sprint-09/feat/points-leaderboard
- **Decision:** the points panel is reduced to a **total leaderboard** (Seat + Points only); the Bid / Result / Tricks columns are removed. This **supersedes REQ-013 AC3** ("the trick count is shown on demand behind a labelled disclosure in the points panel") **and amends REQ-014 AC1** (which mandated the predicted-tricks + tricks-taken columns) — the per-round tally now lives in the compact hand pane (REQ-007 AC10/AC11) and the sumup overlay (REQ-007 AC9).
- **Context:** the user's directive ("rethink the points table make it only a kind of total leaderboard as bids and tricks are already processed elsewhere").
- **Options considered:** (A) reduce to a leaderboard + amend REQ-013 AC3; (B) keep the columns.
- **Chosen:** A.
- **Excluded alternative:** B — the user explicitly wants the lean panel.
- **Rationale:** no information is lost (the pane + overlay carry it); the panel becomes a score summary.
- **Consequence horizon:** Now — REQ-013 AC3 amended; 3 months — the panel is a leaderboard; 1 year — stable.
- **Reversibility:** Low cost.
- **Review trigger:** the sprint-9 review.
- **Traces:** derives_from [TASK-073, REQ-013, REQ-014]; impacts [REQ-013 AC3, REQ-014 AC1]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-049 — Sprint 9: TASK-076/077 commit WITHOUT running the npm test suite (user directive)

- **Sprint:** 9
- **Type:** methodology-deviation
- **Tier:** Inform
- **Date:** 2026-12-11
- **Activity:** /gse:produce
- **Branch:** gse/sprint-09/integration
- **Decision:** the two final UI tasks — TASK-076 (pane every round + seat-coloured background) and TASK-077 (bid-vs-max badge while playing) — are implemented and committed WITHOUT running the npm test suite (no `test:run` / `coverage` / `check-docs`; no new test files). Compile checks are optional.
- **Context:** the user's directive ("as tasks 76 and 77 are mostly ui, do not do npm tests!!!"). Both are presentational changes on already-covered components.
- **Options considered:** (A) commit without running the suite; (B) run the full suite (ATDD/config default).
- **Chosen:** A.
- **Excluded alternative:** B — the default; overridden by the user for speed.
- **Rationale:** the user's explicit call; presentational changes; the suite was green at TCP-036 (495/495) immediately before.
- **Consequence horizon:**
  - **Now:** the two changes are UNVERIFIED by the suite.
  - **3 months:** a compile error or regression would surface at the next run/review.
  - **1 year:** a one-off pattern (earlier tasks were tested).
- **Reversibility:** Low cost (run the suite any time).
- **Review trigger:** the sprint-9 REVIEW — the FULL suite MUST run before DELIVER (these tasks are unverified until then).
- **Traces:** derives_from [TASK-076, TASK-077]; impacts []; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-050 — Sprint 9: the bid/tricks pane is shown in every round (REQ-007 AC10 amended, AC11 added)

- **Sprint:** 9
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:fix
- **Branch:** gse/sprint-09/fix/review-findings
- **Decision:** the compact bid/tricks pane is shown for every seat in **every** round — including the blind rounds (round 1 / the final round), **alongside** the face-up reveal, not instead of it. REQ-007 AC10 is de-scoped (dropped its "non-blind round" parenthetical) and **AC11** added. The pane's background is the seat's colour tint; it is a live indicator (neutral until the round is scored).
- **Context:** the user's request ("show the bid tricks pane in every round as a musthave nice overview" + "the pane's background colour should be the player's colour"); TASK-076 implemented it against the earlier REQ-007 AC10 wording.
- **Options considered:** (A) amend AC10 + add AC11 (match the delivered, user-approved behaviour); (B) revert TASK-076.
- **Chosen:** A.
- **Excluded alternative:** B — the user explicitly wants the pane every round.
- **Rationale:** reconcile the requirement with the user-approved, delivered behaviour.
- **Consequence horizon:** Now — the REQ matches the code; 3 months — stable; 1 year — stable.
- **Reversibility:** Low cost.
- **Review trigger:** the sprint-9 review (this reconciliation).
- **Traces:** derives_from [TASK-076, REQ-007]; impacts [REQ-007 AC10/AC11]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-051 — Direct-to-main override for suit-order bugfix

- **Sprint:** 10
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-13
- **Activity:** user-directed commit/push
- **Branch:** main
- **Decision:** Commit and push the suit-strength order change (♦ < ♥ < ♠ < ♣) directly to `main`, overriding the branch-first guardrail.
- **Context:** The main-branch Gate was presented; the user chose the direct-commit override and gave the reason: "bugfix suits values."
- **Options considered:** (A) commit and push a dedicated branch, then merge it; (B) commit directly to `main`.
- **Chosen:** B.
- **Excluded alternative:** A — the user explicitly selected the direct-commit override.
- **Rationale:** Apply the user's requested suit-order bugfix directly while recording the guardrail deviation.
- **Consequence horizon:**
  - **Now:** the suit-order fix is on `main` with a traceable override record.
  - **3 months:** future changes inherit the corrected order and can identify the direct-main exception.
  - **1 year:** the decision remains auditable and the code change can be reverted independently.
- **Reversibility:** Low cost.
- **Review trigger:** the next project review.
- **Traces:** derives_from [REQ-002, REQ-009]; impacts [REQ-002, REQ-009]; supersedes [].
- **Status:** accepted
- **Decided by:** user

### DEC-052 — Keep active online matches until finished or host-closed

- **Sprint:** 10
- **Type:** data-retention
- **Tier:** Gate
- **Date:** 2026-12-13
- **Activity:** PLAN / DESIGN
- **Decision:** Preserve waiting-room expiry at 30 minutes and finished-room retention at 30 minutes, but do not expire an unfinished active match for inactivity. The host can explicitly close any room.
- **Context:** The player must be able to return after a browser/device restart; the previous 30-minute idle TTL could otherwise remove an unfinished match while the player was away. Server redeploy persistence remains out of scope.
- **Options considered:** (A) preserve the existing 30-minute idle expiry; (B) retain active matches until finished or host-closed; (C) apply a seven-day inactivity limit to every room; (D) retain every room forever.
- **Chosen:** B.
- **Excluded alternative:** D — unbounded retention of abandoned rooms is not acceptable.
- **Rationale:** An unfinished game remains resumable regardless of device downtime while the host retains explicit cleanup control and waiting/finished rooms stay bounded.
- **Consequence horizon:**
  - **Now:** active rooms no longer expire during offline periods; they occupy bounded room capacity until completed or closed.
  - **3 months:** players can return to unfinished matches after extended downtime; abandoned active rooms may require host cleanup.
  - **1 year:** the lifecycle remains clear and recoverable, while server redeploys can still remove rooms.
- **Reversibility:** Moderate; changing retention later is possible but may discard or preserve existing rooms differently.
- **Review trigger:** capacity pressure or reports of abandoned active rooms.
- **Traces:** derives_from [REQ-016 AC3, DEC-038]; impacts [server/online/room.ts]; supersedes [DEC-038] for active-match expiry only.
- **Status:** accepted
- **Decided by:** user

### DEC-053 — Accept the integrated online lobby feature over budget

- **Sprint:** 10
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-13
- **Activity:** PLAN
- **Decision:** Implement public room discovery, host-controlled admission and seat order, presence, and restart-safe player/host credentials as one integrated feature despite the 4-point sprint budget.
- **Context:** The estimated 15–20 points exceed the configured budget. The user explicitly accepted the overrun and gave the rationale: "The admission and reconnect flows are interdependent and should be validated as one integrated feature."
- **Options considered:** (A) split delivery across focused cycles; (B) implement together with the accepted overrun.
- **Chosen:** B.
- **Excluded alternative:** A — the user chose one integrated delivery.
- **Rationale:** Admission and reconnect behavior share the same room and seat lifecycle and should be validated together.
- **Consequence horizon:**
  - **Now:** a larger, more coupled implementation is developed and verified as one feature.
  - **3 months:** the integrated behavior has one traceable lifecycle and test surface, with higher regression exposure than smaller increments.
  - **1 year:** maintenance can follow a single documented contract, though the accepted budget deviation remains part of sprint history.
- **Reversibility:** Moderate.
- **Review trigger:** sprint review and any regression related to room admission or recovery.
- **Traces:** derives_from [REQ-016]; impacts [REQ-016, DEC-052]; supersedes [].
- **Status:** accepted
- **Decided by:** user
