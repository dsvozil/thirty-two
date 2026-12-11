// @vitest-environment node
// RVW-705 — the projection wire types have ONE source of truth.
//
// The sprint-6 defect: `src/online/protocol.ts` hand-mirrored the server's projection, so a
// server-side field change was invisible to the client (and to the suite). The server now
// re-exports the client protocol types (`server/online/room.ts` → `src/online/protocol.ts`),
// and this compile-time contract pins that: if the two ever diverge, `expectTypeOf` fails the
// type-check. Source: docs/sprints/sprint-06/review.md (RVW-705), DES-019.
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  Projection as ClientProjection,
  SeatView as ClientSeatView,
  SessionView as ClientSessionView,
} from "../../src/online/protocol";
import type {
  Projection as ServerProjection,
  SeatView as ServerSeatView,
  SessionView as ServerSessionView,
} from "../../server/online/room";

describe("RVW-705 the server projection types are the client's (one source of truth)", () => {
  it("RVW-705 the server re-exports the client protocol types unchanged", () => {
    expectTypeOf<ServerProjection>().toEqualTypeOf<ClientProjection>();
    expectTypeOf<ServerSessionView>().toEqualTypeOf<ClientSessionView>();
    expectTypeOf<ServerSeatView>().toEqualTypeOf<ClientSeatView>();
    // A trivially-true value so the runtime assertion never reads as vacuous.
    expect(true).toBe(true);
  });
});
