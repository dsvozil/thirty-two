// The bot opponent — a rule-based strategy (REQ-006 / TASK-004, DES-004 / DEC-013).
//
// Pure and stateless: `decideCard` computes its move from `{ hand, unseen, playedCard? }`
// alone — no shared state, no randomness, no I/O, and never the opponent's hand. It is
// framework-free (DEC-001): the policy test (TST-029) scans this file for any network
// call or model/AI client import, and the sprint-1 scan (TST-018) covers it too.
//
// The two roles of the duel (REQ-006):
//   * playing second (`playedCard` present) — the lowest card that beats the card just
//     played, else the lowest card;
//   * leading (`playedCard` absent) — the lowest card whose value strictly beats the
//     average value of the unseen set, else the lowest card.
import { RuleError, type Card } from "./types";
import { compareCards, lowestCardOf } from "./trick";

/**
 * The bot's view of the table (REQ-006, DEC-013): its own `hand`, the public `unseen`
 * set, and — when the bot plays **second** — the `playedCard` the opponent just laid
 * down. A missing `playedCard` means the bot **leads**.
 *
 * The opponent's hand is deliberately absent: it is never given and never read
 * (REQ-006 AC3). The `unseen` set is the bot's entire public information — the 32
 * cards minus its own hand (the current version; subtracting the cards already played
 * is the deferred difficulty refinement, TASK-015).
 */
export interface BotInput {
  hand: readonly Card[];
  unseen: readonly Card[];
  playedCard?: Card;
}

/**
 * The arithmetic mean of the values of `cards` (REQ-006 AC2) — the reference the
 * leading rule compares against: a card "beats the average" when its value is
 * strictly greater than this mean (`card.value > mean(unseen values)`).
 *
 * @param cards the cards to average (the unseen set when the bot leads).
 * @returns the mean of the card values.
 * @throws {RuleError} when `cards` is empty — an empty set has no defined mean, and
 *   returning a silent `0` would mask the boundary (RVW-071 / RVW-011). This cannot
 *   happen in play: when the bot leads, the opponent holds at least one card, so the
 *   unseen set is never empty (REQ-006 AC5) — `decideCard` guards that invariant
 *   explicitly before calling this.
 */
export function meanValue(cards: readonly Card[]): number {
  if (cards.length === 0) {
    throw new RuleError("cannot average an empty set of cards");
  }
  let sum = 0;
  for (const card of cards) sum += card.value;
  return sum / cards.length;
}

/**
 * The bot's move (REQ-006). A pure function of `{ hand, unseen, playedCard? }`:
 *
 * - **playing second** (`playedCard` present) — the lowest card, by `compareCards`,
 *   that beats the played card; when nothing beats it, the lowest card;
 * - **leading** (`playedCard` absent) — the lowest card whose **value** strictly
 *   exceeds `meanValue(unseen)`; when nothing beats that average, the lowest card.
 *
 * Suit rank is never compared against the average (REQ-006 "Beats the average").
 *
 * @param input the bot's view — never the opponent's hand (REQ-006 AC3).
 * @returns a card of the bot's hand (the returned card is always held).
 * @throws {RuleError} when the hand is empty — there is no legal move (REQ-006 AC5).
 */
export function decideCard(input: BotInput): Card {
  const { hand, unseen, playedCard } = input;
  if (hand.length === 0) {
    throw new RuleError("cannot choose a card from an empty hand");
  }
  const lowest = lowestCardOf(hand);
  // When leading, the unseen set is the opponent's hand plus the deck: the opponent
  // holds at least one card, so it is never empty (REQ-006 AC5). Guard it explicitly
  // rather than letting `meanValue` (or a silent 0) hide the invariant.
  if (playedCard === undefined && unseen.length === 0) {
    throw new RuleError(
      "cannot lead with an empty unseen set: the opponent holds at least one card (REQ-006 AC5)",
    );
  }
  const average = playedCard === undefined ? meanValue(unseen) : 0;

  let best: Card | undefined;
  for (const candidate of hand) {
    const qualifies =
      playedCard !== undefined
        ? compareCards(candidate, playedCard) === 1
        : candidate.value > average;
    if (!qualifies) continue;
    if (best === undefined || compareCards(candidate, best) === -1) best = candidate;
  }
  return best ?? lowest;
}
