// Online room engine. Server authoritative: clients receive scoped projections only.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import {
  RuleError, biddingContext, botStep, isBidding, isBlindRound, lastResolvedTrick,
  legalBids, matchRounds, placeBid, playerPlay, roundResults, roundSize,
  startMatch, tricksWon,
  type Card, type MatchSession, type PlayerId, type Rng,
} from "../../src/game/index.js";
import type { OnlineStore } from "./db.js";
import { envNumber } from "../http/rate-limit.js";
import { defaultSeatName } from "../../src/online/seatNames.js";
import type { HostRoomView, HostRequestView, HostSeatView, JoinRequestStatus, Projection, PublicRoom, SeatView, SessionView } from "../../src/online/protocol.js";
export type { HostRoomView, HostRequestView, HostSeatView, JoinRequestStatus, Projection, PublicRoom, SeatView, SessionView } from "../../src/online/protocol.js";

export const ROOM_CODE_LENGTH = 8;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
export function normalizeRoomCode(code: unknown): string { return String(code ?? "").trim().toUpperCase(); }
export const DEFAULT_ROOM_TTL_MS = 30 * 60 * 1000;
export const DEFAULT_MAX_ROOMS = 500;
export class RoomCapacityError extends Error {
  constructor(limit: number) { super(`room capacity reached (${limit})`); this.name = "RoomCapacityError"; }
}
export function generateRoomCode(random: (size: number) => Buffer = randomBytes): string {
  const bytes = random(ROOM_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) code += ROOM_CODE_ALPHABET[bytes[i]! % ROOM_CODE_ALPHABET.length];
  return code;
}
export interface RoomSeat {
  readonly seat: PlayerId;
  readonly seatId: string;
  readonly avatarId?: number;
  readonly tokenHash: string | null;
  readonly bot: boolean;
  readonly displayName?: string;
  readonly lastSeenAt: string | null;
  readonly dismissed: boolean;
  readonly rejoinPending: boolean;
}
export interface RoomJoinRequest {
  readonly id: string;
  readonly tokenHash: string;
  readonly displayName: string;
  readonly kind: "join" | "rejoin";
  readonly seatId?: string;
  readonly status: "pending" | "approved" | "dismissed";
  readonly createdAt: string;
}
export interface RoomState {
  readonly version: 2;
  readonly code: string;
  readonly playerCount: number;
  readonly status: "waiting" | "active" | "over";
  readonly seats: readonly RoomSeat[];
  readonly dismissedSeats: readonly RoomSeat[];
  readonly joinRequests: readonly RoomJoinRequest[];
  readonly hostSeatId: string;
  readonly hostTokenHash: string;
  readonly seatOrderSet: boolean;
  readonly session: MatchSession | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
export function hashToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }
function tokenMatches(candidateHash: string, storedHash: string): boolean {
  const a = Buffer.from(candidateHash, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
function connected(entry: RoomSeat, at: string): boolean {
  if (entry.bot) return true;
  if (entry.dismissed || entry.rejoinPending || entry.tokenHash === null || entry.lastSeenAt === null) return false;
  return Date.parse(at) - Date.parse(entry.lastSeenAt) <= 60_000;
}
function connectionState(entry: RoomSeat, at: string): SeatView["connection"] {
  if (entry.bot) return "connected";
  if (entry.dismissed) return "dismissed";
  if (entry.rejoinPending) return "pending";
  if (entry.tokenHash === null) return "empty";
  return connected(entry, at) ? "connected" : "disconnected";
}
// The colour name is resolved from CURRENT seat order, not persisted as a chosen name.
export function project(room: RoomState, seat: PlayerId, at = new Date().toISOString()): Projection {
  const seats: SeatView[] = room.seats.map((entry, index) => ({
    seat: entry.seat, seatId: entry.seatId, avatarId: entry.avatarId,
    occupied: entry.bot || (entry.tokenHash !== null && !entry.dismissed),
    you: entry.seat === seat, isBot: entry.bot,
    connection: connectionState(entry, at),
    displayName: entry.displayName?.trim() || defaultSeatName(index),
  }));
  const base = { type: "state" as const, code: room.code, seat, status: room.status, playerCount: room.playerCount, seats };
  const session = room.session;
  if (session === null) return { ...base, session: null };
  const handCounts: Record<PlayerId, number> = {};
  for (const player of session.players) handCounts[player] = (session.hands[player] ?? []).length;
  const yourTurn = session.actor === seat;
  const actingHuman = session.actor !== null && room.seats.some(entry => entry.seat === session.actor && entry.tokenHash !== null && !entry.bot);
  const projectedPhase = session.phase === "othersTurn" && actingHuman ? "playerTurn" : session.phase;
  const bidding = isBidding(session);
  const bids = yourTurn && bidding ? legalBids({ ...session, human: seat }) : [];
  const ctx = biddingContext({ ...session, human: seat });
  const blind = bidding && isBlindRound(session.round - 1, matchRounds(session));
  const blindReveal: Record<PlayerId, readonly Card[]> = {};
  if (blind) for (const player of session.players) if (player !== seat) blindReveal[player] = session.hands[player] ?? [];
  return { ...base, session: {
    players: session.players, round: session.round, rounds: matchRounds(session),
    roundFirstLeader: session.roundFirstLeader, phase: projectedPhase, actor: session.actor,
    hand: session.hands[seat] ?? [], handCounts, bids: session.bids, trick: session.trick,
    history: session.history, roundTricks: session.roundTricks, roundScores: session.roundScores,
    result: session.result, difficulty: session.difficulty, legalBids: bids, yourTurn,
    roundSize: roundSize(session), isLastBidder: ctx.isLast, bidEqualiser: ctx.equaliser,
    roundResults: roundResults(session), tricksWon: tricksWon(session),
    lastResolvedTrick: lastResolvedTrick(session), ...(blind ? { blindReveal } : {}),
  } };
}
function isFull(room: RoomState): boolean {
  return room.seats.every(entry => entry.bot || (entry.tokenHash !== null && !entry.dismissed && !entry.rejoinPending));
}
const BOT_STEP_LIMIT = 1000;
function advanceBots(room: RoomState): RoomState {
  let session = room.session;
  if (session === null) return room;
  const botSeats = new Set(room.seats.filter(entry => entry.bot).map(entry => entry.seat));
  const humanSeats = room.seats.filter(entry => entry.tokenHash !== null && !entry.dismissed && !entry.rejoinPending).map(entry => entry.seat);
  const fallback = humanSeats[0] ?? session.players[0]!;
  let guard = 0;
  while (session.phase !== "matchOver" && session.actor !== null && botSeats.has(session.actor)) {
    if (guard++ >= BOT_STEP_LIMIT) throw new Error(`advanceBots exceeded ${BOT_STEP_LIMIT} steps — the bot loop did not terminate`);
    session = botStep({ ...session, human: fallback });
  }
  return { ...room, session, status: session.phase === "matchOver" ? "over" : room.status };
}
function startOrderedMatch(room: RoomState, rng: Rng): RoomState {
  if (room.session !== null || !isFull(room)) return room;
  const players = room.seats.map(entry => entry.seat);
  const firstHuman = room.seats.find(entry => entry.tokenHash !== null && !entry.dismissed && !entry.rejoinPending)?.seat ?? players[0]!;
  return advanceBots({ ...room, status: "active", session: startMatch(rng, players.length, firstHuman, "expected") });
}
function applyIntent(room: RoomState, seat: PlayerId, run: (session: MatchSession) => MatchSession): RoomState {
  if (room.session === null) throw new RuleError("the match has not started");
  return advanceBots({ ...room, session: run(room.session) });
}
export function playIntent(room: RoomState, seat: PlayerId, card: Card): RoomState {
  return applyIntent(room, seat, session => playerPlay({ ...session, human: seat }, card));
}
export function bidIntent(room: RoomState, seat: PlayerId, amount: number): RoomState {
  return applyIntent(room, seat, session => placeBid({ ...session, human: seat }, amount));
}
export interface CreateRoomOptions { readonly playerCount?: number; readonly bots?: number; readonly displayName?: string; }
export interface CreatedRoom { readonly code: string; readonly token: string; readonly hostToken: string; readonly seat: PlayerId; readonly seatId: string; readonly playerCount: number; }
export interface JoinedRoom { readonly requestId: string; readonly token: string; readonly status: "pending"; }
export type IntentOutcome = { readonly ok: true } | { readonly ok: false; readonly status: number; readonly reason: string };
export interface RoomService {
  createRoom(options?: CreateRoomOptions): CreatedRoom;
  listPublicRooms(): readonly PublicRoom[];
  joinRoom(code: string, displayName?: string): JoinedRoom | "not-found" | "full" | "closed";
  requestRejoin(code: string, token: string, displayName?: string): { requestId: string } | "not-found" | "unauthorized" | "closed";
  getJoinRequest(code: string, requestId: string, token: string): JoinRequestStatus | null;
  hostView(code: string, hostToken: string): HostRoomView | null;
  approveRequest(code: string, hostToken: string, requestId: string): "ok" | "unauthorized" | "not-found" | "full" | "closed";
  dismissRequest(code: string, hostToken: string, requestId: string): "ok" | "unauthorized" | "not-found" | "closed";
  dismissSeat(code: string, hostToken: string, seatId: string): "ok" | "unauthorized" | "not-found" | "closed";
  setSeatOrder(code: string, hostToken: string, seatIds: readonly string[]): "ok" | "unauthorized" | "invalid" | "closed";
  startRoom(code: string, hostToken: string): "ok" | "unauthorized" | "not-ready" | "closed";
  closeRoom(code: string, hostToken: string): "ok" | "unauthorized" | "not-found";
  heartbeat(code: string, token: string): boolean;
  authenticate(code: string, token: string): { room: RoomState; seat: PlayerId } | null;
  project(code: string, seat: PlayerId): Projection | null;
  setAvatar(code: string, token: string, avatarId: number): IntentOutcome;
  play(code: string, token: string, card: Card): IntentOutcome;
  bid(code: string, token: string, amount: number): IntentOutcome;
  getRoom(code: string): RoomState | null;
  subscribe(code: string, listener: (room: RoomState) => void): () => void;
}
export interface RoomServiceOptions {
  readonly store: OnlineStore; readonly rng?: Rng; readonly now?: () => string;
  readonly codeGen?: () => string; readonly ttlMs?: number; readonly maxRooms?: number;
}
const MAX_PLAYERS = 5;
const MIN_PLAYERS = 2;
const MAX_SAVED_JOIN_REQUESTS = 50;
function seatAlias(index: number): PlayerId { return `Player${index + 1}`; }
export function createRoomService(options: RoomServiceOptions): RoomService {
  const { store } = options;
  const rng = options.rng ?? Math.random;
  const now = options.now ?? (() => new Date().toISOString());
  const codeGen = options.codeGen ?? generateRoomCode;
  const ttlMs = options.ttlMs ?? envNumber(process.env.ONLINE_ROOM_TTL_MS, DEFAULT_ROOM_TTL_MS);
  const maxRooms = options.maxRooms ?? envNumber(process.env.ONLINE_MAX_ROOMS, DEFAULT_MAX_ROOMS);
  const listeners = new Map<string, Set<(room: RoomState) => void>>();
  function isRoomState(value: unknown): value is RoomState {
    if (typeof value !== "object" || value === null) return false;
    const room = value as Record<string, unknown>;
    if (room.version !== 2 || typeof room.code !== "string" || typeof room.playerCount !== "number") return false;
    if (room.status !== "waiting" && room.status !== "active" && room.status !== "over") return false;
    if (typeof room.createdAt !== "string" || typeof room.updatedAt !== "string") return false;
    if (!Array.isArray(room.seats) || !Array.isArray(room.dismissedSeats) || !Array.isArray(room.joinRequests)) return false;
    const seatsOk = room.seats.every(entry => {
      if (typeof entry !== "object" || entry === null) return false;
      const seat = entry as Record<string, unknown>;
      return typeof seat.seat === "string" && typeof seat.seatId === "string" &&
        typeof seat.bot === "boolean" && (typeof seat.tokenHash === "string" || seat.tokenHash === null) &&
        (seat.displayName === undefined || typeof seat.displayName === "string") &&
        (typeof seat.lastSeenAt === "string" || seat.lastSeenAt === null) &&
        typeof seat.dismissed === "boolean" && typeof seat.rejoinPending === "boolean";
    });
    const dismissedOk = room.dismissedSeats.every(entry => {
      if (typeof entry !== "object" || entry === null) return false;
      const seat = entry as Record<string, unknown>;
      return typeof seat.seat === "string" && typeof seat.seatId === "string" && typeof seat.bot === "boolean" &&
        (typeof seat.tokenHash === "string" || seat.tokenHash === null) && typeof seat.lastSeenAt === "string" &&
        seat.dismissed === true && typeof seat.rejoinPending === "boolean";
    });
    const requestsOk = room.joinRequests.every(entry => {
      if (typeof entry !== "object" || entry === null) return false;
      const request = entry as Record<string, unknown>;
      return typeof request.id === "string" && typeof request.tokenHash === "string" &&
        typeof request.displayName === "string" && (request.kind === "join" || request.kind === "rejoin") &&
        (request.seatId === undefined || typeof request.seatId === "string") &&
        (request.status === "pending" || request.status === "approved" || request.status === "dismissed") &&
        typeof request.createdAt === "string";
    });
    return seatsOk && dismissedOk && requestsOk && typeof room.hostSeatId === "string" &&
      typeof room.hostTokenHash === "string" && typeof room.seatOrderSet === "boolean" &&
      (room.session === null || typeof room.session === "object");
  }
  function migrateLegacy(value: unknown, code: string): RoomState | null {
    if (typeof value !== "object" || value === null) return null;
    const legacy = value as Record<string, unknown>;
    if (legacy.version !== 1 || legacy.code !== code || !Array.isArray(legacy.seats)) return null;
    const seats: RoomSeat[] = (legacy.seats as Record<string, unknown>[]).map(entry => ({
      seat: entry.seat as PlayerId, seatId: `legacy-${code}-${String(entry.seat)}`,
      tokenHash: entry.tokenHash as string | null, bot: entry.bot as boolean,
      ...(typeof entry.displayName === "string" ? { displayName: entry.displayName } : {}),
      lastSeenAt: null, dismissed: false, rejoinPending: false,
    }));
    return { version: 2, code, playerCount: legacy.playerCount as number,
      status: legacy.status as RoomState["status"], seats, dismissedSeats: [], joinRequests: [],
      hostSeatId: "", hostTokenHash: "", seatOrderSet: false,
      session: legacy.session as MatchSession | null,
      createdAt: legacy.createdAt as string, updatedAt: legacy.updatedAt as string };
  }
  function load(code: string): RoomState | null {
    const row = store.loadRoom(code);
    if (row === null) return null;
    try {
      const parsed: unknown = JSON.parse(row.state);
      if (isRoomState(parsed) && parsed.code === code) return parsed;
      const legacy = migrateLegacy(parsed, code);
      return legacy !== null && isRoomState(legacy) ? legacy : null;
    } catch { return null; }
  }
  function save(room: RoomState): void { store.saveRoom(room.code, JSON.stringify(room), room.updatedAt); }
  function broadcast(code: string): void {
    const subscribers = listeners.get(code);
    if (subscribers === undefined) return;
    const room = load(code);
    if (room !== null) for (const listener of subscribers) listener(room);
  }
  function sweep(): void {
    const cutoff = new Date(Date.parse(now()) - ttlMs).toISOString();
    for (const code of store.listStale(cutoff)) {
      const room = load(code);
      if (room !== null && room.status !== "active") store.deleteRoom(code);
    }
  }
  function freshCode(): string {
    for (let attempt = 0; attempt < 32; attempt++) {
      const code = codeGen();
      if (!store.roomExists(code)) return code;
    }
    throw new Error("could not allocate a unique room code");
  }
  function appendJoinRequest(requests: readonly RoomJoinRequest[], next: RoomJoinRequest): readonly RoomJoinRequest[] {
    const pending = requests.filter(entry => entry.status === "pending");
    const history = requests.filter(entry => entry.status !== "pending").slice(-MAX_SAVED_JOIN_REQUESTS);
    return [...history, ...pending, next];
  }
  function createRoom(opts: CreateRoomOptions = {}): CreatedRoom {
    sweep();
    if (store.countRooms() >= maxRooms) throw new RoomCapacityError(maxRooms);
    const playerCount = Math.min(Math.max(Math.trunc(opts.playerCount ?? MIN_PLAYERS), MIN_PLAYERS), MAX_PLAYERS);
    const bots = Math.min(Math.max(Math.trunc(opts.bots ?? 0), 0), playerCount - 1);
    const code = freshCode();
    const token = randomBytes(32).toString("base64url");
    const hostToken = randomBytes(32).toString("base64url");
    const hostSeatId = randomUUID();
    const tokenHash = hashToken(token);
    const seats: RoomSeat[] = [];
    for (let index = 0; index < playerCount; index++) seats.push({
      seat: seatAlias(index), seatId: index === 0 ? hostSeatId : randomUUID(),
      tokenHash: index === 0 ? tokenHash : null, bot: index > 0 && index <= bots,
      lastSeenAt: index === 0 ? now() : null, dismissed: false, rejoinPending: false,
      ...(index === 0 && opts.displayName?.trim() ? { displayName: opts.displayName.trim() } : {}),
    });
    const timestamp = now();
    const room: RoomState = { version: 2, code, playerCount, status: "waiting", seats,
      dismissedSeats: [], joinRequests: [], hostSeatId, hostTokenHash: hashToken(hostToken),
      seatOrderSet: false, session: null, createdAt: timestamp, updatedAt: timestamp };
    save(room);
    return { code, token, hostToken, seat: seats[0]!.seat, seatId: hostSeatId, playerCount };
  }
  function joinRoom(code: string, displayName?: string): JoinedRoom | "not-found" | "full" | "closed" {
    sweep();
    const room = load(code);
    if (room === null) return "not-found";
    if (room.status !== "waiting") return "closed";
    const available = room.seats.filter(entry => !entry.bot && entry.tokenHash === null).length;
    const pending = room.joinRequests.filter(entry => entry.kind === "join" && entry.status === "pending").length;
    if (available <= pending) return "full";
    const token = randomBytes(32).toString("base64url");
    const request: RoomJoinRequest = { id: randomUUID(), tokenHash: hashToken(token),
      displayName: displayName?.trim() || "", kind: "join", status: "pending", createdAt: now() };
    save({ ...room, joinRequests: appendJoinRequest(room.joinRequests, request), updatedAt: now() });
    broadcast(code);
    return { requestId: request.id, token, status: "pending" };
  }
  function authenticate(code: string, token: string): { room: RoomState; seat: PlayerId } | null {
    const room = load(code);
    if (room === null || token === "") return null;
    const candidate = hashToken(token);
    for (const entry of room.seats) if (entry.tokenHash !== null && !entry.dismissed && !entry.rejoinPending && tokenMatches(candidate, entry.tokenHash)) return { room, seat: entry.seat };
    return null;
  }
  function isHost(room: RoomState, token: string): boolean {
    return room.hostTokenHash !== "" && token !== "" && tokenMatches(hashToken(token), room.hostTokenHash);
  }
  function listPublicRooms(): readonly PublicRoom[] {
    sweep();
    return store.listRooms().flatMap(row => {
      const room = load(row.code);
      if (room === null) return [];
      const occupied = room.seats.filter(entry => entry.bot || (entry.tokenHash !== null && !entry.dismissed));
      const connectedCount = room.seats.filter(entry => connected(entry, now())).length;
      const pendingCount = room.joinRequests.filter(entry => entry.status === "pending").length;
      return [{ code: room.code, status: room.status, playerCount: room.playerCount,
        occupiedCount: occupied.length, connectedCount, disconnectedCount: occupied.length - connectedCount,
        pendingCount, canJoin: room.status === "waiting" &&
          room.seats.filter(entry => !entry.bot && entry.tokenHash === null).length >
          room.joinRequests.filter(entry => entry.kind === "join" && entry.status === "pending").length,
        updatedAt: room.updatedAt }];
    });
  }
  function hostView(code: string, hostToken: string): HostRoomView | null {
    const room = load(code);
    if (room === null || !isHost(room, hostToken)) return null;
    const seats: HostSeatView[] = room.seats.map((entry, index) => ({
      seat: entry.seat, seatId: entry.seatId, isBot: entry.bot,
      displayName: !entry.bot && entry.tokenHash === null ? "Open seat" : entry.displayName?.trim() || defaultSeatName(index),
      connection: entry.bot ? "connected" : entry.dismissed ? "dismissed" : entry.tokenHash === null ? "empty" :
        entry.rejoinPending ? "pending" : connected(entry, now()) ? "connected" : "disconnected",
    }));
    for (const entry of room.dismissedSeats) seats.push({ seat: entry.seat, seatId: entry.seatId,
      isBot: false, displayName: entry.displayName?.trim() || "Dismissed player", connection: "dismissed" });
    const requests: HostRequestView[] = room.joinRequests.filter(entry => entry.status === "pending").map(entry => ({
      requestId: entry.id, displayName: entry.displayName || "New player", kind: entry.kind,
      ...(entry.seatId === undefined ? {} : { seatId: entry.seatId }), createdAt: entry.createdAt,
    }));
    return { code: room.code, status: room.status, playerCount: room.playerCount, seats, requests,
      canStart: room.status === "waiting" && isFull(room), orderSelected: room.seatOrderSet,
      orderLocked: room.status !== "waiting" };
  }
  function getJoinRequest(code: string, requestId: string, token: string): JoinRequestStatus | null {
    const room = load(code);
    if (room === null || token === "") return null;
    const candidate = hashToken(token);
    const request = room.joinRequests.find(entry => entry.id === requestId && tokenMatches(candidate, entry.tokenHash));
    if (request === undefined) return null;
    if (request.status !== "approved" || request.seatId === undefined) return { status: request.status, code };
    const seat = room.seats.find(entry => entry.seatId === request.seatId);
    return seat === undefined ? { status: "dismissed", code } : { status: "approved", code, seat: seat.seat, seatId: seat.seatId };
  }
  function requestRejoin(code: string, token: string, displayName?: string): { requestId: string } | "not-found" | "unauthorized" | "closed" {
    const room = load(code);
    if (room === null) return "not-found";
    if (room.status === "over") return "closed";
    if (token === "") return "unauthorized";
    const candidate = hashToken(token);
    const existing = [...room.seats, ...room.dismissedSeats].find(entry => entry.tokenHash !== null && tokenMatches(candidate, entry.tokenHash));
    if (existing === undefined) return "unauthorized";
    const pending = room.joinRequests.find(entry => entry.kind === "rejoin" && entry.seatId === existing.seatId && entry.status === "pending");
    if (pending !== undefined) return { requestId: pending.id };
    const request: RoomJoinRequest = { id: randomUUID(), tokenHash: hashToken(token),
      displayName: displayName?.trim() || existing.displayName?.trim() || "", kind: "rejoin",
      seatId: existing.seatId, status: "pending", createdAt: now() };
    const seats = room.seats.map(entry => entry.seatId === existing.seatId ? { ...entry, rejoinPending: true } : entry);
    const dismissedSeats = room.dismissedSeats.map(entry => entry.seatId === existing.seatId ? { ...entry, rejoinPending: true } : entry);
    save({ ...room, seats, dismissedSeats, joinRequests: appendJoinRequest(room.joinRequests, request), updatedAt: now() });
    broadcast(code);
    return { requestId: request.id };
  }
  function approveRequest(code: string, hostToken: string, requestId: string): "ok" | "unauthorized" | "not-found" | "full" | "closed" {
    const room = load(code);
    if (room === null) return "not-found";
    if (!isHost(room, hostToken)) return "unauthorized";
    const request = room.joinRequests.find(entry => entry.id === requestId && entry.status === "pending");
    if (request === undefined) return "not-found";
    if (request.kind === "join") {
      if (room.status !== "waiting") return "closed";
      const free = room.seats.find(entry => !entry.bot && entry.tokenHash === null);
      if (free === undefined) return "full";
      const seat: RoomSeat = { ...free, seatId: request.id, tokenHash: request.tokenHash,
        displayName: request.displayName, lastSeenAt: now(), dismissed: false, rejoinPending: false };
      save({ ...room, seats: room.seats.map(entry => entry.seat === free.seat ? seat : entry),
        joinRequests: room.joinRequests.map(entry => entry.id === request.id ? { ...entry, status: "approved", seatId: seat.seatId } : entry),
        updatedAt: now() });
      broadcast(code);
      return "ok";
    }
    const current = room.seats.find(entry => entry.seatId === request.seatId);
    if (current !== undefined && !current.dismissed) {
      const seats = room.seats.map(entry => entry.seatId === current.seatId ?
        { ...entry, displayName: request.displayName, lastSeenAt: now(), rejoinPending: false } : entry);
      save({ ...room, seats, joinRequests: room.joinRequests.map(entry => entry.id === request.id ? { ...entry, status: "approved" } : entry), updatedAt: now() });
      broadcast(code);
      return "ok";
    }
    const dismissed = room.dismissedSeats.find(entry => entry.seatId === request.seatId);
    const free = room.seats.find(entry => !entry.bot && entry.tokenHash === null);
    if (dismissed === undefined) return "not-found";
    if (free === undefined) return "full";
    const restored: RoomSeat = { ...dismissed, seat: free.seat, displayName: request.displayName,
      lastSeenAt: now(), dismissed: false, rejoinPending: false };
    save({ ...room, seats: room.seats.map(entry => entry.seat === free.seat ? restored : entry),
      dismissedSeats: room.dismissedSeats.filter(entry => entry.seatId !== dismissed.seatId),
      joinRequests: room.joinRequests.map(entry => entry.id === request.id ? { ...entry, status: "approved" } : entry), updatedAt: now() });
    broadcast(code);
    return "ok";
  }
  function dismissRequest(code: string, hostToken: string, requestId: string): "ok" | "unauthorized" | "not-found" | "closed" {
    const room = load(code);
    if (room === null) return "not-found";
    if (!isHost(room, hostToken)) return "unauthorized";
    const request = room.joinRequests.find(entry => entry.id === requestId && entry.status === "pending");
    if (request === undefined) return "not-found";
    if (request.kind === "rejoin" && room.status === "active") return "closed";
    let seats = room.seats;
    let dismissedSeats = room.dismissedSeats;
    if (request.kind === "rejoin") {
      const current = room.seats.find(entry => entry.seatId === request.seatId);
      if (current !== undefined && current.seatId !== room.hostSeatId) {
        const free: RoomSeat = { seat: current.seat, seatId: randomUUID(), tokenHash: null, bot: false,
          lastSeenAt: null, dismissed: false, rejoinPending: false };
        seats = room.seats.map(entry => entry.seatId === current.seatId ? free : entry);
        dismissedSeats = [...room.dismissedSeats, { ...current, lastSeenAt: current.lastSeenAt ?? now(), dismissed: true, rejoinPending: false }];
      } else {
        dismissedSeats = room.dismissedSeats.map(entry => entry.seatId === request.seatId ? { ...entry, rejoinPending: false } : entry);
      }
    }
    save({ ...room, seats, dismissedSeats,
      joinRequests: room.joinRequests.map(entry => entry.id === request.id ? { ...entry, status: "dismissed" } : entry), updatedAt: now() });
    broadcast(code);
    return "ok";
  }
  function dismissSeat(code: string, hostToken: string, seatId: string): "ok" | "unauthorized" | "not-found" | "closed" {
    const room = load(code);
    if (room === null) return "not-found";
    if (!isHost(room, hostToken)) return "unauthorized";
    if (room.status !== "waiting") return "closed";
    const seat = room.seats.find(entry => entry.seatId === seatId && !entry.bot);
    if (seat === undefined || seat.tokenHash === null || seat.seatId === room.hostSeatId) return "not-found";
    const free: RoomSeat = { seat: seat.seat, seatId: randomUUID(), tokenHash: null, bot: false,
      lastSeenAt: null, dismissed: false, rejoinPending: false };
    const dismissed: RoomSeat = { ...seat, lastSeenAt: seat.lastSeenAt ?? now(), dismissed: true, rejoinPending: false };
    save({ ...room, seats: room.seats.map(entry => entry.seatId === seatId ? free : entry),
      dismissedSeats: [...room.dismissedSeats, dismissed], updatedAt: now() });
    broadcast(code);
    return "ok";
  }
  function setSeatOrder(code: string, hostToken: string, seatIds: readonly string[]): "ok" | "unauthorized" | "invalid" | "closed" {
    const room = load(code);
    if (room === null) return "invalid";
    if (!isHost(room, hostToken)) return "unauthorized";
    if (room.status !== "waiting") return "closed";
    const expected = room.seats.map(entry => entry.seatId);
    if (!isFull(room) || seatIds.length !== expected.length || new Set(seatIds).size !== expected.length ||
      seatIds.some(id => !expected.includes(id))) return "invalid";
    const byId = new Map(room.seats.map(entry => [entry.seatId, entry]));
    const seats = seatIds.map((id, index) => ({ ...byId.get(id)!, seat: seatAlias(index) }));
    save({ ...room, seats, seatOrderSet: true, updatedAt: now() });
    broadcast(code);
    return "ok";
  }
  function startRoom(code: string, hostToken: string): "ok" | "unauthorized" | "not-ready" | "closed" {
    const room = load(code);
    if (room === null) return "not-ready";
    if (!isHost(room, hostToken)) return "unauthorized";
    if (room.status !== "waiting") return "closed";
    if (!isFull(room) || !room.seatOrderSet) return "not-ready";
    save({ ...startOrderedMatch(room, rng), updatedAt: now() });
    broadcast(code);
    return "ok";
  }
  function closeRoom(code: string, hostToken: string): "ok" | "unauthorized" | "not-found" {
    const room = load(code);
    if (room === null) return "not-found";
    if (!isHost(room, hostToken)) return "unauthorized";
    store.deleteRoom(code);
    return "ok";
  }
  function heartbeat(code: string, token: string): boolean {
    const auth = authenticate(code, token);
    if (auth === null) return false;
    const updated: RoomState = { ...auth.room,
      seats: auth.room.seats.map(entry => entry.seat === auth.seat ? { ...entry, lastSeenAt: now() } : entry),
      updatedAt: now() };
    save(updated);
    broadcast(code);
    return true;
  }
  function mutate(code: string, token: string, run: (room: RoomState, seat: PlayerId) => RoomState): IntentOutcome {
    const auth = authenticate(code, token);
    if (auth === null) return { ok: false, status: 401, reason: "unauthorized" };
    if (auth.room.status !== "active") return { ok: false, status: 409, reason: "the match is not active" };
    try {
      const timestamp = now();
      const next: RoomState = { ...run(auth.room, auth.seat),
        seats: auth.room.seats.map(entry => entry.seat === auth.seat ? { ...entry, lastSeenAt: timestamp } : entry),
        updatedAt: timestamp };
      save(next);
      broadcast(code);
      return { ok: true };
    } catch (error) {
      if (error instanceof RuleError) return { ok: false, status: 400, reason: error.message };
      throw error;
    }
  }
  function play(code: string, token: string, card: Card): IntentOutcome { return mutate(code, token, (room, seat) => playIntent(room, seat, card)); }
  function bid(code: string, token: string, amount: number): IntentOutcome { return mutate(code, token, (room, seat) => bidIntent(room, seat, amount)); }
  return { createRoom, joinRoom, listPublicRooms, requestRejoin, getJoinRequest, hostView, approveRequest,
    dismissRequest, dismissSeat, setSeatOrder, startRoom, closeRoom, heartbeat, authenticate,
    project(code, seat) { const room = load(code); return room === null ? null : project(room, seat, now()); },
    setAvatar(code, token, avatarId) {
      if (!Number.isInteger(avatarId) || avatarId < 0 || avatarId > 7) return { ok: false, status: 400, reason: "invalid avatar" };
      const auth = authenticate(code, token);
      if (auth === null) return { ok: false, status: 401, reason: "unauthorized" };
      save({ ...auth.room, seats: auth.room.seats.map(entry => entry.seat === auth.seat ? { ...entry, avatarId } : entry), updatedAt: now() });
      broadcast(code);
      return { ok: true };
    },
    play, bid, getRoom: load,
    subscribe(code, listener) {
      let set = listeners.get(code);
      if (set === undefined) { set = new Set(); listeners.set(code, set); }
      set.add(listener);
      return () => { set!.delete(listener); if (set!.size === 0) listeners.delete(code); };
    },
  };
}
