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
import type { Projection } from "./protocol";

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
  readonly seat: string;
  /** The table size the creator chose (0 for a joiner — unknown). TASK-046. */
  readonly playerCount: number;
  /** How many seats are server-run bots (0 for a joiner). TASK-046. */
  readonly bots: number;
}

export default function OnlinePage({ client, onBack, displayName }: OnlinePageProps) {
  // A STABLE transport: created once, so the SSE effect does not re-subscribe on every
  // state push (a fresh object each render would churn the stream).
  const [transport] = useState<OnlineClient>(() => client ?? createHttpClient());
  const [room, setRoom] = useState<RoomRef | null>(null);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // RVW-1007 (REQ-008 AC8): the in-match "How to play" overlay and the "New match" confirmation
  // — the SHARED board chrome the online view now mounts (parity with the local page). The help
  // opens OVER the online dialog so the room is preserved; a confirmed New match returns to the
  // lobby so the player can create/join again.
  const [help, setHelp] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  // TASK-046: how many humans can still join the created room (seats − bots − the creator).
  const openHumanSeats = room === null ? 0 : Math.max(0, room.playerCount - room.bots - 1);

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
    });
  }, [room, transport]);

  async function handleCreate(playerCount: number, bots: number): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      // TASK-046: forward the lobby's table size + bot count to the server.
      const created = await transport.createRoom(playerCount, bots, displayName?.trim());
      setRoom({
        code: created.code,
        token: created.token,
        seat: created.seat,
        playerCount: created.playerCount,
        bots,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not create a room");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(code: string): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const joined = await transport.joinRoom(code, displayName?.trim());
      // A joiner does not know the room's table/bot split; the waiting banner handles it.
      setRoom({ code: code.toUpperCase(), token: joined.token, seat: joined.seat, playerCount: 0, bots: 0 });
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
        {room === null ? (
          <OnlineLobby onCreate={handleCreate} onJoin={handleJoin} onBack={onBack} error={error} busy={busy} />
        ) : projection === null ? (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            <p role="status" style={{ color: colors.text }}>
              Room <strong style={{ letterSpacing: "0.15em" }}>{room.code}</strong> — share this code.{" "}
              {room.playerCount > 0
                ? `${openHumanSeats} ${openHumanSeats === 1 ? "player" : "players"} can still join.`
                : "Waiting for the other players…"}
            </p>
            {error !== null && (
              <p role="alert" style={{ color: colors.text }}>
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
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
      </div>
      {/* RVW-1007: the in-match help opens OVER the online dialog (the shared `HelpScreen`), so the
          room and its stream are preserved (REQ-008 AC8 / REQ-009). */}
      {help && <HelpScreen onBack={() => setHelp(false)} />}
    </div>
  );
}
