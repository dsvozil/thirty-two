// @vitest-environment jsdom
// Sprint-8 acceptance test (atdd) for TASK-062 — the **sorted hand + beats-the-trick splitter**
// (REQ-007 AC6 / REQ-002, TST-114 in docs/sprints/sprint-08/test-strategy.md).
//
// Written BEFORE the feature (PRODUCE Step 3.1): while `PlayerHand` still renders cards in deal
// order and draws no splitter, the ordering/splitter assertions below fail — RED for the right
// reason. The feature is later applied by the pure engine helpers (`sortByValueDescending`,
// `beatsCurrentTrick`) plus the `currentTrickBest` selector — the view re-implements no rule.
//
// TST-114 — the human's hand, when it renders, then:
//   * it is SORTED BY VALUE descending (rank, then suit) — left highest, right lowest;
//   * when the human is ANSWERING a trick, a vertical SPLITTER line separates the cards that
//     BEAT the current trick's best card (left) from those that do NOT (right); because the
//     hand is sorted descending, the beating cards are the contiguous prefix;
//   * the splitter is HIDDEN when the human LEADS (no current trick) or when NO card beats;
//   * the hand is LEFT-ALIGNED so the split position is stable;
//   * the splitter is ADVISORY: every card stays a playable button (keyboard order unchanged).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { PlayerHand } from "../../src/play/PlayerHand";
import {
  Player1,
  Player2,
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

/**
 * The hand's children, in DOM order, with `⁝` marking the splitter (everything else = a card
 * label). The splitter's visible legend (RVW-945) is skipped — it is decoration, not a card.
 * TASK-075: the human's own status pane (`.hand-status` — seat identity + bid/tricks) is also
 * skipped — it is a pane above the cards, not a card.
 */
function handSequence(hand: HTMLElement): string[] {
  return Array.from(hand.children)
    .filter(
      (child) =>
        !child.classList.contains("hand-split-legend") &&
        !child.classList.contains("hand-status"),
    )
    .map((child) => (child.getAttribute("role") === "separator" ? "⁝" : (child.textContent ?? "").trim()));
}

/** The human's hand section (a `region` named "Your hand"). */
function handRegion(): HTMLElement {
  return screen.getByRole("region", { name: "Your hand" });
}

/** Render the hand directly over a given deal and open-trick best card. */
function renderHand(cards: readonly Card[], currentBest: Card | null): HTMLElement {
  render(
    <PlayerHand
      cards={cards}
      interactive
      selectedId={null}
      onSelect={() => {}}
      onPlay={() => {}}
      currentBest={currentBest}
    />,
  );
  return handRegion();
}

/** An unsorted four-card deal: A♣ (14), K♥ (13), 10♠ (10), 7♦ (7) — no equal ranks. */
const DEAL = [card(7, "D"), card(14, "C"), card(10, "S"), card(13, "H")] as const;
/** Its value order, highest first. */
const SORTED = ["A♣", "K♥", "10♠", "7♦"];

afterEach(cleanup);

describe("TST-114 the hand is sorted by value, highest first (REQ-007 AC6)", () => {
  it("TST-114 renders the cards highest→lowest (rank, then suit) and left-aligns the hand", () => {
    const hand = renderHand(DEAL, null); // leading — no current trick
    expect(handSequence(hand)).toEqual(SORTED);
    expect(hand.style.justifyContent).toBe("flex-start");
    expect(within(hand).queryByRole("separator")).toBeNull();
  });
});

describe("TST-114 the splitter marks the cards that beat the current trick (REQ-002 / REQ-007 AC6)", () => {
  it("TST-114 separates the beating prefix from the rest left of/right of the line", () => {
    // The open trick's best card is J♥ (rank 11): A♣ (14) and K♥ (13) beat it, 10♠ and 7♦ do not.
    const hand = renderHand(DEAL, card(11, "H"));
    expect(handSequence(hand)).toEqual(["A♣", "K♥", "⁝", "10♠", "7♦"]);
  });

  it("TST-114 hides the splitter when NO card beats the current best", () => {
    // The open trick's best card is A♣ — nothing in the hand can beat it.
    const hand = renderHand([card(7, "D"), card(13, "H"), card(10, "S")], card(14, "C"));
    expect(within(hand).queryByRole("separator")).toBeNull();
    expect(handSequence(hand)).toEqual(["K♥", "10♠", "7♦"]); // sorted desc, no line
  });

  it("TST-114 shows a VISIBLE legend beside the split line (RVW-945)", () => {
    const hand = renderHand(DEAL, card(11, "H"));
    // the line is self-describing: a sighted user sees what it separates
    const legend = within(hand).getByText(/beats the trick/i);
    expect(legend).toBeTruthy();
    // the legend is decorative, not a focusable control (keyboard order unaffected)
    expect(legend.tagName).not.toBe("BUTTON");
  });

  it("TST-114 hides the splitter entirely when EVERY card beats the current best (RVW-945/954)", () => {
    // 7♥ is the weakest card: every card in the deal (A♣, K♥, 10♠, 7♦) beats it, so there is
    // nothing on the "does not beat" side — no line, and (the old bug) no dangling trailing line.
    const hand = renderHand(DEAL, card(7, "H"));
    expect(within(hand).queryByRole("separator")).toBeNull();
    expect(within(hand).queryByText(/beats the trick/i)).toBeNull();
    expect(handSequence(hand)).toEqual(SORTED);
  });

  it("TST-114 keeps every card playable — the splitter is advisory only", () => {
    const hand = renderHand(DEAL, card(11, "H"));
    const buttons = within(hand).getAllByRole<HTMLButtonElement>("button");
    expect(buttons.map((b) => b.textContent)).toEqual(["A♣", "K♥", "10♠", "7♦"]);
    expect(buttons.every((b) => !b.disabled)).toBe(true);
    // the separator is not a focusable control (keyboard order unaffected)
    const separator = within(hand).getByRole("separator");
    expect(separator.tagName).not.toBe("BUTTON");
    expect(separator.getAttribute("tabindex")).toBeNull();
  });
});

describe("TST-114 the play page wires the splitter when the human answers a trick (REQ-007 AC6)", () => {
  it("TST-114 the answering hand is sorted with the beating cards left of the line", () => {
    const answering: MatchSession = {
      players: [Player1, Player2],
      human: Player1,
      round: 2,
      roundFirstLeader: Player2,
      hands: {
        [Player1]: [card(7, "D"), card(14, "C"), card(10, "S"), card(13, "H")],
        [Player2]: [card(9, "H")],
      },
      // the bot led J♥; the human must answer — A♣ and K♥ beat it, 10♠ and 7♦ do not
      trick: { leader: Player2, plays: [{ player: Player2, card: card(11, "H") }] },
      actor: Player1,
      phase: "playerTurn",
      history: [],
      result: null,
      roundTricks: [],
      bids: [],
      roundScores: {},
      rounds: 3,
      difficulty: "expected",
      deck: deckWithout([
        card(7, "D"),
        card(14, "C"),
        card(10, "S"),
        card(13, "H"),
        card(9, "H"),
        card(11, "H"),
      ]),
    };
    render(<PlayPage createSession={() => answering} botMoveDelayMs={0} />);
    expect(handSequence(handRegion())).toEqual(["A♣", "K♥", "⁝", "10♠", "7♦"]);
  });
});
