const STORAGE_KEY = "thirty-two.online.credentials.v1";

export interface StoredOnlineCredentials {
  readonly code: string;
  readonly token: string;
  readonly hostToken?: string;
  readonly seatId?: string;
  readonly requestId?: string;
  readonly requestKind?: "join" | "rejoin";
  readonly displayName?: string;
}

function isStoredCredentials(value: unknown): value is StoredOnlineCredentials {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" &&
    typeof record.token === "string" &&
    (record.hostToken === undefined || typeof record.hostToken === "string") &&
    (record.seatId === undefined || typeof record.seatId === "string") &&
    (record.requestId === undefined || typeof record.requestId === "string") &&
    (record.requestKind === undefined || record.requestKind === "join" || record.requestKind === "rejoin") &&
    (record.displayName === undefined || typeof record.displayName === "string");
}

export function readOnlineCredentials(): StoredOnlineCredentials | null {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  const parsed: unknown = JSON.parse(raw);
  if (!isStoredCredentials(parsed)) {
    throw new Error("saved online room credentials are invalid");
  }
  return parsed;
}

export function writeOnlineCredentials(credentials: StoredOnlineCredentials): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
}

export function clearOnlineCredentials(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
