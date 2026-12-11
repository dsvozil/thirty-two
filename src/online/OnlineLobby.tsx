// The online lobby (TASK-038 / REQ-017): create a room and share its code, or join one. It
// is a thin view — the create/join calls go to the injected `OnlineClient` (the only network
// module, `client.ts`). No rule lives here.
import { useState } from "react";
import { colors } from "../theme";
import { overlayButtonStyle } from "../play/overlay";

export interface OnlineLobbyProps {
  readonly onCreate: () => void;
  readonly onJoin: (code: string) => void;
  readonly onBack?: () => void;
  readonly error?: string | null;
  readonly busy?: boolean;
}

export function OnlineLobby({ onCreate, onJoin, onBack, error, busy = false }: OnlineLobbyProps) {
  const [code, setCode] = useState("");

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <p style={{ margin: 0, color: colors.text }}>
        Play a live match against another player. Create a room and share its code — or enter a
        code to join.
      </p>
      <button type="button" onClick={onCreate} disabled={busy} style={overlayButtonStyle()}>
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
