// The "Leave a like" HTTP client (TASK-065 / REQ-021 / REQ-108 / DEC-045).
//
// The THIRD listed network module in `src/` — see the policy scan (TST-057/TST-125): the online
// client (DEC-032), the client-side LLM adapter (REQ-019/DEC-042) and this one. It is a thin
// transport over the same-origin `/api/likes` endpoint: it POSTs an intent and reads the list,
// and it derives NO rule. It uses `fetch` (never a navigating form), so the served CSP needs no
// change — `connect-src 'self'` already covers the same-origin call (DES-036 / RVW-971).
export type Hearts = 1 | 2 | 3;

/** One guestbook entry as the server returns it. `date` is server-set (ISO-8601 UTC). */
export interface Like {
  readonly name: string;
  readonly hearts: Hearts;
  readonly date: string;
}

/** The transport the likes overlay uses (injectable, so a test renders without a network). */
export interface LikesClient {
  /** The last 10 likes, newest first (REQ-021 AC3). */
  list(): Promise<Like[]>;
  /** Submit one like; the server is authoritative and may reject it (REQ-021 AC2/AC4). */
  submit(name: string, hearts: Hearts): Promise<Like>;
}

/** A rejected request, carrying the server's machine-readable reason (400/403/413/429). */
export class LikesRequestError extends Error {
  readonly status: number;
  /** Which field to flag, when the server's reason names one (e.g. the name). */
  readonly field?: "name" | "hearts";

  constructor(message: string, status: number, field?: "name" | "hearts") {
    super(message);
    this.name = "LikesRequestError";
    this.status = status;
    this.field = field;
  }
}

/** The endpoint path — relative to the page origin (served by the same express host). */
const API_BASE = "/api/likes";

/** Read a machine-readable reason + the offending field from a non-2xx body. */
async function readError(res: Response): Promise<LikesRequestError> {
  let message = "could not save your like";
  let field: "name" | "hearts" | undefined;
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === "string") {
      message = body.error;
      if (body.error.includes("hearts")) field = "hearts";
      else if (body.error.includes("name")) field = "name";
    }
  } catch {
    // a non-JSON error body keeps the default message
  }
  if (res.status === 413) message = "that like was too large to send";
  if (res.status === 429) message = "too many likes — please try again in a minute";
  if (res.status === 403) message = "the request was refused";
  return new LikesRequestError(message, res.status, field);
}

/** An HTTP client for the likes endpoint. `base` is prepended (default: same origin). */
export function createLikesClient(base = ""): LikesClient {
  const api = `${base}${API_BASE}`;

  return {
    async list() {
      const res = await fetch(api, { headers: { Accept: "application/json" } });
      if (!res.ok) throw await readError(res);
      const body = (await res.json()) as { likes?: Like[] };
      return Array.isArray(body.likes) ? body.likes : [];
    },

    async submit(name, hearts) {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, hearts }),
      });
      if (res.status === 201) {
        return ((await res.json()) as { like: Like }).like;
      }
      throw await readError(res);
    },
  };
}
