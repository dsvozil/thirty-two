---
gse:
  type: doc
  id: DEMO-001
  sprint: 7
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [INT-001]
---

# Thirty-Two — Final Demo

Presented in **7 minutes**. Source of every number: this project's `.gse/`, `docs/` and code.

**Links — opening the following overlays:**

1. [Intro](#1--intro) — the domain, the user, the goals of the product
2. [Delivered](#2--delivered) — the features, the qualities, the artefacts
3. [Numbers](#3--numbers) — lines of code, tests, docs; the test coverage
4. [GSE-One — an opinion](#4--gse-one--an-opinion) — strengths, weaknesses, other thoughts
5. [MyApp](#5--myapp) — the live app
6. [Appendix](#6--appendix) — the commands run and their output

---

## 1 · Intro

**Domain** — a browser **card game**: a trick-taking game, playable start-to-finish in a couple
of minutes. It **began as a two-player duel** (you versus one bot) and is **multiplayer now** —
**2–5 seats**, locally against bots or **online against other humans**. A **32-card deck**
(♣ ♦ ♥ ♠ × values 1–8); suits carry a rank (**♥ < ♦ < ♠ < ♣**); a card is compared **value
first, then suit**; every card is unique, so there are **no ties**.

**User** — **originally** one person **with two spare minutes** who wants a duel against the
computer: no account, no install, no second human, no waiting for an opponent. **Now** also a
**small group (2–5)** who want to play together — on one screen against bots, or **online**
across browsers.

**Goals**
- A game that can be **started, played and finished inside a coffee break**.
- An opponent that **answers immediately** (< 1 s) and **does not cheat** — with optional
  **hidden-hand bots, an LLM opponent, or other humans**.
- An **offline-first** web app: the local game needs no backend; the **online mode** adds a
  small server-authoritative layer (REQ-016).

**What it became (v0.7.2)** — from a **two-player bot duel** to a **2–5 player multiplayer
game**: local play vs 1–4 bots (or an optional **LLM opponent** with a player-supplied key)
**and** an **online mode** against other humans, plus **pyramid rounds** with a per-round
reshuffle, **predictions / bidding** + points, a **blind round 1**, a **bot-difficulty**
selector, **display names**, a **sorted winner scoreboard**, and a **phone-responsive** UI.

---

## 2 · Delivered

### Features

| ID | Name | State |
|----|------|-------|
| REQ-001 | Deal a match | ✅ delivered |
| REQ-002 | Resolve a trick (rank, then suit) | ✅ delivered |
| REQ-003 | Score the round and the match | ⚪ retired (superseded by REQ-011) |
| REQ-004 | Per-sprint feature document | ✅ delivered |
| REQ-005 | Determine the leader (turn order) | ✅ delivered |
| REQ-006 | The bot plays legally and quickly (R4) | ✅ delivered |
| REQ-007 | Play a match in the browser (2–5 players) | ✅ delivered |
| REQ-008 | Start, resume and pause a match from a menu overlay | ✅ delivered |
| REQ-009 | Learn the rules on a help screen | ✅ delivered |
| REQ-010 | Predict the round's tricks (bidding) | ✅ delivered |
| REQ-011 | Score the match by prediction points | ✅ delivered |
| REQ-012 | A match of 2 to 5 players | ✅ delivered |
| REQ-013 | A trick history panel and a cleared table | ✅ delivered |
| REQ-014 | A points panel | ✅ delivered |
| REQ-015 | Select the bot's bidding difficulty | ✅ delivered |
| REQ-016 | Play a match against another human online | ✅ delivered |
| REQ-017 | A "Play online" mode in the menu | ✅ delivered |
| REQ-018 | Play on a smartphone screen | ✅ delivered |
| REQ-019 | Face an LLM opponent (player-supplied key) | ✅ delivered |
| REQ-020 | See the opponent's hand in round 1 (blind round) | ✅ delivered |

*Every functional requirement is delivered — the backlog is empty (45 tasks, 7 sprints).*

### Qualities (non-functional requirements)

| ID | Quality | Target | Met |
|----|---------|--------|-----|
| REQ-101 | performance | deal a round / resolve a trick / bot decision each **< 100 ms**; **no network** at any point | ✅ |
| REQ-102 | maintainability | every rule acceptance criterion has a passing test; rules **≥ 60 % lines** | ✅ |
| REQ-103 | usability (accessibility) | **WCAG 2.1 AA**: keyboard-operable, visible focus, text contrast **≥ 4.5:1**, non-text **≥ 3:1**, never colour alone | ✅ |
| REQ-104 | maintainability | `npm run typecheck` exits **0** at DELIVER | ✅ |
| REQ-105 | security / maintainability | **no starter API surface**; every local module network-free except the online client | ✅ |
| REQ-106 | reliability (data) / security | **online match state persisted server-side**; a reload resumes the same match | ✅ |
| REQ-107 | security | a player-supplied **API key never leaves the browser** | ✅ |

### Artefacts

| Kind | Path |
|------|------|
| Code — client (engine + UI) | `src/` — engine `src/game/`, screens `src/play/`, `src/App.tsx`, `src/theme.ts` |
| Code — server (online) | `server/` — `online/{db,room,router}.ts`, `app.ts` |
| Tests | `tests/` — 44 files, **302 tests** |
| Specification | `docs/sprints/sprint-07/reqs.md` (27 REQs) · `docs/intent.md` (INT-001) |
| Design | `docs/sprints/sprint-07/design.md` (DES-) · `.gse/decisions.md` (35 DECs) |
| Test strategy | `docs/sprints/sprint-07/test-strategy.md` (TST-) |
| Review | `docs/sprints/sprint-07/review.md` (RVW-) |
| Release | `docs/sprints/sprint-07/release.md` (v0.7.0) |

---

## 3 · Numbers

### Lines of code, tests and docs

Counted with `git ls-files … | xargs wc -l` (tracked files only).

| Group | Files | Lines |
|-------|------:|------:|
| **Code** (`src/`, `server/`, `tools/*.mjs`) | 43 | **6 304** |
| — of which `src/` (client) | 36 | 4 731 |
| — of which `server/` (online) | 5 | 1 153 |
| — of which `tools/` | 2 | 420 |
| **Tests** (`tests/`) | 44 | **6 971** |
| **Docs** (`docs/**/*.md`) | 95 | **12 366** |

Test suite: **302 tests passing** (43 test files) · `typecheck` **0** · `build` **0**.

### Test coverage

`npm run test:coverage` (vitest `--coverage`, `@vitest/coverage-v8`) — full output in the
Appendix.

| Area | % Stmts | % Branch | % Funcs | % Lines |
|------|--------:|---------:|--------:|--------:|
| **All files** | 93.75 | 86.05 | 98.14 | **95.79** |
| `src/game` (engine) | 96.17 | 88.85 | 100.00 | 96.14 |
| `src/play` (screens) | 96.14 | 89.26 | 96.91 | 98.39 |
| `src/` (root: `App.tsx`, `theme.ts`) | 100.00 | 100.00 | 100.00 | 100.00 |
| `server/` (online) | 88.16 | 78.15 | 97.40 | 92.88 |

---

## 4 · GSE-One — an opinion

### Strengths

1. **Well structured**
   - *A moment I lived:* —
2. **Gives good advice**
   - *A moment I lived:* —
3. **Good notion of tasks from descriptions**
   - *A moment I lived:* —

### Weaknesses

1. **Does not show the expected time it takes to finish a step**
   - *A moment I lived:* —
2. **No "safety" question for critical choices**
   - *A moment I lived:* —
3. **The interaction of subagents can be shown, but can the efficiency of subagents be "configured"?**
   - *A moment I lived:* —

### Other thoughts

- **Reality:** the real user expectations or needs do not always match the stories to 100 %.
- **Changes are cost intensive** — the codebase grows, tests and docs need to be revised.
- **Full tests are not always necessary if "under pressure"**, because design could change,
  logic can change, etc.
- **Pushing to the limit = the more info at a time the better!**
- **Result:** sprints with higher complexity points are "better" than more sprints with few.
- Some problems **pop up only at design time** (when time was already invested): there should
  be a **predefined checklist in GSE-One** — an HTML-based checklist of what the software
  should consist of.

---

## 5 · MyApp

**Live app:** [https://miniproject-v07.gse.streamtex.org/](https://miniproject-v07.gse.streamtex.org/)

---

## 6 · Appendix

Commands run and their output.

**Line counts**

```
$ git ls-files 'src/**' 'server/**' 'tools/*.mjs' | xargs wc -l | tail -1
  6304 total
$ git ls-files 'tests/**' | xargs wc -l | tail -1
  6971 total
$ git ls-files 'docs/**/*.md' | xargs wc -l | tail -1
 12366 total
```

**Tests**

```
$ npm run test:run
 Test Files  43 passed (43)
      Tests  302 passed (302)
```

**Coverage**

```
$ npm run test:coverage
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-----------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-----------------
All files          |   93.75 |    86.05 |   98.14 |   95.79 |
 server/online     |   88.16 |    78.14 |    97.4 |   92.87 |
 src/game          |   96.16 |    88.85 |     100 |   96.13 |
 src/play          |   96.14 |    89.25 |    96.9 |   98.39 |
-------------------|---------|----------|---------|---------|-----------------

Statements   : 93.75% ( 1170/1248 )
Branches     : 86.05% ( 765/889 )
Functions    : 98.14% ( 264/269 )
Lines        : 95.79% ( 1047/1093 )
```
