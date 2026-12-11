// @vitest-environment jsdom
// The play page's error policy (RVW-097 / RVW-104, DES-008): a caught RuleError renders a
// FIXED generic message in a role="alert" region — session/hand state is never
// interpolated, so a caught error can never leak a card id (REQ-007 AC6).
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlayPage, { GENERIC_ERROR, playReducer, type PlayState } from "../../src/play/PlayPage";
import { Player1, Player2, createRng, startMatch, type Card, type MatchSession, type Rank, type Suit } from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

/** A bot's turn, but it holds nothing — decideCard throws the engine's RuleError. */
const BOT_TURN_EMPTY_HAND: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  roundFirstLeader: Player2,
  hands: { [Player1]: [card(7, "H")], [Player2]: [] },
  trick: null,
  actor: Player2,
  phase: "othersTurn",
  history: [],
  result: null,
  deck: [],
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

afterEach(cleanup);

describe("the play page error policy (RVW-097 / RVW-104)", () => {
  it("playReducer catches a RuleError and surfaces the fixed generic message, leaving the session unchanged", () => {
    const state: PlayState = { session: BOT_TURN_EMPTY_HAND, error: null };
    const next = playReducer(state, { type: "bot-step" });
    expect(next.error).toBe(GENERIC_ERROR);
    expect(next.session).toBe(state.session); // fail-closed: the session is untouched
  });

  it("the fixed message never contains a card id (REQ-007 AC6)", () => {
    expect(GENERIC_ERROR).not.toMatch(/\d[HDSC♥♦♠♣]/);
  });

  it("renders the fixed message in a role=alert region when the session raises a RuleError", async () => {
    render(<PlayPage createSession={() => BOT_TURN_EMPTY_HAND} botMoveDelayMs={0} />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(GENERIC_ERROR);
    expect(alert.textContent).not.toMatch(/\d[HDSC♥♦♠♣]/);
  });

  it("clears the error on New match", () => {
    const errored = playReducer({ session: BOT_TURN_EMPTY_HAND, error: null }, { type: "bot-step" });
    expect(errored.error).toBe(GENERIC_ERROR);

    const cleared = playReducer(errored, { type: "new-match", session: startMatch(createRng(1)) });
    expect(cleared.error).toBeNull();
  });
});
