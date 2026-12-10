// Trick resolution — the stronger card takes the trick: higher value first, then
// higher suit rank (REQ-002 / TASK-002). Framework-free (DES-001); pure functions:
// inputs are never mutated, outputs are new values.
//
// Sequential play: the leader plays a card, the opponent sees it and then plays. The
// engine receives both cards (the caller models "the opponent chooses after seeing");
// this module only compares them and provides the per-trick bookkeeping that shrinks
// the two hands by one card. The bot's own choice is TASK-004, scoring is TASK-003.
import { RuleError, SUIT_RANK, cardId, type Card, type Player } from "./types";

/** The other side of the duel. */
function other(player: Player): Player {
  return player === "human" ? "bot" : "human";
}

/**
 * Compare two distinct cards: the higher value wins; between equal values, the
 * higher suit rank wins (♥ < ♦ < ♠ < ♣ — DES-003). A trick can never be a tie
 * because every card of the 32-card deck is unique.
 *
 * @param a the first card.
 * @param b the second card.
 * @returns `1` when `a` is the stronger card, `-1` when `b` is — never `0`.
 * @throws {RuleError} when the two cards are the same (value and suit) — there is
 *   no tie to report, so an identical pair is a caller error (RVW-011).
 */
export function compareCards(a: Card, b: Card): 1 | -1 {
  if (a.value !== b.value) {
    return a.value > b.value ? 1 : -1;
  }
  if (a.suit === b.suit) {
    throw new RuleError(`two cards are the same (${cardId(a)}): a trick has no tie`);
  }
  return SUIT_RANK[a.suit] > SUIT_RANK[b.suit] ? 1 : -1;
}

/**
 * Resolve a trick: the stronger of the two cards takes it (value first, then suit
 * rank) and its owner is returned.
 *
 * `leaderCard` is the card played by the leader and `followerCard` the card played
 * by the opposing player. `leader` names the side that played `leaderCard` — the
 * default is the human, so `resolveTrick(leaderCard, followerCard)` models a
 * human-led trick. Callers that model a trick led by the bot (the first leader
 * alternates — REQ-005) must pass the actual leader, otherwise the winner would be
 * attributed to the wrong side.
 *
 * @param leaderCard the card played first (by the follower's opponent).
 * @param followerCard the card played second, after seeing `leaderCard`.
 * @param leader the player who played `leaderCard`; defaults to the human.
 * @returns the owner of the winning card.
 * @throws {RuleError} when the two cards are identical (see {@link compareCards}).
 */
export function resolveTrick(
  leaderCard: Card,
  followerCard: Card,
  leader: Player = "human",
): Player {
  return compareCards(leaderCard, followerCard) === 1 ? leader : other(leader);
}

/**
 * Remove one card from a hand by identity — returns a new array (pure).
 *
 * This is the minimal per-trick bookkeeping of sequential play (REQ-002 AC3): once
 * a trick has been played, the leader's hand and the follower's hand each hold one
 * card fewer. The follower's actual choice is the caller's (the bot is TASK-004);
 * this helper only applies it.
 *
 * @param hand the hand to remove from (not modified).
 * @param card the card that was played.
 * @returns a new hand without `card`.
 * @throws {RuleError} when `card` is not in `hand`.
 */
export function removeCard(hand: readonly Card[], card: Card): Card[] {
  const id = cardId(card);
  const index = hand.findIndex((candidate) => cardId(candidate) === id);
  if (index === -1) {
    throw new RuleError(`card ${id} is not in the hand`);
  }
  return [...hand.slice(0, index), ...hand.slice(index + 1)];
}
