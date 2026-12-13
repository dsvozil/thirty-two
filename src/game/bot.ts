// The bot opponent — a rule-based strategy (REQ-006 / TASK-004, DES-004 / DEC-013).
//
// Pure and stateless: `decideCard` computes its move from `{ hand, unseen, playedCard? }`
// alone — no shared state, no randomness, no I/O, and never another player's hand. It is
// framework-free (DEC-001): the policy test (TST-029) scans this file for any network
// call or model/AI client import, and the sprint-1 scan (TST-018) covers it too.
//
// Generalised to 2–5 players (TASK-025 / DEC-028), the bot's two roles are:
//   * playing after ≥ 1 card (`playedCard` present) — the lowest card that beats the
//     **strongest card played so far**, else the lowest card;
//   * leading (`playedCard` absent) — the lowest card whose rank strength strictly beats
//     the average strength of the unseen set, else the lowest card.
import { RANK_STRENGTH, RuleError, type Bid, type Card, type Difficulty } from "./types.js";
import { equalisingBid } from "./bidding.js";
import { compareCards, lowestCardOf } from "./trick.js";

/**
 * The bot's view of the table (REQ-006, DEC-013): its own `hand`, the public `unseen`
 * set, and — when the bot does **not** lead — the `playedCard` (the strongest card
 * already played to the trick). A missing `playedCard` means the bot **leads**.
 *
 * Another player's hand is deliberately absent: it is never given and never read
 * (REQ-006 AC3). The `unseen` set is the bot's entire public information — the 32 cards
 * minus its own hand. TASK-015: the caller may pass an `unseen` set that ALSO excludes the
 * cards already played (the harder `advanced` difficulty); the bot itself is agnostic — it
 * only ever sees the set it is given.
 */
export interface BotInput {
  hand: readonly Card[];
  unseen: readonly Card[];
  playedCard?: Card;
}

/**
 * The arithmetic mean of the ranks' strength values (REQ-006 AC2) — a card "beats
 * the average" when its strength is strictly greater than this mean.
 *
 * @param cards the cards to average (the unseen set when the bot leads).
 * @returns the mean of the card rank-strength values.
 * @throws {RuleError} when `cards` is empty — an empty set has no defined mean, and
 *   returning a silent `0` would mask the boundary (RVW-071 / RVW-011). This cannot
 *   happen in play: when the bot leads, at least one other player holds a card, so the
 *   unseen set is never empty (REQ-006 AC5) — `decideCard` guards that invariant
 *   explicitly before calling this.
 */
export function meanRank(cards: readonly Card[]): number {
  if (cards.length === 0) {
    throw new RuleError("cannot average an empty set of cards");
  }
  let sum = 0;
  for (const card of cards) sum += RANK_STRENGTH[card.rank];
  return sum / cards.length;
}

/**
 * The bot's move (REQ-006). A pure function of `{ hand, unseen, playedCard? }`:
 *
 * - **playing after others** (`playedCard` present) — the lowest card, by `compareCards`,
 *   that beats the strongest card played so far; when nothing beats it, the lowest card;
 * - **leading** (`playedCard` absent) — the lowest card whose **rank strength** strictly
 *   exceeds `meanRank(unseen)`; when nothing beats that average, the lowest card.
 *
 * Suit rank is never compared against the average (REQ-006 "Beats the average").
 *
 * @param input the bot's view — never another player's hand (REQ-006 AC3).
 * @returns a card of the bot's hand (the returned card is always held).
 * @throws {RuleError} when the hand is empty — there is no legal move (REQ-006 AC5).
 */
export function decideCard(input: BotInput): Card {
  const { hand, unseen, playedCard } = input;
  if (hand.length === 0) {
    throw new RuleError("cannot choose a card from an empty hand");
  }
  const lowest = lowestCardOf(hand);
  // When leading, the unseen set is the other players' hands plus the deck: at least one
  // other player holds a card, so it is never empty (REQ-006 AC5). Guard it explicitly
  // rather than letting `meanRank` (or a silent 0) hide the invariant.
  if (playedCard === undefined && unseen.length === 0) {
    throw new RuleError(
      "cannot lead with an empty unseen set: another player holds at least one card (REQ-006 AC5)",
    );
  }
  const average = playedCard === undefined ? meanRank(unseen) : 0;

  let best: Card | undefined;
  for (const candidate of hand) {
    const qualifies =
      playedCard !== undefined
        ? compareCards(candidate, playedCard) === 1
        : RANK_STRENGTH[candidate.rank] > average;
    if (!qualifies) continue;
    if (best === undefined || compareCards(candidate, best) === -1) best = candidate;
  }
  return best ?? lowest;
}

/**
 * The bot's view when it must BID (REQ-006 AC8, REQ-015 / DEC-030): its own `hand`, the
 * public `unseen` set, the round's tricks `r`, the `bidsSoFar` (public), the chosen
 * `difficulty`, and whether the bot is the round's **last** bidder (`isLast`). Another
 * player's hand is deliberately absent (REQ-006 AC3).
 */
export interface BidInput {
  hand: readonly Card[];
  unseen: readonly Card[];
  r: number;
  bidsSoFar: readonly Bid[];
  difficulty: Difficulty;
  isLast: boolean;
}

/**
 * The bot's bid (REQ-006 AC8 / REQ-015). A pure function of `BidInput`:
 *
 * - **`simple`** — the fixed `⌊r/2⌋`;
 * - **`expected`** / **`advanced`** — the count of the bot's cards whose **rank strength** strictly
 *   beats the mean rank strength of the `unseen` set (the same "beats the average" signal as the
 *   leading rule, REQ-006). The harder `advanced` difficulty differs only in the `unseen`
 *   set the session passes (it also excludes the cards already played — TASK-015).
 *
 * The raw value is clamped to `0..r`; when the bot bids **last** it moves off the value that
 * would make the total equal `r` (deterministically: `bid−1`, or `1` when the bid is `0`).
 *
 * @returns a legal bid — an integer in `0..r`, honouring the no-total-hits constraint when last.
 * @throws {RuleError} when the hand is empty (there is no bid to make), or when the `expected`
 *   / `advanced` policy is asked for an empty unseen set (its mean is undefined).
 */
export function decideBid(input: BidInput): number {
  const { hand, unseen, r, bidsSoFar, difficulty, isLast } = input;
  if (hand.length === 0) {
    throw new RuleError("cannot bid without a hand: there is no prediction to make");
  }
  let bid: number;
  if (difficulty === "simple") {
    bid = Math.floor(r / 2);
  } else {
    // `expected` and the harder `advanced` share the policy (TASK-015); they differ only in
    // the `unseen` set the session builds.
    const average = meanRank(unseen);
    bid = 0;
    for (const card of hand) if (RANK_STRENGTH[card.rank] > average) bid++;
  }
  // clamp to the legal range 0..r
  bid = Math.min(Math.max(bid, 0), r);
  if (isLast) {
    const banned = equalisingBid(r, bidsSoFar);
    if (banned !== null && bid === banned) {
      bid = bid > 0 ? bid - 1 : Math.min(1, r);
    }
  }
  return bid;
}

