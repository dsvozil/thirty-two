// Trick resolution — the stronger card takes the trick: higher rank strength first, then higher suit
// rank (REQ-002 / TASK-002), generalised to 2–5 played cards in turn order (TASK-025 /
// DEC-028). Framework-free (DES-001); pure functions: inputs are never mutated, outputs are
// new values.
//
// Sequential play: the leader plays a card, the next player sees it and then plays, and so on
// around the table. The engine receives every played card in turn order (the caller models
// "each player chooses after seeing the cards already played"); this module compares them and
// provides the per-trick bookkeeping that shrinks a hand by one card. The bot's own choice is
// the bot module; scoring is the scoring module.
import {
  RANK_STRENGTH,
  RuleError,
  SUIT_RANK,
  cardId,
  type Card,
  type PlayerId,
  type TrickPlay,
} from "./types.js";

/**
 * Compare two distinct cards: the higher rank wins in 7 < 8 < 9 < J < Q < K < 10 < A order;
 * between equal ranks, the higher suit wins (♦ < ♥ < ♠ < ♣). A trick can never be a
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
    return RANK_STRENGTH[a.rank] > RANK_STRENGTH[b.rank] ? 1 : -1;
  }
  if (a.suit === b.suit) {
    throw new RuleError(`two cards are the same (${cardId(a)}): a trick has no tie`);
  }
  return SUIT_RANK[a.suit] > SUIT_RANK[b.suit] ? 1 : -1;
}

/**
 * True when `card` **beats** `currentBest` under the engine's order (`compareCards`): higher
 * rank first, then higher suit rank (REQ-002). The **single home** of "does this card beat the
 * card on the table" — the play page reads it for the hand's advisory splitter and re-implements
 * no rule (REQ-007 AC6 / TASK-062).
 *
 * A card never beats itself: `compareCards` treats the identical pair as a caller error, so it
 * is reported as `false` here rather than thrown — the splitter predicate must be total.
 *
 * @param card the candidate card (from a hand).
 * @param currentBest the strongest card played to the open trick.
 * @returns true when `card` is strictly stronger than `currentBest`.
 */
export function beatsCurrentTrick(card: Card, currentBest: Card): boolean {
  if (cardId(card) === cardId(currentBest)) return false;
  return compareCards(card, currentBest) === 1;
}

/**
 * A hand ordered by value, **highest first** (rank strength, then suit — `compareCards`), returned as a
 * new array (pure; the input is never mutated). The human's hand is drawn in this order so the
 * strongest cards sit at the left (TASK-062 / REQ-007 AC6) and the "beats the trick" prefix the
 * view splits off stays contiguous. The order is itself a rule, so it lives here, not in the view.
 *
 * @param hand the hand to order (not modified, may be a readonly view).
 * @returns a new hand, strongest first.
 */
export function sortByValueDescending(hand: readonly Card[]): Card[] {
  return [...hand].sort((a, b) => (cardId(a) === cardId(b) ? 0 : compareCards(b, a)));
}

/**
 * Resolve a trick: the single highest card (rank strength first, then suit rank) takes it and its
 * owner is returned (REQ-002 AC3 / DEC-028). `plays` holds one card per player, in turn
 * order — the order the cards were laid down, each after seeing the ones before it.
 *
 * @param plays the cards played to the trick, in turn order (2–5 plays in a match).
 * @returns the **winner's alias** — the owner of the highest card.
 * @throws {RuleError} when `plays` is empty, or when two plays hold the same card
 *   (see {@link compareCards}).
 */
export function resolveTrick(plays: readonly TrickPlay[]): PlayerId {
  if (plays.length === 0) {
    throw new RuleError("cannot resolve an empty trick");
  }
  let best = plays[0];
  for (let index = 1; index < plays.length; index++) {
    const play = plays[index];
    if (compareCards(play.card, best.card) === 1) best = play;
  }
  return best.player;
}

/**
 * The strongest card played to an open trick (rank strength, then suit) — the reference the bot's
 * "playing second" rule beats (REQ-006 AC1). The single home of "the strongest card played
 * so far", so the session and the bot never drift apart.
 *
 * @param plays the cards played so far, in turn order.
 * @returns the strongest played card.
 * @throws {RuleError} when `plays` is empty.
 */
export function strongestPlayed(plays: readonly TrickPlay[]): Card {
  if (plays.length === 0) {
    throw new RuleError("cannot take the strongest of an empty trick");
  }
  let best = plays[0].card;
  for (let index = 1; index < plays.length; index++) {
    const card = plays[index].card;
    if (compareCards(card, best) === 1) best = card;
  }
  return best;
}

/**
 * Remove one card from a hand by identity — returns a new array (pure).
 *
 * This is the minimal per-trick bookkeeping of sequential play (REQ-002 AC4): once a card
 * has been played, its owner's hand holds one card fewer. The player's actual choice is the
 * caller's (the bot is the bot module); this helper only applies it.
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
 * The lowest card of a hand under the engine's `compareCards` order (rank strength first,
 * then suit rank) — the **single source** of the "lowest" rule, co-located with the
 * comparison it is built on. It is shared by the play policy (`lowestCard` in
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
  let lowest = hand[0];
  for (let i = 1; i < hand.length; i++) {
    const card = hand[i];
    if (compareCards(card, lowest) === -1) lowest = card;
  }
  return lowest;
}
