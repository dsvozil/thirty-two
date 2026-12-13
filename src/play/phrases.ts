// The shared turn / result / summary PHRASE builders (RVW-1013 / REQ-016 AC6).
//
// Before this module the local `PlayPage` and the online `OnlineMatch` each carried their own
// copy of the same wording (a divergence risk: "Parity is copy here, not structure" — RVW-1013).
// The wording lives here ONCE, typed on the STRUCTURAL session shape both a `MatchSession`
// (local) and a `SessionView` (online projection) satisfy, so the two views read the same
// sentences. Every value is read from the session's EXISTING fields — no rule is derived here
// (REQ-007 AC6): the turn/bid/result are presentation of engine-produced state.
import { isBidding, isLeading, lastResolvedTrick, type Bid, type MatchResult, type Phase, type PlayerId, type Round, type Trick } from "../game";
import { cardLabel, seatName } from "./labels";

/**
 * The session shape the phrase builders read — the common projection of a local `MatchSession`
 * and the online `SessionView` (RVW-926/RVW-1013). `viewer` is the perspective seat ("you").
 */
export interface PhraseSession {
  readonly players: readonly PlayerId[];
  readonly actor: PlayerId | null;
  readonly phase: Phase;
  readonly trick: Trick | null;
  readonly bids: readonly Bid[];
  readonly result: MatchResult | null;
  readonly history: readonly Round[];
  readonly roundTricks: readonly Trick[];
}

/**
 * The bare turn phrase, without a leading capital: `your bid` / a seat's bid, or
 * `you lead` / `your turn` / a seat's lead or turn, or `null` at match over.
 */
export function turnPhrase(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string | null {
  const actor = session.actor;
  if (actor === null) return null;
  const isHuman = actor === viewer;
  const name = isHuman ? "you" : seatName(actor, viewer, names);
  if (isBidding(session)) return isHuman ? "your bid" : `${name}'s bid`;
  const leading = isLeading(session);
  if (isHuman) return leading ? "you lead" : "your turn";
  return leading ? `${name} leads` : `${name}'s turn`;
}

/** Whose turn it is, as display text (null once the match is over). */
export function turnText(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string | null {
  const phrase = turnPhrase(session, viewer, names);
  return phrase === null ? null : phrase[0]!.toUpperCase() + phrase.slice(1);
}

/** The menu's context-line turn phrase: `your turn` / a seat's turn / a match-over note. */
export function menuTurnText(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string {
  return turnPhrase(session, viewer, names) ?? "the match is over";
}

/** The latest bid of the round, as display text (`You bid 1` / a seat name bids 0) — or null. */
export function latestBidText(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string | null {
  const last = session.bids[session.bids.length - 1];
  if (last === undefined) return null;
  return last.player === viewer
    ? `You bid ${last.amount}`
    : `${seatName(last.player, viewer, names)} bids ${last.amount}`;
}

/** The last trick's result line (`You take the trick with A♥`), or null. */
export function resultText(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string | null {
  const trick = lastResolvedTrick(session);
  if (trick === null || trick.winner === undefined) return null;
  const winnerPlay = trick.plays.find((play) => play.player === trick.winner);
  if (winnerPlay === undefined) return null;
  const who =
    trick.winner === viewer ? "You take" : `${seatName(trick.winner, viewer, names)} takes`;
  return `${who} the trick with ${cardLabel(winnerPlay.card)}`;
}

/** The final match summary (match end only); seat names use the optional display-name map. */
export function summaryText(
  session: PhraseSession,
  viewer: PlayerId,
  names?: Readonly<Record<PlayerId, string>>,
): string | null {
  if (session.result === null) return null;
  const { result, points } = session.result;
  const outcome =
    result === "draw" ? "Draw" : result === viewer ? "You win" : `${seatName(result, viewer, names)} wins`;
  const tally = session.players
    .map((player) => `${seatName(player, viewer, names)} ${points[player] ?? 0}`)
    .join(" · ");
  return `${outcome} — points ${tally}`;
}
