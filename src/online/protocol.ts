// The online protocol — the SINGLE SOURCE OF TRUTH for the wire types (RVW-705).
//
// These are the types the client renders AND the types the server builds: `server/online/room.ts`
// imports them with `import type` and re-exports them, so the projection the server produces and
// the projection the client consumes can no longer drift apart (the sprint-6 defect: the client
// hand-mirrored this file, and a server-side field change was invisible to the suite).
//
// The projection deliberately carries only the viewer's own hand plus the public table
// (bids/tricks/scores); the opponent's hand is never sent (REQ-016 AC5, DES-019).
//
// The game import is explicit (`.js`) so this module also type-checks under the server's
// NodeNext program (tsconfig.server.json), not only the client's bundler program.
import type {
  Bid,
  Card,
  Difficulty,
  MatchResult,
  Phase,
  PlayerId,
  Round,
  RoundResult,
  Trick,
} from "../game/index.js";

/** One seat's public row: taken, and whether it is the viewer. */
export interface SeatView {
  readonly avatarId?: number;
  readonly seat: PlayerId;
  /** Stable, room-unique identity; unlike `seat`, this does not change when order is set. */
  readonly seatId: string;
  readonly occupied: boolean;
  readonly you: boolean;
  readonly isBot: boolean;
  readonly connection: "connected" | "disconnected" | "pending" | "dismissed" | "empty";
  /** Public display name for this seat; absent for unnamed human seats. */
  readonly displayName?: string;
}

export interface PublicRoom {
  readonly code: string;
  readonly status: "waiting" | "active" | "over";
  readonly playerCount: number;
  readonly occupiedCount: number;
  readonly connectedCount: number;
  readonly disconnectedCount: number;
  readonly pendingCount: number;
  readonly canJoin: boolean;
  readonly updatedAt: string;
}

export interface JoinRequestCreated {
  readonly requestId: string;
  readonly token: string;
  readonly status: "pending";
}

export interface JoinRequestStatus {
  readonly status: "pending" | "approved" | "dismissed";
  readonly code: string;
  readonly seat?: PlayerId;
  readonly seatId?: string;
}

export interface HostSeatView {
  readonly seat: PlayerId;
  readonly seatId: string;
  readonly isBot: boolean;
  readonly displayName: string;
  readonly connection: "connected" | "disconnected" | "pending" | "dismissed" | "empty";
}

export interface HostRequestView {
  readonly requestId: string;
  readonly displayName: string;
  readonly kind: "join" | "rejoin";
  readonly seatId?: string;
  readonly createdAt: string;
}

export interface HostRoomView {
  readonly code: string;
  readonly status: "waiting" | "active" | "over";
  readonly playerCount: number;
  readonly seats: readonly HostSeatView[];
  readonly requests: readonly HostRequestView[];
  readonly canStart: boolean;
  readonly orderSelected: boolean;
  readonly orderLocked: boolean;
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
  /** The round's tricks available (r) — the top of the 0..r bid range (REQ-010). */
  readonly roundSize: number;
  /** The match's round count (the pyramid length) — display only (REQ-007). */
  readonly rounds: number;
  /** Whether the viewer is the round's LAST bidder (REQ-010 AC2). */
  readonly isLastBidder: boolean;
  /** The equalising value removed when the viewer bids last (`null` otherwise, REQ-010 AC3). */
  readonly bidEqualiser: number | null;
  /** The current round's per-seat prediction outcome (`roundResults`) — REQ-014. */
  readonly roundResults: Readonly<Record<PlayerId, RoundResult>>;
  /** The live trick tally per seat (`tricksWon`) — orders the points panel (TASK-045). */
  readonly tricksWon: Readonly<Record<PlayerId, number>>;
  /** The last resolved trick (`lastResolvedTrick`) — drives the trick-result overlay (TASK-053). */
  readonly lastResolvedTrick: Trick | null;
  /**
   * DES-030 (REQ-016 AC5 / REQ-020): the SCOPED blind reveal — the OTHER players' hands, present
   * ONLY during a blind round's bidding window and **never persisted**. It is a server-computed
   * decision (not a projection collapse); the field is ABSENT outside the window, so no hand ever
   * crosses the wire outside a blind bidding window.
   */
  readonly blindReveal?: Readonly<Record<PlayerId, readonly Card[]>>;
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
  /** Separate credential for host-only room management. */
  readonly hostToken: string;
  readonly seat: PlayerId;
  readonly seatId: string;
  readonly playerCount: number;
}

/** The result of requesting a seat; admission is completed by the host. */
export type JoinedRoom = JoinRequestCreated;
