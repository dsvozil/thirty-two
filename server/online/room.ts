// The online room engine (TASK-028 / REQ-016 / DES-018, DES-019).
//
// The SERVER is authoritative (DEC-032): it holds the full `MatchSession` and runs the RULE
// ENGINE (`src/game/`, unchanged, imported — never re-implemented) for every intent. Clients
// only ever receive a per-player PROJECTION (DES-019): their own hand plus the public table.
// The opponent's hand is NOT serialised into a client payload (REQ-016 AC5) — the ONE scoped
// exception is `blindReveal` (DES-030 / DEC-041 / DEC-044): the other players' hands appear
// ONLY during a blind round's bidding window (round 1 and the final deal) and are NEVER
// persisted into the stored room row.
//
// This module is transport-agnostic (no express, no HTTP): it deals in rooms, seats, tokens
// and intents. `router.ts` is the thin HTTP/SSE skin over it. Rooms are persisted through the
// repository seam (`db.ts`, TASK-037), so a client that reconnects reads the same state back
// (REQ-016 AC3, REQ-106).
//
// SINGLE-PROCESS FAN-OUT INVARIANT (RVW-706, see DESIGN DES-018): the change listeners live in
// an IN-PROCESS Map, so one Node process must serve every client of a room. A second process
// holds its own Map and its subscribers would miss the other process's broadcasts — they would
// render stale state until their next reconnect poll. Horizontal scale-out therefore needs a
// shared broker (or sticky routing + polling) and is explicitly out of scope for this sprint.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  RuleError,
  biddingContext,
  botStep,
  isBidding,
  isBlindRound,
  lastResolvedTrick,
  legalBids,
  matchRounds,
  placeBid,
  playerPlay,
  roundResults,
  roundSize,
  startMatch,
  tricksWon,
  type Card,
  type MatchSession,
  type PlayerId,
  type Rng,
} from "../../src/game/index.js";
import type { OnlineStore } from "./db.js";
import { envNumber } from "../http/rate-limit.js";
// The projection types have ONE source of truth (RVW-705): the protocol module the client also
// renders. `room.ts` re-exports them below so existing server-side imports keep working.
import type { Projection, SeatView, SessionView } from "../../src/online/protocol.js";
export type { Projection, SeatView, SessionView } from "../../src/online/protocol.js";

/** How long a room code is (chars from {@link ROOM_CODE_ALPHABET}). */
export const ROOM_CODE_LENGTH = 8;
/** Unambiguous base32 alphabet — 32 chars, so `byte % 32` is unbiased (no 0/O/1/I). */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * The room-code shape, derived from the alphabet + length constants (RVW-709) — never a
 * hand-written literal that could drift from the generator (the sprint-6 defect admitted
 * `I`/`O` and lengths 4–32 while the generator emits 8 chars from an `I`/`O`-free alphabet).
 */
export const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

/** Normalise an untrusted room code (coerce + trim + upper-case) before validating it. */
export function normalizeRoomCode(code: unknown): string {
  return String(code ?? "").trim().toUpperCase();
}

/** The default hold window for a room, in ms — 30 minutes (RVW-700/746, REQ-106). */
export const DEFAULT_ROOM_TTL_MS = 30 * 60 * 1000;
/** The default cap on simultaneously stored rooms — the create-capacity guard (RVW-703). */
export const DEFAULT_MAX_ROOMS = 500;

/**
 * Thrown by {@link RoomService.createRoom} when the store is at capacity (RVW-703). The router
 * maps it to `503 Service Unavailable` — the create surface is bounded, not unbounded.
 */
export class RoomCapacityError extends Error {
  constructor(limit: number) {
    super(`room capacity reached (${limit})`);
    this.name = "RoomCapacityError";
  }
}

/** A cryptographically strong room code (REQ-016: unguessable — DES-019). */
export function generateRoomCode(random: (size: number) => Buffer = randomBytes): string {
  const bytes = random(ROOM_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i]! % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

/** One seat of a room: its alias, and whether a human (token hash) or a bot holds it. */
export interface RoomSeat {
  readonly seat: PlayerId;
  /** SHA-256 of the seat's bearer token; `null` for a bot or a free seat. */
  readonly tokenHash: string | null;
  /** True when the seat is filled by the server-run bot (`botStep`). */
  readonly bot: boolean;
  /** Optional public name chosen by a human; bot names are assigned in the projection. */
  readonly displayName?: string;
}

/** A persisted room: the full authoritative state (never sent to a client verbatim). */
export interface RoomState {
  readonly version: 1;
  readonly code: string;
  readonly playerCount: number;
  readonly status: "waiting" | "active" | "over";
  readonly seats: readonly RoomSeat[];
  /** The authoritative match, or `null` while the room is waiting for players. */
  readonly session: MatchSession | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** The hash stored server-side for a bearer token (the raw token is never persisted). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Constant-time comparison of two hex token hashes (length differs ⇒ not equal). */
function tokenMatches(candidateHash: string, storedHash: string): boolean {
  const a = Buffer.from(candidateHash, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

// --- the per-player projection (DES-019 — the single most important invariant) ---
// The view types live in `src/online/protocol.ts` (the shared source of truth, RVW-705) and are
// re-exported above; `project()` below builds them from the authoritative room.

/**
 * Build the per-player projection (DES-019). Explicitly copies each public field and the
 * viewer's own hand — it never spreads the session, so a full `hands` map cannot leak.
 */
export function project(room: RoomState, seat: PlayerId): Projection {
  let botNumber = 0;
  const seats: SeatView[] = room.seats.map((entry) => {
    const displayName = entry.bot
      ? `Bot${++botNumber}`
      : entry.displayName?.trim() || undefined;
    return {
      seat: entry.seat,
      occupied: entry.bot || entry.tokenHash !== null,
      you: entry.seat === seat,
      isBot: entry.bot,
      ...(displayName === undefined ? {} : { displayName }),
    };
  });
  const base = {
    type: "state" as const,
    code: room.code,
    seat,
    status: room.status,
    playerCount: room.playerCount,
    seats,
  };
  const session = room.session;
  if (session === null) return { ...base, session: null };

  const handCounts: Record<PlayerId, number> = {};
  for (const player of session.players) handCounts[player] = (session.hands[player] ?? []).length;
  const yourTurn = session.actor === seat;
  // The engine's phase is relative to its single `human` seat. In an online room,
  // every occupied human seat must see a playable phase on its own turn.
  const actingHuman = session.actor !== null && room.seats.some(
    (entry) => entry.seat === session.actor && entry.tokenHash !== null && !entry.bot,
  );
  const projectedPhase = session.phase === "othersTurn" && actingHuman
    ? "playerTurn"
    : session.phase;
  const bidding = isBidding(session);
  const bids = yourTurn && bidding ? legalBids({ ...session, human: seat }) : [];
  // The per-viewer bidding context (REQ-010 AC2/AC3) — computed by the engine, never re-derived.
  const ctx = biddingContext({ ...session, human: seat });

  // DES-030 / DEC-041 (REQ-016 AC5, REQ-020): the blind reveal is a SCOPED server decision — the
  // OTHER players' hands are included ONLY in a blind round's bidding window. It is computed here
  // on the fly and never stored, so it is absent outside the window and never persisted. This is
  // an explicit reveal, NOT a projection collapse: the default projection carries no other hand.
  const blind = bidding && isBlindRound(session.round - 1, matchRounds(session));
  const blindReveal: Record<PlayerId, readonly Card[]> = {};
  if (blind) {
    for (const player of session.players) {
      if (player !== seat) blindReveal[player] = session.hands[player] ?? [];
    }
  }

  return {
    ...base,
    session: {
      players: session.players,
      round: session.round,
      rounds: matchRounds(session),
      roundFirstLeader: session.roundFirstLeader,
      phase: projectedPhase,
      actor: session.actor,
      hand: session.hands[seat] ?? [],
      handCounts,
      bids: session.bids,
      trick: session.trick,
      history: session.history,
      roundTricks: session.roundTricks,
      roundScores: session.roundScores,
      result: session.result,
      difficulty: session.difficulty,
      legalBids: bids,
      yourTurn,
      roundSize: roundSize(session),
      isLastBidder: ctx.isLast,
      bidEqualiser: ctx.equaliser,
      roundResults: roundResults(session),
      tricksWon: tricksWon(session),
      lastResolvedTrick: lastResolvedTrick(session),
      ...(blind ? { blindReveal } : {}),
    },
  };
}

// --- room mutations (pure: return a new RoomState, or throw the engine's RuleError) ---

/** True when every seat is filled (a human token or a bot) — the room can start. */
function isFull(room: RoomState): boolean {
  return room.seats.every((entry) => entry.bot || entry.tokenHash !== null);
}

/**
 * Advance the server-run bots (REQ-016: "run the bots for any non-human seat") until it is a
 * human's turn or the match is over. `botStep` acts for the current actor; `human` is set to a
 * real seat so the bot guard passes.
 */
function advanceBots(room: RoomState): RoomState {
  let session = room.session;
  if (session === null) return room;
  const botSeats = new Set(room.seats.filter((entry) => entry.bot).map((entry) => entry.seat));
  const humanSeats = room.seats.filter((entry) => entry.tokenHash !== null).map((e) => e.seat);
  const fallback = humanSeats[0] ?? session.players[0]!;
  let guard = 0;
  while (session.phase !== "matchOver" && session.actor !== null && botSeats.has(session.actor)) {
    // A full match is bounded well below this; blowing the guard means the bot loop is STUCK
    // (a real engine defect). Fail loudly instead of silently truncating the match (RVW-707).
    if (guard++ >= BOT_STEP_LIMIT) {
      throw new Error(`advanceBots exceeded ${BOT_STEP_LIMIT} steps — the bot loop did not terminate`);
    }
    session = botStep({ ...session, human: fallback });
  }
  return { ...room, session, status: session.phase === "matchOver" ? "over" : room.status };
}

/** Start the match once the room is full (deal the seats, then let any bots move). */
function startWhenFull(room: RoomState, rng: Rng): RoomState {
  if (room.session !== null || !isFull(room)) return room;
  const players = room.seats.map((entry) => entry.seat);
  const firstHuman = room.seats.find((entry) => entry.tokenHash !== null)?.seat ?? players[0]!;
  const session = startMatch(rng, players.length, firstHuman, "expected");
  return advanceBots({ ...room, status: "active", session });
}

/** Apply one human intent through the engine and advance any bots. Throws RuleError on a bad intent. */
function applyIntent(
  room: RoomState,
  seat: PlayerId,
  run: (session: MatchSession) => MatchSession,
): RoomState {
  if (room.session === null) throw new RuleError("the match has not started");
  const next = run(room.session);
  return advanceBots({ ...room, session: next });
}

/** A seat plays `card` (REQ-016 AC2) — validated by the engine (`playerPlay` → RuleError). */
export function playIntent(room: RoomState, seat: PlayerId, card: Card): RoomState {
  return applyIntent(room, seat, (session) => playerPlay({ ...session, human: seat }, card));
}

/** A seat bids `amount` (REQ-016 AC2) — validated by the engine (`placeBid` → RuleError). */
export function bidIntent(room: RoomState, seat: PlayerId, amount: number): RoomState {
  return applyIntent(room, seat, (session) => placeBid({ ...session, human: seat }, amount));
}

// --- the room service: create / join / authenticate / project / persist ---

export interface CreateRoomOptions {
  /** Seats at the table, 2..5 (REQ-012). Default 2. */
  readonly playerCount?: number;
  /** Seats filled by the server-run bot at creation (solo play). Default 0. */
  readonly bots?: number;
  /** The creator's public name; blank names use the seat alias. */
  readonly displayName?: string;
}

/** A freshly created room: the code to share and the creator's bearer token + seat. */
export interface CreatedRoom {
  readonly code: string;
  readonly token: string;
  readonly seat: PlayerId;
  readonly playerCount: number;
}

/** The result of joining: a bearer token bound to the joining seat. */
export interface JoinedRoom {
  readonly token: string;
  readonly seat: PlayerId;
}

/** The outcome of an intent: success, or a transport status + reason. */
export type IntentOutcome = { readonly ok: true } | { readonly ok: false; readonly status: number; readonly reason: string };

export interface RoomService {
  createRoom(options?: CreateRoomOptions): CreatedRoom;
  joinRoom(code: string, displayName?: string): JoinedRoom | "not-found" | "full";
  authenticate(code: string, token: string): { room: RoomState; seat: PlayerId } | null;
  project(code: string, seat: PlayerId): Projection | null;
  play(code: string, token: string, card: Card): IntentOutcome;
  bid(code: string, token: string, amount: number): IntentOutcome;
  getRoom(code: string): RoomState | null;
  /**
   * Register a change listener for a room; returns an unsubscribe function (SSE push, REQ-016
   * AC2). The listener receives the freshly loaded authoritative room — ONE load+parse per
   * broadcast, however many subscribers (RVW-711).
   */
  subscribe(code: string, listener: (room: RoomState) => void): () => void;
}

export interface RoomServiceOptions {
  readonly store: OnlineStore;
  /** Random source for the deal (shuffle + first leader) — injected (DEC-002). */
  readonly rng?: Rng;
  /** Clock for timestamps — injected so tests are deterministic. */
  readonly now?: () => string;
  /** Room-code generator — injected so tests can pin a code / force a collision. */
  readonly codeGen?: () => string;
  /** The hold window in ms (RVW-700/746); defaults to `ONLINE_ROOM_TTL_MS` or 30 min. */
  readonly ttlMs?: number;
  /** The maximum stored rooms (RVW-703); defaults to `ONLINE_MAX_ROOMS` or {@link DEFAULT_MAX_ROOMS}. */
  readonly maxRooms?: number;
}

const MAX_PLAYERS = 5;
const MIN_PLAYERS = 2;
/** The bot-advance guard (RVW-707): a stuck loop throws rather than truncating silently. */
const BOT_STEP_LIMIT = 1000;

/** The seat alias for the n-th seat (matches the engine's `Player1`…`Player5` aliases). */
function seatAlias(index: number): PlayerId {
  return `Player${index + 1}`;
}

/** Build the online room service (TASK-028), bound to a persistence store (TASK-037). */
export function createRoomService(options: RoomServiceOptions): RoomService {
  const { store } = options;
  const rng = options.rng ?? Math.random;
  const now = options.now ?? (() => new Date().toISOString());
  const codeGen = options.codeGen ?? generateRoomCode;
  const ttlMs = options.ttlMs ?? envNumber(process.env.ONLINE_ROOM_TTL_MS, DEFAULT_ROOM_TTL_MS);
  const maxRooms = options.maxRooms ?? envNumber(process.env.ONLINE_MAX_ROOMS, DEFAULT_MAX_ROOMS);
  const listeners = new Map<string, Set<(room: RoomState) => void>>();

  /**
   * Reclaim every room whose hold window has elapsed (RVW-700/746 — the bounded hold REQ-106
   * promises). Cheap: one indexed-free `updated_at < ?` scan, then a delete per stale code.
   * Runs on create and on join, so a long-lived process never accumulates dead rooms.
   */
  function sweep(): void {
    const cutoff = new Date(Date.parse(now()) - ttlMs).toISOString();
    for (const code of store.listStale(cutoff)) store.deleteRoom(code);
  }

  /**
   * Structural validation of a persisted room (RVW-708): a JSON-parsesable payload is NOT
   * enough — a row missing `seats`, carrying an unknown `status`, or a non-object session
   * would crash the projection. Only a well-formed room V1 is accepted; anything else → null.
   */
  function isRoomState(value: unknown): value is RoomState {
    if (typeof value !== "object" || value === null) return false;
    const room = value as Record<string, unknown>;
    if (room.version !== 1 || typeof room.code !== "string") return false;
    if (typeof room.playerCount !== "number") return false;
    if (room.status !== "waiting" && room.status !== "active" && room.status !== "over") return false;
    if (typeof room.createdAt !== "string" || typeof room.updatedAt !== "string") return false;
    if (!Array.isArray(room.seats)) return false;
    const seatsOk = room.seats.every((entry) => {
      if (typeof entry !== "object" || entry === null) return false;
      const seat = entry as Record<string, unknown>;
      return typeof seat.seat === "string" &&
        typeof seat.bot === "boolean" &&
        (typeof seat.tokenHash === "string" || seat.tokenHash === null) &&
        (seat.displayName === undefined || typeof seat.displayName === "string");
    });
    if (!seatsOk) return false;
    if (room.session !== null && typeof room.session !== "object") return false;
    return true;
  }

  function load(code: string): RoomState | null {
    const row = store.loadRoom(code);
    if (row === null) return null;
    try {
      const parsed: unknown = JSON.parse(row.state);
      if (!isRoomState(parsed) || parsed.code !== code) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function save(room: RoomState): void {
    store.saveRoom(room.code, JSON.stringify(room), room.updatedAt);
  }

  function broadcast(code: string): void {
    const roomListeners = listeners.get(code);
    if (roomListeners === undefined) return;
    // ONE load + parse for the whole fan-out — not once per subscriber (RVW-711).
    const room = load(code);
    if (room === null) return;
    for (const listener of roomListeners) listener(room);
  }

  function freshCode(): string {
    for (let attempt = 0; attempt < 32; attempt++) {
      const code = codeGen();
      if (!store.roomExists(code)) return code;
    }
    throw new Error("could not allocate a unique room code");
  }

  function createRoom(opts: CreateRoomOptions = {}): CreatedRoom {
    sweep(); // reclaim any expired rooms before we measure capacity (RVW-700/746)
    if (store.countRooms() >= maxRooms) throw new RoomCapacityError(maxRooms);
    const playerCount = Math.min(Math.max(Math.trunc(opts.playerCount ?? MIN_PLAYERS), MIN_PLAYERS), MAX_PLAYERS);
    const bots = Math.min(Math.max(Math.trunc(opts.bots ?? 0), 0), playerCount - 1);
    const code = freshCode();
    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(token);
    const seats: RoomSeat[] = [];
    for (let index = 0; index < playerCount; index++) {
      seats.push({
        seat: seatAlias(index),
        tokenHash: index === 0 ? tokenHash : null,
        bot: index > 0 && index <= bots,
        ...(index === 0 && opts.displayName?.trim()
          ? { displayName: opts.displayName.trim() }
          : {}),
      });
    }
    const timestamp = now();
    let room: RoomState = {
      version: 1,
      code,
      playerCount,
      status: "waiting",
      seats,
      session: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    room = startWhenFull(room, rng);
    save(room);
    return { code, token, seat: seats[0]!.seat, playerCount };
  }

  function joinRoom(code: string, displayName?: string): JoinedRoom | "not-found" | "full" {
    sweep(); // a cheap check on join too, so an aged room is reclaimed before it is served
    const room = load(code);
    if (room === null) return "not-found";
    const free = room.seats.find((entry) => !entry.bot && entry.tokenHash === null);
    if (free === undefined) return "full";
    const token = randomBytes(32).toString("base64url");
    const seats = room.seats.map((entry) =>
      entry.seat === free.seat
        ? {
            ...entry,
            tokenHash: hashToken(token),
            ...(displayName?.trim() ? { displayName: displayName.trim() } : {}),
          }
        : entry,
    );
    let updated: RoomState = { ...room, seats, updatedAt: now() };
    updated = startWhenFull(updated, rng);
    save(updated);
    broadcast(code);
    return { token, seat: free.seat };
  }

  function authenticate(code: string, token: string): { room: RoomState; seat: PlayerId } | null {
    const room = load(code);
    if (room === null || token === "") return null;
    const candidate = hashToken(token);
    for (const entry of room.seats) {
      if (entry.tokenHash !== null && tokenMatches(candidate, entry.tokenHash)) {
        return { room, seat: entry.seat };
      }
    }
    return null;
  }

  function mutate(code: string, token: string, run: (room: RoomState, seat: PlayerId) => RoomState): IntentOutcome {
    const auth = authenticate(code, token);
    if (auth === null) return { ok: false, status: 401, reason: "unauthorized" };
    if (auth.room.status !== "active") return { ok: false, status: 409, reason: "the match is not active" };
    try {
      const next = { ...run(auth.room, auth.seat), updatedAt: now() };
      save(next);
      broadcast(code);
      return { ok: true };
    } catch (error) {
      if (error instanceof RuleError) return { ok: false, status: 400, reason: error.message };
      throw error;
    }
  }

  // Only the engine's RuleError is a client error; anything else is a server fault (500).
  function play(code: string, token: string, card: Card): IntentOutcome {
    return mutate(code, token, (room, seat) => playIntent(room, seat, card));
  }
  function bid(code: string, token: string, amount: number): IntentOutcome {
    return mutate(code, token, (room, seat) => bidIntent(room, seat, amount));
  }

  return {
    createRoom,
    joinRoom,
    authenticate,
    project(code, seat) {
      const room = load(code);
      return room === null ? null : project(room, seat);
    },
    play,
    bid,
    getRoom: load,
    subscribe(code, listener) {
      let set = listeners.get(code);
      if (set === undefined) {
        set = new Set();
        listeners.set(code, set);
      }
      set.add(listener);
      return () => {
        set!.delete(listener);
        if (set!.size === 0) listeners.delete(code);
      };
    },
  };
}
