// @vitest-environment jsdom
// RVW-1036 regression — a COMPLETED round at a NON-final boundary must report its OWN (scored)
// bids/tricks, not the empty next round.
//
// THE DEFECT (reproduced FIRST, RED): `roundResults()` looked up `history.find(r => r.number ==
// session.round)`. At a non-final round boundary the engine has already advanced `session.round`
// to the NEXT, undealt round (`phase: "roundOver"`), so the lookup MISSED the just-completed round
// and returned `scored: false` with empty bids. The trick-result overlay — which still opens at
// that boundary — then rendered "points not final yet" for a round that was already scored.
//
// AFTER THE FIX: at `roundOver`/`matchOver` `roundResults` (and the overlay's round label) resolve
// the round being DISPLAYED — the last history entry — not `session.round`. The existing tests only
// covered mid-round (unscored) and matchOver (the round IS `session.round`); this pins the
// non-final boundary that was broken.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrickResultOverlay from "../../src/play/TrickResultOverlay";
import { seatColor } from "../../src/theme";
import {
  Player1,
  Player2,
  displayedRound,
  resolvedTrickNumber,
  roundResults,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Round,
  type Suit,
  type Trick,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });

afterEach(cleanup);

// Round 1 (2 players, 1 card each) completed: the human led A♥, the bot answered 9♥, P1 won it.
// P1 bid 1 / took 1 → a HIT (11); P2 bid 0 / took 0 → a HIT (10).
const TRICK1: Trick = {
  leader: Player1,
  plays: [
    { player: Player1, card: card(14, "H") },
    { player: Player2, card: card(9, "H") },
  ],
  winner: Player1,
};
const ROUND1: Round = {
  number: 1,
  tricks: [TRICK1],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  scores: { [Player1]: 11, [Player2]: 10 },
};

// The NON-final boundary: round 1 is complete (in `history`), the session has advanced to round 2
// (`round: 2`, phase `roundOver`) and is about to bid — exactly the state the overlay opens in.
const BOUNDARY: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 3,
  roundFirstLeader: Player2,
  hands: {
    [Player1]: [card(7, "D"), card(8, "D")],
    [Player2]: [card(7, "C"), card(8, "C")],
  },
  trick: TRICK1, // the just-resolved trick is still shown at the boundary
  actor: Player1,
  phase: "roundOver",
  history: [ROUND1],
  result: null,
  roundTricks: [],
  bids: [],
  roundScores: { [Player1]: 11, [Player2]: 10 },
  difficulty: "expected",
};

describe("RVW-1036 roundResults at a non-final round boundary (REQ-011 / REQ-007 AC9)", () => {
  it("reports the just-COMPLETED round's bids/tricks/outcome (scored), not the empty next round", () => {
    const results = roundResults(BOUNDARY);
    // Pre-fix: { bid: null, tricks: 0, outcome: null, scored: false } — the wrong (next) round.
    expect(results[Player1]).toEqual({ bid: 1, tricks: 1, outcome: "hit", scored: true });
    expect(results[Player2]).toEqual({ bid: 0, tricks: 0, outcome: "hit", scored: true });
  });

  it("displayedRound names the completed round, not the session's advanced round", () => {
    expect(displayedRound(BOUNDARY)).toBe(1);
    expect(resolvedTrickNumber(BOUNDARY)).toBe(1);
  });
});

describe("RVW-1036 the trick-result overlay renders the scored sumup at the boundary", () => {
  it("shows the bonus equation for the completed round (never 'points not final yet')", () => {
    render(
      <TrickResultOverlay
        trick={TRICK1}
        players={[Player1, Player2]}
        human={Player1}
        results={roundResults(BOUNDARY)}
        round={displayedRound(BOUNDARY)}
        trickNumber={resolvedTrickNumber(BOUNDARY)}
        roundComplete
        tintFor={(seat) => seatColor([Player1, Player2].indexOf(seat))}
        onDismiss={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: /trick won by/i });
    // The engine's scored equation appears (P1 10+1=11; P2 10+0=10) — the round IS complete.
    expect(within(dialog).getByText(`10 + 1 = ${ROUND1.scores[Player1]}`)).toBeTruthy();
    expect(within(dialog).getByText(`10 + 0 = ${ROUND1.scores[Player2]}`)).toBeTruthy();
    // The subtitle names the DISPLAYED round (1), not the session's advanced round (2).
    expect(within(dialog).getByText(/Trick 1 of round 1/)).toBeTruthy();
    // No provisional note for a scored round.
    expect(within(dialog).queryByText(/not final/i)).toBeNull();
  });
});
