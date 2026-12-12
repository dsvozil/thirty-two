// @vitest-environment node
// TST-116 (client) — the likes HTTP client (REQ-021 AC2, REQ-108, DES-036 / RVW-971).
// Source: docs/sprints/sprint-09/test-strategy.md (TST-116), REQ-021.
//
// The client posts via `fetch` to the same-origin `/api/likes` (never a navigating form, so the
// CSP needs no change) and surfaces the server's authoritative rejection as a typed error. The
// global `fetch` is stubbed (no real network).
import { afterEach, describe, expect, it, vi } from "vitest";
import { LikesRequestError, createLikesClient } from "../../src/likes/client";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TST-116 the likes client talks to the same-origin endpoint via fetch", () => {
  it("list() GETs /api/likes and returns the array", async () => {
    const like = { name: "A", hearts: 2, date: "2026-12-11T00:00:00.000Z" };
    const fetchMock = vi.fn(async () => jsonResponse(200, { likes: [like] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createLikesClient().list()).resolves.toEqual([like]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/likes",
      expect.objectContaining({ headers: { Accept: "application/json" } }),
    );
  });

  it("submit() POSTs {name, hearts} and returns the created like (201)", async () => {
    const like = { name: "A", hearts: 3, date: "2026-12-11T00:00:00.000Z" };
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => jsonResponse(201, { like }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createLikesClient().submit("A", 3)).resolves.toEqual(like);
    const init = fetchMock.mock.calls[0]![1];
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ name: "A", hearts: 3 });
  });

  it("submit() maps a 400 to a typed error carrying the server's reason and field", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(400, { error: "invalid name (1-40 chars)" })));
    const error = await createLikesClient()
      .submit("", 2)
      .catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(LikesRequestError);
    expect((error as LikesRequestError).status).toBe(400);
    expect((error as LikesRequestError).field).toBe("name");
  });

  it("submit() maps 429 (rate limit) and 413 (oversize) to readable typed errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(429, { error: "too many likes" })));
    const limited = await createLikesClient().submit("A", 2).catch((cause: unknown) => cause);
    expect(limited).toBeInstanceOf(LikesRequestError);
    expect((limited as LikesRequestError).status).toBe(429);

    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(413, {})));
    const oversized = await createLikesClient().submit("A", 2).catch((cause: unknown) => cause);
    expect(oversized).toBeInstanceOf(LikesRequestError);
    expect((oversized as LikesRequestError).status).toBe(413);
  });

  it("list() throws a typed error on a non-2xx response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(500, {})));
    const error = await createLikesClient().list().catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(LikesRequestError);
    expect((error as LikesRequestError).status).toBe(500);
  });
});
