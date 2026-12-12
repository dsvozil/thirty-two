// @vitest-environment jsdom
// Backfill for the TASK-076/077 behaviour that shipped WITHOUT a test (DEC-049 / RVW-1005/1006):
//
//   (a) TASK-076 — in a BLIND round the viewer's OWN seat pane is shown (the shared `BlindHand` /
//       `SeatPane`) ALONGSIDE the face-up opponent reveal — never instead of it (REQ-007 AC10).
//   (b) TASK-077 — the bid-vs-max badge is present DURING PLAY too (on the header's progress
//       line), not only while bidding (REQ-010 AC7).
//
// Both are pinned LOCALLY here; the online halves live in tests/online/online-parity.test.tsx.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage from "../../src/play/PlayPage";
import {
  Player1,
  Player2,
  type Bid,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
const bid = (player: PlayerId, amount: number): Bid => ({ player, amount });
afterEach(cleanup);

/** A BLIND round 1 (2 players) mid-bidding — the human (P1) is to bid; the bot's hand is revealed. */
const BLIND_BIDDING: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  rounds: 16,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(13, "H")], [Player2]: [card(9, "H")] },
  trick: null,
  actor: Player1,
  phase: "bidding",
  history: [],
  result: null,
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

/** A live NON-blind round 2 (2 players) in PLAY — the round's bids are final; the human leads. */
const PLAY_ROUND2: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 2,
  rounds: 3,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(13, "H"), card(7, "D")], [Player2]: [card(9, "H"), card(8, "C")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  roundTricks: [],
  bids: [bid(Player1, 1), bid(Player2, 0)],
  roundScores: {},
  difficulty: "expected",
};

describe("TASK-076 (RVW-1005a) — the pane is shown in a BLIND round alongside the face-up reveal", () => {
  it("renders the viewer's own seat pane AND the revealed opponent faces (never instead of)", () => {
    const { container } = render(<PlayPage createSession={() => BLIND_BIDDING} botMoveDelayMs={100000} />);

    // (a) the viewer's OWN pane is present in the blind round (the shared BlindHand/SeatPane).
    const pane = container.querySelector<HTMLElement>(".blind-hand .seat-pane");
    expect(pane, "the viewer's own seat pane must show in a blind round").not.toBeNull();
    expect(pane!.querySelector('[data-pane="bid"]')?.textContent).toContain("bid");
    expect(pane!.querySelector('[data-pane="tricks"]')?.textContent).toContain("0 tricks");

    // (b) the opponent's hand is ALSO revealed face-up beside it (REQ-020) — both, not either.
    const revealed = container.querySelector<HTMLElement>('section.bot-hand[data-revealed="true"]');
    expect(revealed, "the blind round must still reveal the opponents' hands").not.toBeNull();
    expect(within(revealed!).getByRole("img", { name: "9♥" })).toBeTruthy();
    // the compact pane sits inside the revealed section too (pane + faces on one row)
    expect(revealed!.querySelector(".seat-pane")).not.toBeNull();
  });

  it("keeps the blind-round note (the viewer's own playable hand is hidden)", () => {
    render(<PlayPage createSession={() => BLIND_BIDDING} botMoveDelayMs={100000} />);
    expect(screen.getByText(/your own hand is hidden/i)).toBeTruthy();
    // no playable PlayerHand in the blind bidding window for the viewer
    expect(screen.queryByRole("region", { name: "Your hand" })).toBeNull();
  });
});

describe("TASK-077 (RVW-1005b/1006) — the bid-vs-max badge shows DURING PLAY on the progress line", () => {
  it("renders the badge on the header's Round N of M · trick x/y line while playing", () => {
    const { container } = render(<PlayPage createSession={() => PLAY_ROUND2} botMoveDelayMs={100000} />);
    const meta = container.querySelector<HTMLElement>(".game-header .game-header-meta");
    expect(meta, "the header progress line").not.toBeNull();
    // the running total (bids 1 + 0 = 1 of 2) rides the progress line during play (REQ-010 AC7)
    const badge = within(meta!).getByRole("img", { name: /bids total 1 of 2/i });
    expect(badge).toBeTruthy();
    expect(meta!.textContent).toContain("of 2 cards bid");
  });

  it("does NOT duplicate the badge on the progress line while the round is bidding", () => {
    const { container } = render(<PlayPage createSession={() => BLIND_BIDDING} botMoveDelayMs={100000} />);
    const meta = container.querySelector<HTMLElement>(".game-header .game-header-meta");
    expect(meta).not.toBeNull();
    // during bidding the bid-run paragraph / BiddingStep carries the badge, not the progress line
    expect(meta!.querySelector(".bid-vs-max")).toBeNull();
  });
});
