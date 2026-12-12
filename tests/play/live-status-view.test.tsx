// @vitest-environment jsdom
// RVW-1011 / RVW-1012 — the VIEW matches the ENGINE (REQ-007 AC6). Two helpers moved into
// `src/game/`: the overlay's live `trickStatus` and the leaderboard's `orderedSeats`. These tests
// render the views and compare their output to the engine's own selectors, so the view cannot
// quietly re-derive a different answer.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scoreboard } from "../../src/play/Scoreboard";
import TrickResultOverlay from "../../src/play/TrickResultOverlay";
import { seatColor } from "../../src/theme";
import {
  Player1,
  Player2,
  Player3,
  orderedSeats,
  trickStatus,
  type Card,
  type PlayerId,
  type Rank,
  type RoundResult,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
afterEach(cleanup);

const TRICK: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(12, "H") },
    { player: Player2, card: card(14, "D") },
    { player: Player3, card: card(9, "C") },
  ],
  winner: Player2,
};

describe("RVW-1011 the overlay's status is the engine's trickStatus (REQ-007 AC6)", () => {
  const RESULTS: Record<PlayerId, RoundResult> = {
    [Player1]: { bid: 2, tricks: 2, outcome: "hit", scored: true }, // achieved
    [Player2]: { bid: 1, tricks: 2, outcome: "miss", scored: true }, // over
    [Player3]: { bid: 3, tricks: 1, outcome: "miss", scored: true }, // under
  };

  it("renders exactly the engine's status text for each seat", () => {
    render(
      <TrickResultOverlay
        trick={TRICK}
        players={[Player1, Player2, Player3]}
        human={Player1}
        results={RESULTS}
        round={4}
        trickNumber={3}
        roundComplete
        tintFor={(seat) => seatColor([Player1, Player2, Player3].indexOf(seat))}
        onDismiss={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });
    const roundComplete = true;
    for (const seat of [Player1, Player2, Player3]) {
      const name = seat === Player1 ? "You" : seat;
      const row = within(dialog).getByRole("rowheader", { name }).closest("tr")!;
      const cell = row.querySelector<HTMLElement>("[data-status]")!;
      const expected = trickStatus(RESULTS[seat]!.bid, RESULTS[seat]!.tricks, roundComplete);
      expect(cell.textContent, `${name} status`).toBe(expected);
    }
  });
});

describe("RVW-1012 the leaderboard order is the engine's orderedSeats (REQ-007 AC6)", () => {
  it("renders the rows in exactly orderedSeats' order", () => {
    const players = [Player1, Player2, Player3];
    const points = { [Player1]: 5, [Player2]: 5, [Player3]: 1 };
    const tricksWon = { [Player1]: 1, [Player2]: 3, [Player3]: 0 };

    render(
      <Scoreboard players={players} human={Player1} points={points} tricksWon={tricksWon} result={null} />,
    );

    const table = screen.getByRole("table", { name: "Scoreboard" });
    const rendered = within(table)
      .getAllByRole("rowheader")
      .map((head) => head.textContent ?? "");
    // The engine's order (P2 then P1 then P3 — a points tie broken by tricks), mapped to the
    // display names the view uses.
    const expectedNames = orderedSeats(players, points, tricksWon).map((seat) =>
      seat === Player1 ? "You" : seat,
    );
    rendered.forEach((text, index) => {
      expect(text, `row ${index}`).toContain(expectedNames[index]);
    });
    expect(expectedNames).toEqual(["Player2", "You", "Player3"]);
  });
});
