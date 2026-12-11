// @vitest-environment jsdom
// TST-088 — the play page has no horizontal scroll at phone width (REQ-018 / DES-021).
// Source: docs/sprints/sprint-07/test-strategy.md (TST-088), REQ-018, DES-021, REQ-103.
//
// jsdom does not compute layout (no real viewport), so this test asserts the STRUCTURAL
// guarantees that make the ≤480px layout correct:
//   1. the stylesheet declares a single phone breakpoint (`@media (max-width: 480px)`) and,
//      inside it, wraps/stacks the layout (`flex-wrap: wrap` / `flex-direction: column`);
//   2. the rendered layout containers carry the responsive classes the breakpoint targets
//      (so the rules actually reach them);
//   3. no element declares a fixed inline `min-width`/`width` wider than the phone width
//      (a fixed width is what forces horizontal overflow);
//   4. every interactive control keeps its >= 44px touch target (REQ-018 AC2).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import {
  Player1,
  Player2,
  Player3,
  Player4,
  Player5,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** The 32 cards minus the given cards — a valid remaining deck. */
function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** A deterministic 5-seat match in the PLAY phase (not bidding), the human to lead. */
const FIVE_PLAYERS: MatchSession = {
  players: [Player1, Player2, Player3, Player4, Player5],
  human: Player1,
  round: 1,
  roundFirstLeader: Player1,
  hands: {
    [Player1]: [card(13, "H")],
    [Player2]: [card(9, "H")],
    [Player3]: [card(8, "D")],
    [Player4]: [card(7, "S")],
    [Player5]: [card(10, "C")],
  },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([
    card(13, "H"),
    card(9, "H"),
    card(8, "D"),
    card(7, "S"),
    card(10, "C"),
  ]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STYLE = readFileSync(path.join(ROOT, "src", "style.css"), "utf8");

/** The phone-width breakpoint (DES-021 — a single responsive breakpoint). */
const PHONE_MAX = 480;

afterEach(cleanup);

describe("TST-088 the stylesheet declares one phone breakpoint and wraps/stacks (REQ-018 / DES-021)", () => {
  it("TST-088 src/style.css has a `@media (max-width: 480px)` phone breakpoint", () => {
    expect(STYLE).toMatch(/@media\s*\(\s*max-width\s*:\s*480px\s*\)/);
  });

  it("TST-088 inside the breakpoint the layout wraps or stacks (no fixed single row)", () => {
    const start = STYLE.search(/@media\s*\(\s*max-width\s*:\s*480px\s*\)\s*\{/);
    expect(start).toBeGreaterThanOrEqual(0);
    const block = STYLE.slice(start);
    // the header stacks its title above its actions, and the layout wraps
    expect(block).toMatch(/flex-direction\s*:\s*column/);
    expect(block).toMatch(/\.play-page\b/);
    expect(block).toMatch(/\.game-header\b/);
    // the panels/cards are allowed to wrap rather than overflow on one line
    expect(STYLE).toMatch(/\.game-table\s*\{[^}]*flex-wrap\s*:\s*wrap/s);
    expect(STYLE).toMatch(/\.player-hand[\s\S]*?flex-wrap\s*:\s*wrap/);
    // TASK-049: the opponents' hands are a wrapping row (compact on a phone)
    expect(STYLE).toMatch(/\.bot-hands\s*\{[^}]*display\s*:\s*flex/s);
    expect(STYLE).toMatch(/\.bot-hands\s*\{[^}]*flex-wrap\s*:\s*wrap/s);
  });
});

describe("TST-088 the rendered play page uses the responsive structure (REQ-018)", () => {
  /** Render the play page with the deterministic 5-seat fixture. */
  function start(): HTMLElement {
    const { container } = render(<App createSession={() => FIVE_PLAYERS} botMoveDelayMs={100000} />);
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    return container;
  }

  it("TST-088 the play page, header, table, hands and scoreboard carry the responsive classes", () => {
    const container = start();

    expect(container.querySelector("main.play-page")).not.toBeNull();
    expect(container.querySelector("header.game-header")).not.toBeNull();
    expect(container.querySelector(".game-header-actions")).not.toBeNull();
    expect(container.querySelector("section.game-table")).not.toBeNull();
    expect(container.querySelector("section.player-hand")).not.toBeNull();
    // 4 bot seats for 5 players, each its own wrapping hand section
    expect(container.querySelectorAll("section.bot-hand")).toHaveLength(4);
    // TASK-049: the opponents' hands live in ONE wrapping row (so 2–5 bots stay visible at once
    // on a phone, instead of each stacking as a full-width block above the table)
    const botRow = container.querySelector(".bot-hands");
    expect(botRow).not.toBeNull();
    expect(botRow!.querySelectorAll("section.bot-hand")).toHaveLength(4);
    expect(container.querySelector(".scoreboard-wrap")).not.toBeNull();
    expect(container.querySelector("table.scoreboard")).not.toBeNull();
  });

  it("TST-088 no element declares a fixed inline width/min-width wider than the phone", () => {
    const container = start();
    const tooWide: string[] = [];
    for (const element of Array.from(container.querySelectorAll<HTMLElement>("*"))) {
      for (const property of ["width", "minWidth"] as const) {
        const value = Number.parseFloat(element.style[property]);
        if (Number.isFinite(value) && value > PHONE_MAX) {
          tooWide.push(`${element.tagName.toLowerCase()}.${element.className} ${property}=${value}px`);
        }
      }
    }
    expect(
      tooWide,
      `a fixed width wider than ${PHONE_MAX}px forces horizontal overflow:\n${tooWide.join("\n")}`,
    ).toEqual([]);
  });

  it("TST-088 every interactive control keeps its >= 44px touch target (REQ-018 AC2 / REQ-103)", () => {
    render(<App botMoveDelayMs={100000} />);
    // the menu controls first
    for (const name of ["Start match", "How to play", "Play online"]) {
      const control = screen.getByRole("button", { name });
      expect(Number.parseFloat(control.style.minHeight), `${name} touch target`).toBeGreaterThanOrEqual(44);
    }
    // then the play page (the header Menu control). TASK-073 removed the points panel's "Tricks"
    // disclosure, so only the header's Menu control remains as a touch target here.
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    for (const name of ["Menu"]) {
      const control = screen.getByRole("button", { name });
      expect(Number.parseFloat(control.style.minHeight), `${name} touch target`).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("TST-088 the overlays are responsive too (REQ-018 AC3)", () => {
  it("TST-088 the menu and help panels carry the overlay classes and keep their choices compact", () => {
    const { container } = render(<App botMoveDelayMs={100000} />);

    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(menu.className).toContain("overlay-panel");
    expect(container.querySelector(".overlay-scrim")).not.toBeNull();
    // TASK-047: the player-count + difficulty choices are compact dropdowns (they fit the panel,
    // so they never sink below the scroll fold on a phone).
    const playersSelect = within(menu).getByRole("combobox", { name: "Players" }) as HTMLSelectElement;
    const difficultySelect = within(menu).getByRole("combobox", {
      name: "Bidding difficulty",
    }) as HTMLSelectElement;
    expect(playersSelect.tagName).toBe("SELECT");
    expect(difficultySelect.tagName).toBe("SELECT");

    fireEvent.click(within(menu).getByRole("button", { name: "How to play" }));
    const help = screen.getByRole("dialog", { name: "How to play" });
    expect(help.className).toContain("overlay-panel");
  });
});
