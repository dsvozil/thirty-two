// @vitest-environment jsdom
// Sprint-8 acceptance tests (atdd) for TASK-052 — the blind-round reveal extended to the FINAL
// round (REQ-020 AC1 / DES-025). Written BEFORE the view change (Step 3.1): while the view keys
// the reveal off `session.round === 1`, the final-round cases below fail.
//
//   * TST-107 — in round 1 AND the final round the reveal shows EVERY opponent's hand face-up,
//     each in its own seat area, and NOT the player's own hand.
//   * TST-108 — the reveal is bidding-only: once play begins the opponent reveals are gone and
//     the player sees (and can play) their own hand.
//
// The reveal is a blind-round property of the session (`isBlindRound`), so the view holds no
// rule (REQ-007 AC6). Derived from REQ-020 AC1 and DES-025.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  Player3,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** A 3-seat bidding fixture at pyramid `round` (M = 8 → 16 rounds; index 0 and 15 are blind). */
function threeSeatSession(round: number, overrides: Partial<MatchSession> = {}): MatchSession {
  const base: MatchSession = {
    players: [Player1, Player2, Player3],
    human: Player1,
    round,
    rounds: 16,
    roundFirstLeader: Player1,
    hands: {
      [Player1]: [card(7, "H")], // 7♥  — the player's OWN card (must stay hidden while bidding)
      [Player2]: [card(9, "C")], // 9♣
      [Player3]: [card(11, "D")], // J♦
    },
    trick: null,
    actor: Player1, // the human bids — no bot timer fires
    phase: "bidding",
    history: [],
    result: null,
    roundTricks: [],
    bids: [],
    roundScores: {},
    difficulty: "expected",
  };
  return { ...base, ...overrides };
}

/** A 2-seat FINAL-round fixture whose bot bids first, the human bids last and then leads. */
const FINAL_BLIND: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 16, // the pyramid's final deal (2M−1, 0-based = 15)
  rounds: 16,
  roundFirstLeader: Player1, // bidding order [Player2, Player1] — the bot first, the human last
  hands: { [Player1]: [card(9, "H")], [Player2]: [card(13, "H")] }, // 9♥ / K♥
  trick: null,
  actor: Player2, // the bot bids first
  phase: "bidding",
  history: [],
  result: null,
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

async function flushBot(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

afterEach(cleanup);

describe("TST-107 — round 1 and the final round reveal every opponent's hand face-up (REQ-020 AC1)", () => {
  it("TST-107 the reveal shows all opponents' hands in their own seats, never the player's own", () => {
    for (const round of [1, 16]) {
      const { unmount } = render(
        <PlayPage createSession={() => threeSeatSession(round)} botMoveDelayMs={100000} />,
      );

      // every opponent's hand is face-up in its own seat area
      for (const [label, face] of [
        ["Player2 hand", "9♣"],
        ["Player3 hand", "J♦"],
      ] as const) {
        const seatArea = screen.getByLabelText(label);
        expect(
          within(seatArea).getByRole("img", { name: face }),
          `round ${round}: ${label} shows ${face}`,
        ).toBeTruthy();
      }

      // the player's own hand is NOT rendered as playable cards (it is hidden while bidding)
      expect(screen.queryByRole("button", { name: "7♥" }), `round ${round}: own hand hidden`).toBeNull();
      expect(screen.getByRole("note"), `round ${round}: blind note stands in for the own hand`).toBeTruthy();

      unmount();
    }
  });
});

describe("TST-108 — the blind reveal reverts to the player's own hand for play (REQ-020 AC1 window)", () => {
  it("TST-108 once bidding ends the opponent reveal is gone and the player's own hand is playable", async () => {
    render(<PlayPage createSession={() => FINAL_BLIND} botMoveDelayMs={0} />);

    // while bidding, the blind reveal shows the opponent's K♥ face-up and hides the player's 9♥
    await flushBot(); // the bot bids first
    expect(screen.getByRole("img", { name: "K♥" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "9♥" })).toBeNull();

    // the human bids last (r = 1; the equalising value is removed → the only legal bid is 0)
    fireEvent.click(screen.getByRole("button", { name: "Bid 0" }));

    // play begins: the reveal is GONE (face-down again) and the player's own hand is shown + playable
    expect(screen.queryByRole("img", { name: "K♥" })).toBeNull();
    expect(screen.getByLabelText("Player2 hand").getAttribute("data-revealed")).toBe("false");
    const ownCard = within(screen.getByLabelText("Your hand")).getByRole("button", {
      name: "9♥",
    }) as HTMLButtonElement;
    expect(ownCard.disabled).toBe(false);
  });
});
