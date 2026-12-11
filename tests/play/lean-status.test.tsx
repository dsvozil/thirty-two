// @vitest-environment jsdom
// TST-126 — the LEAN match status region (TASK-071, REQ-007 / REQ-103).
//
// The user directive: "do not show redundant info in UI below round x, i.e. your turn/bid and
// player won... I want a nice and lean match UI." The play page's `StatusRegion` (src/play/
// StatusRegion.tsx) renders, below the visible `Round N of M`: the turn line, the bid line and
// the trick-result line. All three are now redundant (the header carries the round+trick, the
// bidding step shows the bids, the trick-result overlay shows the winner), so they are
// **visually hidden** — but they MUST stay in the DOM as `sr-only` (the standard clip pattern,
// NEVER `display:none`) so the single `role="status"` live region still announces them for
// screen readers (REQ-103). This test was DEFERRED to TASK-074 per DEC-047 (user directive:
// "do not do tests until 074").
//
// TST-126 — when the status region renders, then:
//   * `Round N of M` is SHOWN (not clipped);
//   * the match-end summary, when present, is SHOWN;
//   * the turn / bid / trick-result lines are in the DOM but clipped to a 1px sr-only box
//     (`position:absolute`, 1x1, `overflow:hidden`) — NOT `display:none`;
//   * the whole region stays a single `role="status"` live region;
//   * the trick-result line's suit glyph stays coloured (♥/♦ red, TASK-067).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import { StatusRegion } from "../../src/play/StatusRegion";
import { colors } from "../../src/theme";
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

afterEach(cleanup);

/** True when the element wears the sr-only clip pattern (visually hidden, still in the DOM). */
function isSrOnly(element: HTMLElement): boolean {
  const style = element.style;
  return (
    style.position === "absolute" &&
    style.width === "1px" &&
    style.height === "1px" &&
    style.overflow === "hidden" &&
    // removed from the accessibility tree if this were set — must never be
    style.display !== "none"
  );
}

/** `rgb(r, g, b)` for a hex token — jsdom's normalised `style.color` form. */
function toRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

describe("TST-126 the status region is lean: Round N of M shown, turn/bid/result sr-only (TASK-071)", () => {
  it("TST-126 shows 'Round N of M' and hides the turn / bid / result lines as sr-only (not display:none)", () => {
    render(
      <StatusRegion
        round={2}
        rounds={3}
        turn="Your turn"
        bid="You bid 1"
        result="You take the trick with A♥"
        summary={null}
      />,
    );

    // the round line is VISIBLE — a plain, unclipped paragraph
    const round = screen.getByText("Round 2 of 3");
    expect(isSrOnly(round)).toBe(false);
    expect(round.style.position).not.toBe("absolute");

    // the three redundant lines are in the DOM but visually hidden (sr-only)
    for (const text of ["Your turn", "You bid 1"]) {
      const node = screen.getByText(text);
      expect(isSrOnly(node), `"${text}" must be sr-only, not removed`).toBe(true);
      expect(node.style.display).not.toBe("none");
    }

    // the result line is sr-only too (its visible home is the trick-result overlay)
    const result = screen.getByText(/You take the trick with/).closest("p") as HTMLElement;
    expect(isSrOnly(result)).toBe(true);
  });

  it("TST-126 keeps ONE role=status live region carrying every line (REQ-103 announcements)", () => {
    render(
      <StatusRegion
        round={1}
        rounds={1}
        turn="Player2 leads"
        bid={null}
        result={null}
        summary={null}
      />,
    );
    // a single polite live region — the SAME one, never split
    const regions = screen.getAllByRole("status");
    expect(regions).toHaveLength(1);
    const region = regions[0];
    // it still contains the (sr-only) turn line, so the announcement is preserved
    expect(region.textContent).toContain("Player2 leads");
    expect(region.textContent).toContain("Round 1 of 1");
  });

  it("TST-126 keeps the match-end summary SHOWN (only the turn/bid/result lines are lean)", () => {
    render(
      <StatusRegion
        round={3}
        rounds={3}
        turn={null} // match over — no turn line
        bid={null}
        result={null}
        summary="You win — points You 21 · Player2 20"
      />,
    );
    const summary = screen.getByText(/You win — points/);
    expect(isSrOnly(summary)).toBe(false);
  });

  it("TST-126 the sr-only result line still colours its suit glyph (♥ red, TASK-067)", () => {
    const { container } = render(
      <StatusRegion
        round={1}
        rounds={1}
        turn={null}
        result="You take the trick with A♥"
        summary={null}
      />,
    );
    const glyph = container.querySelector<HTMLElement>('.suit-glyph[data-suit="H"]');
    expect(glyph, "the ♥ glyph must render inside the (sr-only) result line").not.toBeNull();
    expect(glyph!.style.color).toBe(toRgb(colors.cardRed));
  });
});

// Integration: the wired play page renders the lean status region — 'Round N of M' visible and
// the turn line present-but-sr-only (the same DOM the local game shows).
const MID_ROUND_STATUS: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(7, "D")], [Player2]: [card(8, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: createDeck().filter((c) => ![card(7, "D"), card(8, "C")].map(cardId).includes(cardId(c))),
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

describe("TST-126 the play page wires the lean status region (TASK-071 / REQ-007)", () => {
  it("TST-126 the play page shows 'Round 2 of 3' and keeps the turn line sr-only", () => {
    render(<PlayPage createSession={() => MID_ROUND_STATUS} botMoveDelayMs={100000} />);
    // the round line is visible inside the live region (the header carries its own meta line)
    const status = screen.getByRole("status");
    expect(within(status).getByText("Round 2 of 3")).toBeTruthy();
    // the turn line is present in the live region, clipped (sr-only)
    expect(status.textContent).toContain("You lead");
    const turnLine = Array.from(status.querySelectorAll("p")).find((p) =>
      (p.textContent ?? "").includes("You lead"),
    ) as HTMLElement;
    expect(isSrOnly(turnLine)).toBe(true);
  });
});
