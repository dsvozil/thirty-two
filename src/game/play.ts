// Full-match composition (TST-017 / REQ-001, REQ-002, REQ-003, REQ-005).
//
// The rules engine is a set of small pure helpers (deck · trick · turn order ·
// scoring). This module wires them into a *whole match* so the composition itself is
// exercised: deal a round, play its tricks in turn order, resolve each one with the
// real `resolveTrick`, hand the lead to the trick's winner, then score the round and
// the match. It stays framework-free and pure (DEC-001 / DES-001) — the only
// randomness comes from the injected `Rng` (DEC-002).
import {
  Player1,
  Player2,
  ROUNDS,
  RuleError,
  otherPlayer,
  type Card,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type Rng,
  type Round,
  type Trick,
} from "./types";
import { createDeck, dealRound, shuffle } from "./deck";
import { firstLeader, nextLeader, roundFirstLeader } from "./match";
import { compareCards, removeCard, resolveTrick } from "./trick";
import { scoreMatch, scoreRound } from "./scoring";

/**
 * A scripted policy: given a hand, and (when following a trick) the leader's already
 * played card, choose the card to play. Both sides use a policy, so the sequential
 * choice of REQ-002 AC3 ("the opponent sees the leader's card and then plays") is
 * modelled explicitly. Policies must return a card of the hand they are given.
 */
export type ChooseCard = (
  hand: readonly Card[],
  context: { player: PlayerId; leader: PlayerId; leaderCard: Card | null },
) => Card;

/**
 * The default scripted policy: play the lowest card (lower value, then lower suit
 * rank). Deterministic, and independent of the leader's card — a valid baseline.
 * @throws {RuleError} when the hand is empty (no card to play).
 */
export const lowestCard: ChooseCard = (hand) => {
  if (hand.length === 0) {
    throw new RuleError("cannot choose a card from an empty hand");
  }
  return [...hand].sort((a, b) => compareCards(a, b))[0]!;
};

/** One round played through the engine: the finished `Round` and the cards left. */
export interface RoundPlay {
  round: Round;
  remaining: Card[];
}

/**
 * Play one round end-to-end: deal `round` cards to each side, then play `round`
 * tricks. The first trick is led by `roundFirstLeader(round, matchFirstLeader)`; each
 * further trick is led by the previous trick's winner (REQ-005 AC3).
 *
 * @param deck the current deck order (not modified).
 * @param round the round number, 1..3.
 * @param matchFirstLeader the alias chosen for the match's first trick.
 * @param policy the scripted card-choosing policy (defaults to {@link lowestCard}).
 * @returns the scored `Round` and the cards that remain in the deck.
 */
export function playRound(
  deck: readonly Card[],
  round: Round["number"],
  matchFirstLeader: PlayerId,
  policy: ChooseCard = lowestCard,
): RoundPlay {
  const deal = dealRound(deck, round);
  const hands: Record<PlayerId, Card[]> = {
    [Player1]: [...deal.Player1],
    [Player2]: [...deal.Player2],
  };

  let leader = roundFirstLeader(round, matchFirstLeader);
  const tricks: Trick[] = [];
  for (let played = 0; played < round; played++) {
    const leaderCard = policy(hands[leader], { player: leader, leader, leaderCard: null });
    const follower = otherPlayer(leader);
    // the follower chooses after seeing the leader's card (REQ-002 AC3)
    const followerCard = policy(hands[follower], { player: follower, leader, leaderCard });
    hands[leader] = removeCard(hands[leader], leaderCard);
    hands[follower] = removeCard(hands[follower], followerCard);
    const winner = resolveTrick(leader, leaderCard, followerCard);
    const trick: Trick = { leader, leaderCard, followerCard, winner };
    tricks.push(trick);
    leader = nextLeader(trick); // REQ-005 AC3: the winner leads the next trick
  }

  return { round: { number: round, tricks, winner: scoreRound(tricks) }, remaining: deal.remaining };
}

/** The outcome of a full match: the tallies, the finished rounds, and the end state. */
export interface MatchOutcome {
  result: MatchResult;
  rounds: Round[];
  state: MatchState;
}

/**
 * Play a whole three-round match through the real engine. Shuffles a fresh 32-card
 * deck, picks the match's first leader at random, plays each round with {@link playRound},
 * and scores the match.
 *
 * @param rng the injected random source (shuffle + first leader) — DEC-002.
 * @param policy the scripted card-choosing policy (defaults to {@link lowestCard}).
 * @returns the `MatchResult`, the three finished rounds, and the final `MatchState`.
 */
export function playMatch(rng: Rng, policy: ChooseCard = lowestCard): MatchOutcome {
  const deck = shuffle(createDeck(), rng);
  const scratch: MatchState = { deck: [], round: 1, history: [] };
  const matchFirstLeader = firstLeader(scratch, rng);

  let remaining = deck;
  const rounds: Round[] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    const played = playRound(remaining, round as Round["number"], matchFirstLeader, policy);
    rounds.push(played.round);
    remaining = played.remaining;
  }

  const result = scoreMatch(rounds);
  const state: MatchState = { deck: remaining, round: ROUNDS, history: rounds };
  return { result, rounds, state };
}
