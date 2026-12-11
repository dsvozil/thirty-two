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
  actingSide,
  biddingOrder,
  botDecisionView,
  botStep,
  botUnseen,
  clampRounds,
  createDeck,
  createRng,
  decideBid,
  decideCard,
  isBidding,
  legalBids,
  matchRoundCount,
  matchRounds,
  maxRounds,
  placeBid,
  playedCards,
  playerPlay,
  pyramidRound,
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

describe("TST-092 — the pyramid round sequence (TASK-045 / TASK-044 / REQ-001)", () => {
  it("TST-092 the peak M = min(8, ⌊32/players⌋): 2→8, 3→8, 4→8, 5→6; the match plays 2·M rounds", () => {
    expect(maxRounds(2)).toBe(8);
    expect(maxRounds(3)).toBe(8);
    expect(maxRounds(4)).toBe(8);
    expect(maxRounds(5)).toBe(6);
    expect(matchRoundCount(2)).toBe(16);
    expect(matchRoundCount(3)).toBe(16);
    expect(matchRoundCount(4)).toBe(16);
    expect(matchRoundCount(5)).toBe(12);
  });

  it("TST-092 the pyramid card counts: 4 players → 1..8,8..1; 5 players → 1..6,6..1", () => {
    expect(Array.from({ length: 16 }, (_, i) => pyramidRound(i + 1, 8))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
    expect(Array.from({ length: 12 }, (_, i) => pyramidRound(i + 1, 6))).toEqual([
      1, 2, 3, 4, 5, 6, 6, 5, 4, 3, 2, 1,
    ]);
    // every round's deal fits one fresh deck: players × r ≤ 32
    for (const [n, m] of [
      [2, 8],
      [3, 8],
      [4, 8],
      [5, 6],
    ] as const) {
      for (let i = 1; i <= 2 * m; i++) expect(n * pyramidRound(i, m)).toBeLessThanOrEqual(32);
    }
  });

  it("TST-092 clampRounds caps a request at 2·M (the full pyramid)", () => {
    expect(clampRounds(8, 2)).toBe(8);
    expect(clampRounds(99, 4)).toBe(16);
    expect(clampRounds(99, 5)).toBe(12);
    expect(clampRounds(0, 2)).toBe(1);
  });

  it("TST-092 a match plays the pyramid: the deal follows the sequence, each round is distinct", () => {
    const expectedPeak: Readonly<Record<number, number>> = { 2: 8, 3: 8, 4: 8, 5: 6 };
    for (const n of [2, 3, 4, 5] as const) {
      const m = expectedPeak[n];
      const session = startMatch(createRng(1000 + n), n, Player1);
      expect(matchRounds(session), `${n} players`).toBe(2 * m);
      const done = driveToEnd(session);
      expect(done.phase).toBe("matchOver");
      expect(done.history).toHaveLength(2 * m);
      done.history.forEach((round, index) => {
        const r = pyramidRound(index + 1, m);
        const ids = round.tricks.flatMap((trick) => trick.plays.map((play) => cardId(play.card)));
        expect(round.tricks, `${n} players, round ${index + 1} tricks`).toHaveLength(r);
        expect(ids, `${n} players, round ${index + 1} deal size`).toHaveLength(r * n);
        expect(new Set(ids).size, `${n} players, round ${index + 1} distinctness`).toBe(r * n);
      });
    }
  });

  it("TST-092 a shorter match is honoured (rounds: 3) and an unknown difficulty is rejected", () => {
    expect(matchRounds(startMatch(createRng(1), 2, Player1, "expected", 3))).toBe(3);
    expect(matchRounds(startMatch(createRng(1), 2, Player1, "advanced", 4))).toBe(4);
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

describe("RVW-802 — botDecisionView honours 'advanced' (the LLM path shares botUnseen)", () => {
  it("the async path's unseen equals botUnseen for the acting bot on every play turn", () => {
    // Before the fix, botDecisionView used a bare `unseenFor(hand)` and ignored the harder
    // difficulty's played-card subtraction; routing it through botUnseen must make the two agree.
    let s = startMatch(createRng(21), 2, Player1, "advanced");
    let checked = 0;
    while (s.phase !== "matchOver") {
      const actor = actingSide(s);
      if (actor === null) break;
      if (actor === s.human) {
        s = isBidding(s) ? placeBid(s, legalBids(s)[0]) : playerPlay(s, (s.hands[s.human] ?? [])[0]);
        continue;
      }
      if (!isBidding(s)) {
        const view = botDecisionView(s);
        expect(view).not.toBeNull();
        const hand = s.hands[actor] ?? [];
        expect(new Set((view?.unseen ?? []).map(cardId)), `round ${s.round}`).toEqual(
          new Set(botUnseen(s, hand).map(cardId)),
        );
        checked++;
      }
      s = botStep(s);
    }
    expect(checked).toBeGreaterThan(0); // the loop really exercised play turns
  });
});

describe("RVW-850 — the harder bot survives an emptied unseen set", () => {
  it("a 5-player advanced match plays to its last trick without an empty-unseen crash", () => {
    // Before the guard, the advanced bot starved its own mean late in a full pyramid (the played
    // set spans several reshuffled decks) and threw RuleError — stalling the match.
    const done = driveToEnd(startMatch(createRng(1), 5, Player1, "advanced"));
    expect(done.phase).toBe("matchOver");
    expect(done.history).toHaveLength(12); // 5 players → 2·M = 12
    expect(done.result).not.toBeNull();
  });

  it("botUnseen falls back to the unsharpened set when 'advanced' would empty it", () => {
    const base = startMatch(createRng(1), 2, Player1, "advanced");
    const hand = [card(7, "H")];
    // A fabricated history whose single trick lays down every card but the hand — the real case
    // late in a full advanced match, where `playedCards` eventually covers the whole deck.
    const trick: Trick = {
      leader: Player1,
      plays: createDeck()
        .filter((candidate) => cardId(candidate) !== "7H")
        .map((candidate) => ({ player: Player1, card: candidate })),
    };
    const starred: MatchSession = {
      ...base,
      difficulty: "advanced",
      history: [{ number: 1, tricks: [trick], bids: [], scores: {} }],
      roundTricks: [],
      trick: null,
    };
    const unseen = botUnseen(starred, hand);
    expect(unseen.length).toBeGreaterThan(0); // not emptied
    expect(unseen).toHaveLength(31); // the fallback: the 32 cards minus the hand
    // a leading bot gets a defined mean and a legal card instead of a RuleError
    expect(() => decideCard({ hand, unseen })).not.toThrow();
  });
});
