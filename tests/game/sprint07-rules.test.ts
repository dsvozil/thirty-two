// Sprint-7 engine acceptance tests — the rules the sprint adds on top of the sprint-5/6 core:
//   * TST-092 — a configurable round count, clamped to the deck's limit (TASK-008 / TASK-042,
//     REQ-001): the match plays a chosen number of rounds (up to 8) but never more than the
//     32-card deck allows for the player count (2→5, 3→4, 4→3, 5→3).
//   * TST-091 — the round-1 blind hand (TASK-035, REQ-020): in round 1 a seat sees the hand of
//     the seat to its LEFT; the bot's round-1 bid reads that visible hand.
//   * the `scoreMatch` cross-check (TASK-013 / RVW-033): a Round whose winner contradicts its
//     tricks is rejected.
//   * the harder `advanced` bot (TASK-015 / REQ-006): its unseen set also excludes the played
//     cards.
// Derived from REQ-001, REQ-006, REQ-020 and docs/sprints/sprint-07/test-strategy.md.
import { describe, expect, it } from "vitest";
import {
  Player1,
  Player2,
  RuleError,
  biddingOrder,
  botStep,
  botUnseen,
  clampRounds,
  createDeck,
  createRng,
  decideBid,
  isBidding,
  legalBids,
  matchRounds,
  maxRounds,
  placeBid,
  playedCards,
  playerPlay,
  scoreMatch,
  seats,
  startMatch,
  visibleHand,
  visibleHandFor,
  cardId,
  type Card,
  type MatchSession,
  type PlayerId,
  type Round,
  type Trick,
} from "../../src/game";
import { card } from "./fixtures";

/** The plain REQ-006 unseen set of a hand: the 32 cards minus that hand (no played cards). */
function unseenOf(hand: readonly Card[]): Card[] {
  const owned = new Set(hand.map(cardId));
  return createDeck().filter((candidate) => !owned.has(cardId(candidate)));
}

/** Drive a session to match over: the human bids/plays simply, the bots step. */
function driveToEnd(session: MatchSession): MatchSession {
  let s = session;
  let guard = 0;
  while (s.phase !== "matchOver") {
    if (guard++ > 20000) throw new Error("the match did not terminate");
    if (s.actor === s.human) {
      s = isBidding(s) ? placeBid(s, legalBids(s)[0]) : playerPlay(s, (s.hands[s.human] ?? [])[0]);
    } else {
      s = botStep(s);
    }
  }
  return s;
}

describe("TST-092 — up to 8 rounds, reshuffled per round (TASK-044 / TASK-042, REQ-001)", () => {
  it("TST-092 maxRounds is min(8, ⌊32/players⌋): 2→8, 3→8, 4→8, 5→6", () => {
    expect(maxRounds(2)).toBe(8);
    expect(maxRounds(3)).toBe(8);
    expect(maxRounds(4)).toBe(8);
    // 5 players: round 7 needs 35 > 32 cards, so the deck caps the match at 6 rounds
    expect(maxRounds(5)).toBe(6);
  });

  it("TST-092 clampRounds caps the request at the per-round capacity (the cumulative clamp is gone)", () => {
    expect(clampRounds(8, 2)).toBe(8);
    expect(clampRounds(8, 3)).toBe(8);
    expect(clampRounds(8, 4)).toBe(8);
    expect(clampRounds(8, 5)).toBe(6); // the deck binds before the 8-round ceiling
    for (const n of [2, 3, 4, 5] as const) {
      expect(clampRounds(3, n)).toBe(3); // a below-capacity request is honoured unchanged
      expect(clampRounds(1, n)).toBe(1);
      expect(clampRounds(0, n)).toBe(1); // clamped up to at least one round
      expect(clampRounds(99, n)).toBe(maxRounds(n)); // never above the capacity
    }
  });

  it("TST-092 a match plays up to 8 rounds from a fresh deck each round; each round is internally distinct", () => {
    // With a per-round reshuffle (TASK-044) the deck no longer depletes: 2/3/4 players reach 8;
    // 5 players reach 6 (the per-round capacity). A card MAY recur across rounds — only the
    // per-round deal must be distinct (REQ-001 relaxed from match-wide to per-round by TASK-044).
    const expected: Readonly<Record<number, number>> = { 2: 8, 3: 8, 4: 8, 5: 6 };
    for (const n of [2, 3, 4, 5] as const) {
      const session = startMatch(createRng(1000 + n), n, Player1, "expected", 8);
      expect(matchRounds(session), `${n} players`).toBe(expected[n]);
      const done = driveToEnd(session);
      expect(done.phase).toBe("matchOver");
      expect(done.history).toHaveLength(expected[n]);

      // per-ROUND distinctness: round r deals r cards per seat = r·n distinct cards
      done.history.forEach((round, index) => {
        const r = index + 1;
        const ids = round.tricks.flatMap((trick) => trick.plays.map((play) => cardId(play.card)));
        expect(ids, `${n} players, round ${r}: deal size`).toHaveLength(r * n);
        expect(new Set(ids).size, `${n} players, round ${r}: no duplicate within the round`).toBe(r * n);
      });
    }
  });

  it("TST-092 startMatch defaults to 3 rounds and rejects an unknown difficulty", () => {
    expect(matchRounds(startMatch(createRng(1), 2, Player1))).toBe(3);
    expect(matchRounds(startMatch(createRng(1), 2, Player1, "advanced", 4))).toBe(4);
    expect(matchRounds(startMatch(createRng(1), 3, Player1, "expected", 4))).toBe(4);
    expect(() => startMatch(createRng(1), 2, Player1, "nope" as never)).toThrow(RuleError);
  });
});

describe("TST-091 — the round-1 blind hand (TASK-035 / REQ-020)", () => {
  it("TST-091 in round 1 a seat sees its LEFT neighbour's hand; a later round its own", () => {
    for (const n of [2, 3, 4, 5] as const) {
      const players = seats(n);
      const human = players[0];
      const left = players[1 % n];
      const last = players[n - 1];
      const session = startMatch(createRng(7), n, human, "expected", 3);

      expect(session.round).toBe(1);
      // the human sees the seat to its left, not its own
      expect(visibleHand(session)).toEqual(session.hands[left]);
      expect(visibleHandFor(session, human)).toEqual(session.hands[left]);
      // the wrap: the last seat's left neighbour is the first seat
      expect(visibleHandFor(session, last)).toEqual(session.hands[players[0]]);

      // rounds 2+ show the seat's own hand (unchanged behaviour)
      const round2: MatchSession = { ...session, round: 2 };
      expect(visibleHandFor(round2, human)).toEqual(session.hands[human]);
    }
  });

  it("TST-091 the bot's round-1 bid reads the visible (left-neighbour) hand, not its own", () => {
    const session = startMatch(createRng(11), 2, Player1, "expected", 3);
    // make sure it is a bot's turn to bid in round 1 (the human bids first if it leads)
    let s = session;
    if (s.actor === s.human) s = placeBid(s, legalBids(s)[0]);
    const actor = s.actor;
    expect(actor).not.toBeNull();
    if (actor === null) throw new Error("expected a bot to be the actor");
    expect(actor).not.toBe(s.human);
    expect(s.round).toBe(1);
    expect(isBidding(s)).toBe(true);

    const visible = visibleHandFor(s, actor);
    const order = biddingOrder(s.roundFirstLeader, s.players);
    const isLast = order[order.length - 1] === actor;
    // the bid the engine should make: from the VISIBLE hand (blind round), not the bot's own
    const expected = decideBid({
      hand: visible,
      unseen: unseenOf(visible),
      r: 1,
      bidsSoFar: s.bids,
      difficulty: s.difficulty,
      isLast,
    });
    const after = botStep(s);
    expect(after.bids[after.bids.length - 1].amount).toBe(expected);
  });
});

describe("TASK-013 / RVW-033 — scoreMatch cross-checks a Round against its tricks", () => {
  const twoPlayTrick = (winner: PlayerId): Trick => ({
    leader: Player1,
    plays: [
      { player: Player1, card: card(8, "H") }, // 8♥ — the higher card, beats 7♣
      { player: Player2, card: card(7, "C") },
    ],
    winner,
  });

  it("rejects a Round whose recorded winner contradicts its trick's plays", () => {
    const wrong: Round = { number: 1, tricks: [twoPlayTrick(Player2)], bids: [], scores: {} };
    expect(() => scoreMatch([wrong])).toThrow(RuleError);
  });

  it("accepts the consistent Round (the trick's real winner)", () => {
    const right: Round = { number: 1, tricks: [twoPlayTrick(Player1)], bids: [], scores: {} };
    expect(scoreMatch([right]).tricksWon[Player1]).toBe(1);
  });
});

describe("TASK-015 — the harder 'advanced' bot subtracts the cards already played", () => {
  it("playedCards collects the laid-down cards; botUnseen excludes them only for 'advanced'", () => {
    const session = startMatch(createRng(3), 2, Player1, "expected", 3);
    const done = driveToEnd(session);
    const played = playedCards(done);
    expect(played.length).toBeGreaterThan(0);

    const hand = [card(9, "H")]; // a hand the seat can reason from
    const expectedUnseen = botUnseen({ ...done, difficulty: "expected" }, hand);
    const advancedUnseen = botUnseen({ ...done, difficulty: "advanced" }, hand);

    // `expected`: the 32 cards minus the hand, played cards included
    expect(expectedUnseen).toHaveLength(32 - hand.length);
    // `advanced`: the played cards are gone too — a strictly smaller, sharper set
    const playedIds = new Set(played.map(cardId));
    const handIds = new Set(hand.map(cardId));
    const playedNotHeld = [...playedIds].filter((id) => !handIds.has(id));
    expect(expectedUnseen.length - advancedUnseen.length).toBe(playedNotHeld.length);
    const advancedIds = new Set(advancedUnseen.map(cardId));
    for (const id of playedNotHeld) expect(advancedIds.has(id)).toBe(false);
  });
});
