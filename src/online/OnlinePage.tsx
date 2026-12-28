// The online mode container (TASK-038 / REQ-017): it owns the room + the streamed projection
// and switches between the lobby and the match view. The network lives in `client.ts`; this
// component holds view state only.
import { useEffect, useState } from "react";
import { colors } from "../theme";
import HelpScreen from "../play/HelpScreen";
import { dialogPanelStyle, scrimStyle } from "../play/overlay";
import { createHttpClient, type OnlineClient } from "./client";
import { OnlineLobby } from "./OnlineLobby";
import { OnlineMatch } from "./OnlineMatch";
import { OnlineRoomPanel } from "./OnlineRoomPanel";
import {
  clearOnlineCredentials,
  readOnlineCredentials,
  writeOnlineCredentials,
  type StoredOnlineCredentials,
} from "./credentials";
import type { HostRoomView, Projection, PublicRoom } from "./protocol";

export interface OnlinePageProps {
  /** The transport — injected in tests; defaults to the real HTTP/SSE client. */
  readonly client?: OnlineClient;
  readonly onBack?: () => void;
  /** The name entered on the main menu; sent to the server for this seat. */
  readonly displayName?: string;
}

interface RoomRef {
  readonly code: string;
  readonly token: string;
  readonly hostToken?: string;
  readonly seat?: string;
  readonly seatId?: string;
  /** The table size the creator chose (0 for a joiner — unknown). TASK-046. */
  readonly playerCount: number;
  /** How many seats are server-run bots (0 for a joiner). TASK-046. */
  readonly bots: number;
}

interface PendingRoom {
  readonly code: string;
  readonly token: string;
  readonly hostToken?: string;
  readonly requestId: string;
  readonly requestKind: "join" | "rejoin";
  readonly displayName: string;
  readonly status: "pending" | "dismissed";
}

export default function OnlinePage({ client, onBack, displayName }: OnlinePageProps) {
  // A STABLE transport: created once, so the SSE effect does not re-subscribe on every
  // state push (a fresh object each render would churn the stream).
  const [transport] = useState<OnlineClient>(() => client ?? createHttpClient());
  const [room, setRoom] = useState<RoomRef | null>(null);
  const [credentials, setCredentials] = useState<StoredOnlineCredentials | null>(null);
  const [pendingRoom, setPendingRoom] = useState<PendingRoom | null>(null);
  const [rejoinChoice, setRejoinChoice] = useState<StoredOnlineCredentials | null>(null);
  const [hostView, setHostView] = useState<HostRoomView | null>(null);
  const [publicRooms, setPublicRooms] = useState<readonly PublicRoom[]>([]);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // RVW-1007 (REQ-008 AC8): the in-match "How to play" overlay and the "New match" confirmation
  // — the SHARED board chrome the online view now mounts (parity with the local page). The help
  // opens OVER the online dialog so the room is preserved; a confirmed New match returns to the
  // lobby so the player can create/join again.
  const [help, setHelp] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  function persistCredentials(next: StoredOnlineCredentials): void {
    setCredentials(next);
    try {
      writeOnlineCredentials(next);
    } catch (cause) {
      setError(cause instanceof Error
        ? `Room is active, but the reconnect credential could not be saved: ${cause.message}`
        : "Room is active, but the reconnect credential could not be saved.");
    }
  }

  function clearSavedCredentials(): void {
    try {
      clearOnlineCredentials();
      setCredentials(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not clear saved room credentials");
    }
  }

  useEffect(() => {
    let active = true;
    async function restore(): Promise<void> {
      try {
        const saved = readOnlineCredentials();
        if (!active) return;
        if (saved === null) return;
        // Do not contact an abandoned/corrupt room until the player opts in.
        setRejoinChoice(saved);

      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "could not restore the saved room");
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [displayName, transport]);

  async function chooseRejoin(): Promise<void> {
    const saved = rejoinChoice;
    if (saved === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      const name = displayName?.trim() || saved.displayName || "";
      if (saved.requestId !== undefined) {
        setCredentials(saved);
        setPendingRoom({ code: saved.code, token: saved.token, hostToken: saved.hostToken,
          requestId: saved.requestId, requestKind: saved.requestKind ?? "join",
          displayName: name, status: "pending" });
      } else {
        const request = await transport.requestRejoin(saved.code, saved.token, name);
        const next: StoredOnlineCredentials = { ...saved, requestId: request.requestId,
          requestKind: "rejoin", displayName: name };
        persistCredentials(next);
        setPendingRoom({ code: saved.code, token: saved.token, hostToken: saved.hostToken,
          requestId: request.requestId, requestKind: "rejoin", displayName: name, status: "pending" });
      }
      setRejoinChoice(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not rejoin the saved room");
      // Keep the choice visible so the player can discard broken credentials.
    } finally {
      setBusy(false);
    }
  }
  function discardSavedGame(): void {
    // This is a LOCAL discard, not a destructive server-side close.
    setRejoinChoice(null);
    setPendingRoom(null);
    setRoom(null);
    setProjection(null);
    setHostView(null);
    setError(null);
    clearSavedCredentials();
  }

  useEffect(() => {
    if (room !== null || pendingRoom !== null || rejoinChoice !== null || transport.listRooms === undefined) return undefined;
    let active = true;
    const refresh = async (): Promise<void> => {
      try {
        const rooms = await transport.listRooms!();
        if (active) setPublicRooms(rooms);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "could not load public rooms");
      }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pendingRoom, rejoinChoice, room, transport]);

  useEffect(() => {
    if (pendingRoom === null || pendingRoom.status !== "pending" || transport.getJoinRequest === undefined) {
      return undefined;
    }
    let active = true;
    const check = async (): Promise<void> => {
      try {
        const result = await transport.getJoinRequest!(
          pendingRoom.code,
          pendingRoom.requestId,
          pendingRoom.token,
        );
        if (!active) return;
        if (result.status === "dismissed") {
          setPendingRoom((current) => current === null ? null : { ...current, status: "dismissed" });
          return;
        }
        if (result.status !== "approved" || result.seat === undefined || result.seatId === undefined) return;
        const nextCredentials: StoredOnlineCredentials = {
          code: pendingRoom.code,
          token: pendingRoom.token,
          ...(pendingRoom.hostToken === undefined ? {} : { hostToken: pendingRoom.hostToken }),
          seatId: result.seatId,
          displayName: pendingRoom.displayName,
        };
        persistCredentials(nextCredentials);
        setPendingRoom(null);
        setRoom({
          code: pendingRoom.code,
          token: pendingRoom.token,
          hostToken: pendingRoom.hostToken,
          seat: result.seat,
          seatId: result.seatId,
          playerCount: 0,
          bots: 0,
        });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "could not check the join request");
      }
    };
    void check();
    const timer = setInterval(() => void check(), 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pendingRoom, transport]);

  useEffect(() => {
    if (credentials?.hostToken === undefined || transport.getHostRoom === undefined) {
      setHostView(null);
      return undefined;
    }
    let active = true;
    const refresh = async (): Promise<void> => {
      try {
        const view = await transport.getHostRoom!(credentials.code, credentials.hostToken!);
        if (active) setHostView(view);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "could not load host controls");
      }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [credentials, transport]);

  // Subscribe to the server's stream once a room is held (REQ-016 AC2). A dropped stream is
  // re-opened by the transport (the browser retries the stream), so a reconnect resumes the
  // same match (REQ-016 AC3).
  useEffect(() => {
    if (room === null) return undefined;
    return transport.openEvents(room.code, room.token, {
      onState: (next) => {
        setProjection(next);
        setError(null);
      },
      onError: (message) => setError(message),
      onRevoked: (message) => setError(message),
    });
  }, [room, transport]);

  useEffect(() => {
    if (room === null) return undefined;
    const beat = (): void => {
      void transport.heartbeat?.(room.code, room.token).catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "the room heartbeat failed");
      });
    };
    beat();
    const timer = setInterval(beat, 15_000);
    return () => clearInterval(timer);
  }, [room, transport]);

  async function handleCreate(playerCount: number, bots: number, name: string): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const created = await transport.createRoom(playerCount, bots, name.trim());
      const nextRoom: RoomRef = {
        code: created.code,
        token: created.token,
        hostToken: created.hostToken,
        seat: created.seat,
        seatId: created.seatId,
        playerCount: created.playerCount,
        bots,
      };
      persistCredentials({
        code: created.code,
        token: created.token,
        hostToken: created.hostToken,
        seatId: created.seatId,
        displayName: name.trim(),
      });
      setRoom(nextRoom);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not create a room");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(code: string, name: string): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const joined = await transport.joinRoom(code, name.trim());
      const normalizedCode = code.toUpperCase();
      persistCredentials({
        code: normalizedCode,
        token: joined.token,
        requestId: joined.requestId,
        requestKind: "join",
        displayName: name.trim(),
      });
      setPendingRoom({
        code: normalizedCode,
        token: joined.token,
        requestId: joined.requestId,
        requestKind: "join",
        displayName: name.trim(),
        status: "pending",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not join the room");
    } finally {
      setBusy(false);
    }
  }

  async function handlePlay(card: Parameters<OnlineClient["play"]>[2]): Promise<void> {
    if (room === null) return;
    try {
      await transport.play(room.code, room.token, card);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "that move was not allowed");
    }
  }

  async function handleBid(amount: number): Promise<void> {
    if (room === null) return;
    try {
      await transport.bid(room.code, room.token, amount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "that bid was not allowed");
    }
  }

  // RVW-1007 (REQ-008 AC6): a confirmed "New match" abandons this room and returns to the lobby
  // so the player can create or join a fresh one — never silently.
  function handleConfirmedNewMatch(): void {
    setConfirmNew(false);
    setProjection(null);
    setRoom(null);
    setHostView(null);
    clearSavedCredentials();
  }

  async function hostAction(action: (code: string, token: string) => Promise<void>): Promise<void> {
    if (credentials?.hostToken === undefined) return;
    setBusy(true);
    setError(null);
    try {
      await action(credentials.code, credentials.hostToken);
      if (transport.getHostRoom !== undefined) {
        setHostView(await transport.getHostRoom(credentials.code, credentials.hostToken));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "the host action failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleDismissedPending(): Promise<void> {
    if (pendingRoom === null) return;
    if (pendingRoom.requestKind === "rejoin" && transport.requestRejoin !== undefined) {
      setBusy(true);
      try {
        const request = await transport.requestRejoin(
          pendingRoom.code,
          pendingRoom.token,
          displayName?.trim() || pendingRoom.displayName,
        );
        const retry: PendingRoom = { ...pendingRoom, requestId: request.requestId, status: "pending" };
        persistCredentials({
          code: retry.code,
          token: retry.token,
          ...(retry.hostToken === undefined ? {} : { hostToken: retry.hostToken }),
          requestId: retry.requestId,
          requestKind: "rejoin",
          displayName: retry.displayName,
        });
        setPendingRoom(retry);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "could not request to rejoin");
      } finally {
        setBusy(false);
      }
      return;
    }
    clearSavedCredentials();
    setPendingRoom(null);
  }

  return (
    <div className="overlay-scrim" style={scrimStyle()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Play online"
        className="overlay-panel"
        style={dialogPanelStyle()}
      >
        <h2 style={{ marginTop: 0, color: colors.text }}>Play online</h2>
        {rejoinChoice !== null ? (
          <section aria-label="Saved online game" style={{ display: "grid", gap: "0.75rem" }}>
            <h3 style={{ margin: 0, color: colors.text }}>Saved game found</h3>
            <p style={{ margin: 0, color: colors.text }}>
              Room <strong>{rejoinChoice.code}</strong> was saved on this device.
              You can request to rejoin, or discard this saved game and start fresh.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button type="button" disabled={busy} onClick={() => void chooseRejoin()}>Rejoin game</button>
              <button type="button" disabled={busy} onClick={discardSavedGame}>Discard saved game</button>
            </div>
            {error && <p role="alert" style={{ color: colors.text }}>{error}</p>}
          </section>
        ) : room === null && pendingRoom !== null ? (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            <p role="status" style={{ color: colors.text }}>
              {pendingRoom.status === "pending"
                ? `Your ${pendingRoom.requestKind} request for ${pendingRoom.code} is waiting for host approval.`
                : "The host dismissed this request."}
            </p>
            {pendingRoom.status === "dismissed" && (
              <button type="button" disabled={busy} onClick={() => void handleDismissedPending()} style={{ padding: "0.5rem" }}>
                {pendingRoom.requestKind === "rejoin" ? "Request rejoin again" : "Back to public lobby"}
              </button>
            )}
            {hostView !== null && (
              <OnlineRoomPanel
                hostView={hostView}
                busy={busy}
                onApprove={(requestId) => void hostAction((code, token) => transport.approveRequest!(code, token, requestId))}
                onDismissRequest={(requestId) => void hostAction((code, token) => transport.dismissRequest!(code, token, requestId))}
                onDismissSeat={(seatId) => void hostAction((code, token) => transport.dismissSeat!(code, token, seatId))}
                onSetOrder={(seatIds) => void hostAction((code, token) => transport.setSeatOrder!(code, token, seatIds))}
                onStart={() => void hostAction((code, token) => transport.startRoom!(code, token))}
                onClose={() => void hostAction(async (code, token) => {
                  await transport.closeRoom!(code, token);
                  clearSavedCredentials();
                  setPendingRoom(null);
                  setHostView(null);
                })}
              />
            )}
            {error !== null && <p role="alert" style={{ color: colors.text }}>{error}</p>}
          </div>
        ) : room === null ? (
          <OnlineLobby
            onCreate={handleCreate}
            onJoin={handleJoin}
            initialName={displayName}
            rooms={publicRooms}
            onRefreshRooms={() => void transport.listRooms?.().then(setPublicRooms).catch((cause: unknown) =>
              setError(cause instanceof Error ? cause.message : "could not load public rooms"))}
            onBack={onBack}
            error={error}
            busy={busy}
          />
        ) : projection === null ? (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {hostView !== null ? (
              <OnlineRoomPanel
                hostView={hostView}
                busy={busy}
                onApprove={(requestId) => void hostAction((code, token) => transport.approveRequest!(code, token, requestId))}
                onDismissRequest={(requestId) => void hostAction((code, token) => transport.dismissRequest!(code, token, requestId))}
                onDismissSeat={(seatId) => void hostAction((code, token) => transport.dismissSeat!(code, token, seatId))}
                onSetOrder={(seatIds) => void hostAction((code, token) => transport.setSeatOrder!(code, token, seatIds))}
                onStart={() => void hostAction((code, token) => transport.startRoom!(code, token))}
                onClose={() => void hostAction(async (code, token) => {
                  await transport.closeRoom!(code, token);
                  clearSavedCredentials();
                  setRoom(null);
                  setHostView(null);
                })}
              />
            ) : (
              <p role="status" style={{ color: colors.text }}>
                Reconnecting to room <strong style={{ letterSpacing: "0.15em" }}>{room.code}</strong>…
              </p>
            )}
            {error !== null && (
              <p role="alert" style={{ color: colors.text }}>
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
            {projection.session === null ? (
              <OnlineRoomPanel
                projection={projection}
                hostView={hostView}
                busy={busy}
                onApprove={(requestId) => void hostAction((code, token) => transport.approveRequest!(code, token, requestId))}
                onDismissRequest={(requestId) => void hostAction((code, token) => transport.dismissRequest!(code, token, requestId))}
                onDismissSeat={(seatId) => void hostAction((code, token) => transport.dismissSeat!(code, token, seatId))}
                onSetOrder={(seatIds) => void hostAction((code, token) => transport.setSeatOrder!(code, token, seatIds))}
                onStart={() => void hostAction((code, token) => transport.startRoom!(code, token))}
                onClose={() => void hostAction(async (code, token) => {
                  await transport.closeRoom!(code, token);
                  clearSavedCredentials();
                  setRoom(null);
                  setHostView(null);
                })}
              />
            ) : (
              <>
                {hostView !== null && (
                  <OnlineRoomPanel
                    projection={projection}
                    hostView={hostView}
                    busy={busy}
                    onApprove={(requestId) => void hostAction((code, token) => transport.approveRequest!(code, token, requestId))}
                    onDismissRequest={(requestId) => void hostAction((code, token) => transport.dismissRequest!(code, token, requestId))}
                    onDismissSeat={(seatId) => void hostAction((code, token) => transport.dismissSeat!(code, token, seatId))}
                    onClose={() => void hostAction(async (code, token) => {
                      await transport.closeRoom!(code, token);
                      clearSavedCredentials();
                      setRoom(null);
                      setHostView(null);
                    })}
                  />
                )}
            <OnlineMatch
              projection={projection}
              onPlay={handlePlay}
              onBid={handleBid}
              onBack={onBack}
              onHelp={() => setHelp(true)}
              onNewMatch={() => setConfirmNew(true)}
              error={error}
            />
            {/* RVW-1007 (REQ-008 AC6): the New match asks first — the live room is never discarded
                silently (mirrors the local page's confirmation). */}
            {confirmNew && (
              <div
                role="alertdialog"
                aria-label="Confirm new match"
                style={{
                  margin: "1rem 0",
                  padding: "1rem",
                  border: `1px solid ${colors.dialogBorder}`,
                  borderRadius: 12,
                  background: colors.dialogSurface,
                }}
              >
                <p style={{ marginTop: 0, color: colors.text }}>
                  Start a new match? This room will be left.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={handleConfirmedNewMatch}
                    style={{ padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" }}
                  >
                    Start new match
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmNew(false)}
                    style={{ padding: "0.4rem 0.8rem", minHeight: 44, cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
              </>
            )}
          </>
        )}
      </div>
      {/* RVW-1007: the in-match help opens OVER the online dialog (the shared `HelpScreen`), so the
          room and its stream are preserved (REQ-008 AC8 / REQ-009). */}
      {help && <HelpScreen onBack={() => setHelp(false)} />}
    </div>
  );
}
