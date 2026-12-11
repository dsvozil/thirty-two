// The online lobby (TASK-038 / REQ-017; TASK-046 seats + bots): create a room and share its
// code, or join one. The creator picks the table size (2–5) and how many of its seats the
// server fills with bots; the remaining seats are FREE human seats others can join. It is a
// thin view — the create/join calls go to the injected `OnlineClient` (the only network module,
// `client.ts`), and it derives no rule (it only shows the chosen numbers, REQ-007 AC6).
import { useState, type CSSProperties } from "react";
import { MAX_PLAYERS, MIN_PLAYERS } from "../game";
import { colors } from "../theme";
import { overlayButtonStyle } from "../play/overlay";

export interface OnlineLobbyProps {
  /** Create a room of `playerCount` seats, `bots` of them server-run (TASK-046). */
  readonly onCreate: (playerCount: number, bots: number) => void;
  readonly onJoin: (code: string) => void;
  readonly onBack?: () => void;
  readonly error?: string | null;
  readonly busy?: boolean;
}

/** The table sizes (2–5), derived from the engine's bounds (REQ-012). */
const SEAT_COUNTS: readonly number[] = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, index) => MIN_PLAYERS + index,
);

const labelStyle: CSSProperties = { color: colors.text, fontWeight: 600, fontSize: "0.8rem" };
const selectStyle: CSSProperties = {
  minHeight: 44,
  padding: "0.5rem 0.75rem",
  font: "inherit",
  border: `1px solid ${colors.dialogBorder}`,
  borderRadius: 8,
  background: colors.dialogSurface,
  color: colors.text,
};
const hintStyle: CSSProperties = { margin: 0, color: colors.text, fontSize: "0.85rem" };

export function OnlineLobby({ onCreate, onJoin, onBack, error, busy = false }: OnlineLobbyProps) {
  const [code, setCode] = useState("");
  // TASK-046: the table size and how many of its seats the server runs as bots. At least one
  // seat stays human (the creator's), so `bots` is bounded to 0..playerCount − 1.
  const [playerCount, setPlayerCount] = useState(MIN_PLAYERS);
  const [bots, setBots] = useState(0);
  const botOptions: readonly number[] = Array.from({ length: playerCount }, (_, index) => index);
  // The seats the creator can leave open for other humans: seats − bots (the creator takes one).
  const humanSeats = playerCount - bots;

  function choosePlayerCount(next: number): void {
    setPlayerCount(next);
    // keep the bot count legal (≤ next − 1) as the table shrinks
    setBots((current) => Math.min(current, next - 1));
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <p style={{ margin: 0, color: colors.text }}>
        Play a live match. Create a room — choose the table size and how many seats the computer
        plays — then share the code; or enter a code to join.
      </p>

      <fieldset style={{ border: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem" }}>
        <legend style={{ ...labelStyle, padding: 0 }}>Table</legend>

        <label htmlFor="online-seats" style={labelStyle}>
          Players at the table
        </label>
        <select
          id="online-seats"
          name="seats"
          value={playerCount}
          onChange={(event) => choosePlayerCount(Number(event.target.value))}
          style={selectStyle}
        >
          {SEAT_COUNTS.map((count) => (
            <option key={count} value={count}>
              {count} players
            </option>
          ))}
        </select>

        <label htmlFor="online-bots" style={labelStyle}>
          Bots (run by the server)
        </label>
        <select
          id="online-bots"
          name="bots"
          value={bots}
          onChange={(event) => setBots(Number(event.target.value))}
          style={selectStyle}
        >
          {botOptions.map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? "bot" : "bots"}
            </option>
          ))}
        </select>

        {/* TASK-046: the free human seats = seats − bots (you, plus the rest who can join). */}
        <p style={hintStyle}>
          Free human seats: {humanSeats} — you plus {humanSeats - 1} to join.
        </p>
      </fieldset>

      <button
        type="button"
        onClick={() => onCreate(playerCount, bots)}
        disabled={busy}
        style={overlayButtonStyle()}
      >
        Create room
      </button>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (code.trim().length > 0) onJoin(code.trim().toUpperCase());
        }}
        style={{ display: "grid", gap: "0.5rem" }}
      >
        <label htmlFor="online-room-code" style={{ color: colors.text }}>
          Room code
        </label>
        <input
          id="online-room-code"
          name="code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          autoComplete="off"
          spellCheck={false}
          style={{
            minHeight: 44,
            padding: "0.5rem 0.75rem",
            font: "inherit",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            border: `1px solid ${colors.dialogBorder}`,
            borderRadius: 8,
            background: colors.dialogSurface,
            color: colors.text,
          }}
        />
        <button type="submit" disabled={busy || code.trim().length === 0} style={overlayButtonStyle()}>
          Join room
        </button>
      </form>

      {error !== null && error !== undefined && (
        <p role="alert" style={{ margin: 0, color: colors.text }}>
          {error}
        </p>
      )}
      <button type="button" onClick={onBack} style={overlayButtonStyle()}>
        Back to menu
      </button>
    </div>
  );
}
