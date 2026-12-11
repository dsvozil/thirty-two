// The online protocol the client renders (TASK-038 / REQ-017). These types mirror the
// server's per-player PROJECTION (`server/online/room.ts`) — the client is a thin view over
// the stream: it renders exactly what the server pushes and derives no rule (REQ-007 AC6).
//
// The projection deliberately carries only the viewer's own hand plus the public table
// (bids/tricks/scores); the opponent's hand is never sent (REQ-016 AC5, DES-019).
import type { Bid, Card, Difficulty, MatchResult, Phase, PlayerId, Round, Trick } from "../game";

/** One seat's public row: taken, and whether it is the viewer. */
export interface SeatView {
  readonly seat: PlayerId;
  readonly occupied: boolean;
  readonly you: boolean;
}

/** The public match view the server pushes to one client. */
export interface SessionView {
  readonly players: readonly PlayerId[];
  readonly round: number;
  readonly roundFirstLeader: PlayerId;
  readonly phase: Phase;
  readonly actor: PlayerId | null;
  readonly hand: readonly Card[];
  readonly handCounts: Record<PlayerId, number>;
  readonly bids: readonly Bid[];
  readonly trick: Trick | null;
  readonly history: readonly Round[];
  readonly roundTricks: readonly Trick[];
  readonly roundScores: Record<PlayerId, number>;
  readonly result: MatchResult | null;
  readonly difficulty: Difficulty;
  readonly legalBids: number[];
  readonly yourTurn: boolean;
}

/** The whole payload of one `state` SSE frame. */
export interface Projection {
  readonly type: "state";
  readonly code: string;
  readonly seat: PlayerId;
  readonly status: "waiting" | "active" | "over";
  readonly playerCount: number;
  readonly seats: readonly SeatView[];
  readonly session: SessionView | null;
}

/** The room the server created (returned once, at create time). */
export interface CreatedRoom {
  readonly code: string;
  readonly token: string;
  readonly seat: PlayerId;
  readonly playerCount: number;
}

/** The seat the server granted on join. */
export interface JoinedRoom {
  readonly token: string;
  readonly seat: PlayerId;
}
