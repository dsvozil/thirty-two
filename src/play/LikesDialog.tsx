// The "Leave a like" overlay (TASK-065 / REQ-021 / DES-035/036).
//
// A modal dialog opened from the ENTRY menu only (REQ-008 AC1): a required Name field, an
// explicit 1/2/3 hearts rating, a Send control with a busy state, a `role="status"` confirmation
// and a per-field `role="alert"` error, plus the last 10 likes as a real `<ul>/<li>` inside a
// labelled scroll region (REQ-021 AC1..AC5).
//
// It is view-only chrome: the network lives in `src/likes/client.ts` and is INJECTED (as the
// online mode does). `src/play/` therefore makes no network call (the play-page policy scan
// TST-045 forbids a network primitive here), and every stored string renders as a React TEXT
// NODE — never HTML (REQ-108 / RVW-971).
import { useEffect, useState, type CSSProperties } from "react";
import { colors } from "../theme";
import ModalDialog from "./ModalDialog";
import { overlayButtonStyle } from "./overlay";

const HEADING_ID = "likes-dialog-title";
const NAME_ERROR = "Error: the name is required (1–40 characters).";
const MAX_NAME_LENGTH = 40;
/** The overlay shows at most the last this many (REQ-021 AC3) — the server also caps at 10. */
const RECENT_LIMIT = 10;

/** A heart rating: 1, 2 or 3 (REQ-021 AC1). */
export type Hearts = 1 | 2 | 3;

/**
 * One guestbook entry. Structurally the client's `Like`; declared locally so this view imports
 * no network module (the play-page import allowlist, TST-034).
 */
export interface LikeEntry {
  readonly name: string;
  readonly hearts: Hearts;
  readonly date: string;
}

/** The injected read/write transport (defaulted to the real HTTP client in `App`). */
export interface LikesView {
  list(): Promise<LikeEntry[]>;
  submit(name: string, hearts: Hearts): Promise<LikeEntry>;
}

export interface LikesDialogProps {
  /** The likes transport — injected in tests; the real client is supplied by `App`. */
  readonly client: LikesView;
  /** Close the overlay and return to the entry menu. */
  readonly onClose: () => void;
}

// RVW-101: an explicit rating control — every option is a labelled radio with clear direction,
// and its heart count is a text glyph (never colour alone — REQ-103).
const HEART_OPTIONS: readonly { readonly value: Hearts; readonly label: string }[] = [
  { value: 1, label: "1 heart — liked" },
  { value: 2, label: "2 hearts — really liked" },
  { value: 3, label: "3 hearts — loved" },
];

const leadStyle: CSSProperties = { margin: "0 0 1rem", color: colors.text };
const fieldStyle: CSSProperties = { margin: "0 0 1rem" };
const fieldsetStyle: CSSProperties = { border: "none", padding: 0, margin: "0 0 1rem" };
const legendStyle: CSSProperties = {
  display: "block",
  color: colors.text,
  padding: 0,
  fontWeight: 600,
  fontSize: "0.8rem",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  margin: "0 0 0.25rem",
  opacity: 0.85,
};
const inputStyle: CSSProperties = {
  minHeight: 44,
  width: "100%",
  padding: "0.5rem 0.75rem",
  font: "inherit",
  border: `1px solid ${colors.dialogBorder}`,
  borderRadius: 8,
  background: colors.dialogSurface,
  color: colors.text,
};
const radioRowStyle: CSSProperties = {
  display: "flex",
  gap: "0.5rem",
  alignItems: "center",
  minHeight: 44,
  cursor: "pointer",
  fontSize: "0.9rem",
};
const heartsGlyphStyle: CSSProperties = { color: colors.cardRed, letterSpacing: 1, whiteSpace: "nowrap" };
const errorStyle: CSSProperties = { color: colors.trickMiss, fontSize: "0.8rem", margin: "0.25rem 0 0" };
const statusStyle: CSSProperties = { color: colors.trickHit, fontSize: "0.85rem", margin: "0.6rem 0 0" };
const listHeadingStyle: CSSProperties = {
  margin: "1rem 0 0.5rem",
  fontSize: "0.8rem",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: colors.text,
  opacity: 0.75,
};
const scrollStyle: CSSProperties = { maxHeight: 210, overflowY: "auto" };
const listStyle: CSSProperties = { listStyle: "none", margin: 0, padding: 0 };
const itemStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "0.4rem 0.75rem",
  padding: "0.4rem 0",
  borderBottom: "1px solid #eee",
  fontSize: "0.9rem",
};
const itemNameStyle: CSSProperties = { fontWeight: 600, minWidth: 0, overflowWrap: "anywhere" };
const itemDateStyle: CSSProperties = { color: colors.text, fontSize: "0.75rem", whiteSpace: "nowrap", opacity: 0.8 };
const emptyStyle: CSSProperties = { color: colors.text, opacity: 0.8, fontStyle: "italic", padding: "0.4rem 0", margin: 0 };
// RVW-1014: the standard sr-only clip pattern (never `display:none`, which would drop the text
// from the accessibility tree). Used for the LIST ROW's textual rating, so the row's accessible
// name carries "2 hearts" rather than an `aria-hidden` glyph alone (REQ-021 AC3/AC5, REQ-103).
const srOnly: CSSProperties = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

/** The heart glyphs for a rating (the non-colour cue). */
function heartsGlyphs(hearts: Hearts): string {
  return "♥".repeat(hearts);
}

/** The textual rating for AT (RVW-1014) — the glyph is `aria-hidden`, so this carries it. */
function heartsLabel(hearts: Hearts): string {
  return `${hearts} ${hearts === 1 ? "heart" : "hearts"}`;
}

/** Format a server ISO date for display (`YYYY-MM-DD HH:MM`, UTC — the server's timezone). */
function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 16).replace("T", " ");
}

export default function LikesDialog({ client, onClose }: LikesDialogProps) {
  const [name, setName] = useState("");
  // RVW-101: 2 hearts is a visible, labelled default — not a hidden one.
  const [hearts, setHearts] = useState<Hearts>(2);
  const [likes, setLikes] = useState<readonly LikeEntry[]>([]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Load the last 10 once on open. A failed load degrades to the empty state with a message.
  useEffect(() => {
    let live = true;
    client.list().then(
      (entries) => {
        if (live) setLikes(entries);
      },
      () => {
        if (live) setError("could not load the likes — you can still leave one");
      },
    );
    return () => {
      live = false;
    };
  }, [client]);

  async function handleSend(): Promise<void> {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_NAME_LENGTH) {
      setNameError(NAME_ERROR);
      return;
    }
    setNameError(null);
    setError(null);
    setStatus(null);
    setSending(true);
    try {
      const saved = await client.submit(trimmed, hearts);
      setStatus(`Saved — thanks, ${saved.name}! ${heartsGlyphs(saved.hearts)}`);
      const entries = await client.list();
      setLikes(entries);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "could not save your like";
      if ((cause as { field?: unknown }).field === "name") setNameError(`Error: ${message}`);
      else setError(message);
    } finally {
      setSending(false);
    }
  }

  const nameErrorId = "like-name-error";

  return (
    <ModalDialog headingId={HEADING_ID} title="Leave a like" onEscape={onClose}>
      <p style={leadStyle}>
        Say who you are and how much you like the game. Nothing is saved until you press Send.
      </p>

      <div style={fieldStyle}>
        <label htmlFor="like-name" style={{ ...legendStyle, textTransform: "none", letterSpacing: 0 }}>
          Name
        </label>
        <input
          id="like-name"
          name="name"
          type="text"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          required
          aria-required="true"
          aria-invalid={nameError !== null}
          aria-describedby={nameError !== null ? nameErrorId : undefined}
          onChange={(event) => setName(event.target.value)}
          style={inputStyle}
        />
        {nameError !== null && (
          <p id={nameErrorId} role="alert" style={errorStyle}>
            {nameError}
          </p>
        )}
      </div>

      {/* RVW-101: an explicit rating fieldset — no silent, invisible default. */}
      <fieldset style={fieldsetStyle}>
        <legend style={legendStyle}>How much do you like the game?</legend>
        {HEART_OPTIONS.map((option) => (
          <label key={option.value} style={radioRowStyle}>
            <input
              type="radio"
              name="hearts"
              value={option.value}
              checked={hearts === option.value}
              onChange={() => setHearts(option.value)}
            />
            <span>{option.label}</span>
            <span aria-hidden="true" style={heartsGlyphStyle}>
              {heartsGlyphs(option.value)}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="overlay-actions">
        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={sending}
          aria-busy={sending}
          style={overlayButtonStyle()}
        >
          {sending ? "Sending…" : "Send"}
        </button>
        <button type="button" onClick={onClose} style={overlayButtonStyle()}>
          Close
        </button>
      </div>

      {/* RVW-102: the field error is role=alert; the save confirmation is role=status. */}
      {error !== null && (
        <p role="alert" style={errorStyle}>
          {error}
        </p>
      )}
      {status !== null && (
        <p role="status" style={statusStyle}>
          {status}
        </p>
      )}

      <h3 style={listHeadingStyle}>The last 10 likes</h3>
      {/* RVW-104: keep ul/li semantics; the scroll region is a labelled wrapper. Only the last
          10 are shown even if more arrive (REQ-021 AC3). */}
      <div role="region" aria-label="The last 10 likes, newest first" tabIndex={0} style={scrollStyle}>
        {likes.length === 0 ? (
          <p style={emptyStyle}>No likes yet — be the first to leave one.</p>
        ) : (
          <ul style={listStyle}>
            {likes.slice(0, RECENT_LIMIT).map((like, index) => (
              <li key={`${like.date}-${index}`} style={itemStyle}>
                <span style={itemNameStyle}>{like.name}</span>
                <span aria-hidden="true" style={heartsGlyphStyle}>
                  {heartsGlyphs(like.hearts)}
                </span>
                <span style={itemDateStyle}>{formatDate(like.date)}</span>
                {/* RVW-1014: the rating in TEXT (sr-only) — the glyph above is decorative, so
                    without this the row's accessible name would not convey "2 hearts" (REQ-103). */}
                <span style={srOnly}>{heartsLabel(like.hearts)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ModalDialog>
  );
}
