// Full-match composition (TST-017 / REQ-001, REQ-002, REQ-005), generalised to 2–5 players
// (TASK-025 / DEC-028).
//
// The rules engine is a set of small pure helpers (deck · trick · turn order · scoring). This
// module wires them into a *whole match* so the composition itself is exercised: deal a round
// to every seat, play its tricks in turn order, resolve each one with the real `resolveTrick`,
// hand the lead to the trick's winner, then score the round and the match. It stays
// framework-free and pure (DEC-001 / DES-001) — the only randomness comes from the injected
// `Rng` (DEC-002).
import {
  clampRounds,
  maxRounds,
  pyramidRound,
  nextSeat,
  seats,
  type Card,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type Rng,
  type Round,
  type Trick,
  type TrickPlay,
} from "./types.js";
import { createDeck, dealRound, shuffle } from "./deck.js";
import { firstLeader, nextLeader, roundFirstLeader } from "./match.js";
import { lowestCardOf, removeCard, resolveTrick } from "./trick.js";
import { scoreMatch } from "./scoring.js";

/**
 * A scripted policy: given a hand, the table context (who is leading, and the cards already
 * laid down in turn order) choose the card to play. Every seat uses a policy, so the
 * sequential choice of REQ-002 AC4 ("each player chooses with the cards already played known")
 * is modelled explicitly. A policy must return a card of the hand it is given.
 */
export type ChooseCard = (
  hand: readonly Card[],
  context: { player: PlayerId; leader: PlayerId; playedCards: readonly Card[] },
) => Card;

/**
 * The default scripted policy: play the lowest card (lower rank, then lower suit rank).
 * Deterministic, and independent of the cards already played — a valid baseline.
 * @throws {RuleError} when the hand is empty (no card to play).
 */
export const lowestCard: ChooseCard = (hand) => lowestCardOf(hand);

/** One round played through the engine: the finished `Round` and the cards left. */
export interface RoundPlay {
  round: Round;
  remaining: Card[];
}

/** The seats of a trick in turn order: the leader first, then around the table. */
function turnOrder(leader: PlayerId, players: readonly PlayerId[]): PlayerId[] {
  const order: PlayerId[] = [];
  let seat = leader;
  for (let step = 0; step < players.length; step++) {
    order.push(seat);
    seat = nextSeat(seat, players);
  }
  return order;
}

/**
 * Play one round end-to-end: deal `cards` cards to each seat, then play `cards` tricks. The
 * first trick is led by `roundFirstLeader(roundIndex, matchFirstLeader, players)`; each further
 * trick is led by the previous trick's winner (REQ-005 AC3). Within a trick every seat plays
 * once, in turn order, after seeing the cards already laid down (DEC-028).
 *
 * TASK-045: the round's card count (`cards`, the pyramid value for `roundIndex`) is passed
 * explicitly — the round *index* and its card count differ (`Round.number` is the index).
 *
 * @param deck the current deck order (not modified).
 * @param roundIndex the 1-based round index (drives the leader rotation).
 * @param cards the number of cards each seat is dealt this round (the pyramid value).
 * @param matchFirstLeader the alias chosen for the match's first trick.
 * @param players the table's seats, in seat order (2–5).
 * @param policy the scripted card-choosing policy (defaults to {@link lowestCard}).
 * @returns the scored `Round` and the cards that remain in the deck.
 */
export function playRound(
  deck: readonly Card[],
  roundIndex: number,
  cards: number,
  matchFirstLeader: PlayerId,
  players: readonly PlayerId[],
  policy: ChooseCard = lowestCard,
): RoundPlay {
  const deal = dealRound(deck, cards, players);
  const hands: Record<PlayerId, Card[]> = {};
  for (const player of players) hands[player] = [...(deal[player] ?? [])];

  let leader = roundFirstLeader(roundIndex, matchFirstLeader, players);
  const tricks: Trick[] = [];
  for (let played = 0; played < cards; played++) {
    const plays: TrickPlay[] = [];
    for (const player of turnOrder(leader, players)) {
      const playedCards = plays.map((play) => play.card);
      const card = policy(hands[player]!, { player, leader, playedCards });
      plays.push({ player, card });
      hands[player] = removeCard(hands[player]!, card);
    }
    const winner = resolveTrick(plays);
    const trick: Trick = { leader, plays, winner };
    tricks.push(trick);
    leader = nextLeader(trick); // REQ-005 AC3: the winner leads the next trick
  }

  return {
    // TASK-007: a `Round` now carries its bids and points. `playRound` is the low-level
    // composition (REQ-001/002/005) and does NOT bid (bidding is the session's job), so its
    // rounds carry no bids and score no points. `scoreMatch` ranks every seat that appears
    // (a seat with no point entry counts as 0 — RVW-503), so with no points at all the
    // outcome falls to the trick tie-break — the deal→trick→leader behaviour this exercises.
    round: { number: roundIndex, tricks, bids: [], scores: {} },
    remaining: deck.slice(cards * players.length),
  };
}

/** The outcome of a full match: the result, the finished rounds, and the end state. */
export interface MatchOutcome {
  result: MatchResult;
  rounds: Round[];
  state: MatchState;
}

/**
 * Play a whole match through the real engine. Shuffles a fresh 32-card deck,
 * picks the match's first leader at random, plays each round with {@link playRound}, and
 * scores the match.
 *
 * **Honest contract (RVW-500):** this low-level composition does **not bid** — no round gets
 * a prediction — so every round's `scores` is empty, `result.points` is `{}`, and the
 * `result` is decided by the **trick tie-break** among the seats that appear (each at 0
 * points), not by a prediction-points match. Use it for the deal→trick→leader→score
 * integration (TST-017); for a points-scored match drive the session (`startMatch` →
 * `placeBid`/`playerPlay`/`botStep`).
 *
 * @param rng the injected random source (shuffle + first leader) — DEC-002.
 * @param players the table's seats, in seat order (2–5; default a two-player duel).
 * @param policy the scripted card-choosing policy (defaults to {@link lowestCard}).
 * @param rounds the requested number of **pyramid** rounds (TASK-045; omitted → the full
 *   pyramid `2·M`); clamped to `1..2·M` for a shorter match.
 * @returns the `MatchResult`, the finished rounds, and the final `MatchState`.
 */
export function playMatch(
  rng: Rng,
  players: readonly PlayerId[] = seats(2),
  policy: ChooseCard = lowestCard,
  rounds?: number,
): MatchOutcome {
  const peak = maxRounds(players.length);
  const total = rounds === undefined ? 2 * peak : clampRounds(rounds, players.length);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng, players);

  let remaining: Card[] = [];
  const roundsPlayed: Round[] = [];
  for (let index = 1; index <= total; index++) {
    // TASK-044/045: every round is dealt from a freshly shuffled FULL deck; the round's card
    // count is the pyramid value for its index.
    const deck = shuffle(createDeck(), rng);
    const played = playRound(deck, index, pyramidRound(index, peak), matchFirstLeader, players, policy);
    roundsPlayed.push(played.round);
    remaining = played.remaining;
  }

  const result = scoreMatch(roundsPlayed);
  const state: MatchState = { deck: remaining, round: total, history: roundsPlayed };
  return { result, rounds: roundsPlayed, state };
}
