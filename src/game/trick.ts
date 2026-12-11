// Trick resolution — the stronger card takes the trick: higher rank first, then
// higher suit rank (REQ-002 / TASK-002, DEC-027). Framework-free (DES-001); pure
// functions: inputs are never mutated, outputs are new values.
//
// Sequential play: the leader plays a card, the opponent sees it and then plays. The
// engine receives both cards (the caller models "the opponent chooses after seeing");
// this module only compares them and provides the per-trick bookkeeping that shrinks
// the two hands by one card. The bot's own choice is TASK-004, scoring is TASK-003.
import { RuleError, SUIT_RANK, cardId, otherPlayer, type Card, type PlayerId } from "./types";

/**
 * Compare two distinct cards: the higher rank wins; between equal ranks, the
 * higher suit rank wins (♥ < ♦ < ♠ < ♣ — DES-003 / DEC-027). A trick can never be a
 * tie because every card of the 32-card deck is unique.
 *
 * @param a the first card.
 * @param b the second card.
 * @returns `1` when `a` is the stronger card, `-1` when `b` is — never `0`.
 * @throws {RuleError} when the two cards are the same (rank and suit) — there is
 *   no tie to report, so an identical pair is a caller error (RVW-011).
 */
export function compareCards(a: Card, b: Card): 1 | -1 {
  if (a.rank !== b.rank) {
    return a.rank > b.rank ? 1 : -1;
  }
  if (a.suit === b.suit) {
    throw new RuleError(`two cards are the same (${cardId(a)}): a trick has no tie`);
  }
  return SUIT_RANK[a.suit] > SUIT_RANK[b.suit] ? 1 : -1;
}

/**
 * Resolve a trick: the stronger of the two cards takes it (rank first, then suit
 * rank) and its owner is returned.
 *
 * `leader` is the alias of the player who played `leaderCard` first; `followerCard`
 * is the card the opponent played after seeing it. The caller owns the sequential
 * choice (the bot is TASK-004); the follower's alias is derived as the other side of
 * the duel. Both players are identified by an alias (DEC-008).
 *
 * @param leader the alias of the player who played `leaderCard`.
 * @param leaderCard the card played first (by the follower's opponent).
 * @param followerCard the card played second, after seeing `leaderCard`.
 * @returns the **winner's alias** — `leader` when the leader's card wins, otherwise
 *   the follower's alias.
 * @throws {RuleError} when the two cards are identical (see {@link compareCards}), or
 *   when `leader` is not one of the two known aliases of the duel.
 */
export function resolveTrick(leader: PlayerId, leaderCard: Card, followerCard: Card): PlayerId {
  // validate the leader's alias at the boundary, whatever the cards decide
  const follower = otherPlayer(leader);
  return compareCards(leaderCard, followerCard) === 1 ? leader : follower;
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

/**
 * The lowest card of a hand under the engine's `compareCards` order (rank first,
 * then suit rank) — the **single source** of the "lowest" rule, co-located with the
 * comparison it is built on. It is shared by the play policy ({@link lowestCard} in
 * `play.ts`) and the bot's baseline move (`bot.ts`), so the two never drift apart
 * (RVW-070 / DEC-003).
 *
 * @param hand the hand to inspect (not modified, may be a readonly view).
 * @returns the lowest card, by `compareCards`.
 * @throws {RuleError} when the hand is empty — there is no card to choose (RVW-011).
 */
export function lowestCardOf(hand: readonly Card[]): Card {
  if (hand.length === 0) {
    throw new RuleError("cannot choose the lowest card of an empty hand");
  }
  let lowest = hand[0]!;
  for (let i = 1; i < hand.length; i++) {
    const card = hand[i]!;
    if (compareCards(card, lowest) === -1) lowest = card;
  }
  return lowest;
}
