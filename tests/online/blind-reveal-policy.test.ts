// @vitest-environment node
// TST-112 — the online blind reveal is a SCOPED server payload; no hand leaks outside the window
// (REQ-016 AC5 / REQ-020 AC1; enforces DES-030 / DEC-041).
//
// Written BEFORE the code (atdd, Step 3.1): the projection has no `blindReveal` field yet, so the
// blind-window assertions below fail. The test asserts the security invariant end-to-end at the
// server seam:
//   * DURING a blind round's bidding window (round 1 / the final deal): each client receives the
//     OTHER players' hands under a scoped `blindReveal` field — never its own duplicated there;
//   * OUTSIDE the window (once bidding ends): the field is dropped and NO other player's hand
//     appears anywhere in the projection;
//   * the scoped payload is NEVER persisted (the stored room row has no `blindReveal`).
import { describe, expect, it } from "vitest";
import type { Card } from "../../src/game/index.js";
import { openStore } from "../../server/online/db";
import { createRoomService, type JoinedRoom } from "../../server/online/room";

/** Every `{ suit, rank }` card object anywhere in a JSON value (to prove no leak). */
function collectCards(value: unknown): Card[] {
  const found: Card[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else if (node !== null && typeof node === "object") {
      const record = node as Record<string, unknown>;
      if (typeof record.suit === "string" && typeof record.rank === "number") {
        found.push({ suit: record.suit as Card["suit"], rank: record.rank as Card["rank"] });
      } else {
        for (const item of Object.values(record)) walk(item);
      }
    }
  };
  walk(value);
  return found;
}

const cardKey = (card: Card): string => `${card.rank}${card.suit}`;

/** A fresh active 2-human room (round 1 opens in a blind bidding window). */
function activeRoom(): { code: string; tokens: Record<string, string>; service: ReturnType<typeof createRoomService> } {
  const store = openStore(":memory:");
  const service = createRoomService({ store });
  const created = service.createRoom({ playerCount: 2, bots: 0 });
  const joined = service.joinRoom(created.code) as JoinedRoom;
  expect(typeof joined).toBe("object");
  expect(service.approveRequest(created.code, created.hostToken, joined.requestId)).toBe("ok");
  const room = service.getRoom(created.code)!;
  expect(service.setSeatOrder(created.code, created.hostToken, room.seats.map((seat) => seat.seatId))).toBe("ok");
  expect(service.startRoom(created.code, created.hostToken)).toBe("ok");
  return {
    code: created.code,
    tokens: { Player1: created.token, Player2: joined.token },
    service,
  };
}

describe("TST-112 the online blind reveal is a scoped server payload (DES-030 / DEC-041)", () => {
  it("TST-112 during the blind bidding window each client gets ONLY the others' hands (scoped, not persisted)", () => {
    const { code, service } = activeRoom();
    const room = service.getRoom(code)!;
    // round 1 is the blind round; the room opens in its bidding window
    expect(room.session!.round).toBe(1);
    expect(room.session!.phase).toBe("bidding");
    const hands = room.session!.hands;

    const p1 = service.project(code, "Player1")!;
    const p2 = service.project(code, "Player2")!;

    // the reveal is SCOPED: your own hand stays under `hand`; the opponents' hands under `blindReveal`
    expect(p1.session!.hand.map(cardKey).sort()).toEqual(hands.Player1!.map(cardKey).sort());
    expect(p1.session!.blindReveal).toBeDefined();
    expect(Object.keys(p1.session!.blindReveal!)).toEqual(["Player2"]);
    expect(p1.session!.blindReveal!.Player2!.map(cardKey).sort()).toEqual(
      hands.Player2!.map(cardKey).sort(),
    );
    // the viewer's OWN hand is never duplicated into the reveal (no projection collapse)
    expect(p1.session!.blindReveal!.Player1).toBeUndefined();

    // symmetric for the other seat
    expect(p2.session!.blindReveal).toBeDefined();
    expect(Object.keys(p2.session!.blindReveal!)).toEqual(["Player1"]);
    expect(p2.session!.blindReveal!.Player1!.map(cardKey).sort()).toEqual(
      hands.Player1!.map(cardKey).sort(),
    );

    // the reveal is NEVER persisted: the authoritative room state (the exact JSON the store
    // writes) carries no blindReveal — it exists only on a freshly computed projection.
    expect(JSON.stringify(room)).not.toContain("blindReveal");
  });

  it("TST-112 outside the window the reveal is dropped and no other hand crosses the wire", () => {
    const { code, tokens, service } = activeRoom();
    // finish round-1 bidding (blind) so play begins
    let guard = 0;
    while (
      (service.getRoom(code)!.session!.phase === "bidding" ||
        service.getRoom(code)!.session!.phase === "roundOver") &&
      guard++ < 10
    ) {
      const actor = service.getRoom(code)!.session!.actor!;
      const legal = service.project(code, actor)!.session!.legalBids;
      const outcome = service.bid(code, tokens[actor]!, legal[0]!);
      expect(outcome.ok, JSON.stringify(outcome)).toBe(true);
    }
    const after = service.getRoom(code)!;
    expect(after.session!.phase).not.toBe("bidding");

    for (const seat of ["Player1", "Player2"] as const) {
      const other = seat === "Player1" ? "Player2" : "Player1";
      const view = service.project(code, seat)!;
      expect(view.session!.blindReveal, `${seat} must not carry a reveal outside the window`).toBeUndefined();
      const cardsInPayload = collectCards(view).map(cardKey);
      for (const card of after.session!.hands[other]!) {
        expect(cardsInPayload, `opponent card ${cardKey(card)} leaked to ${seat}`).not.toContain(
          cardKey(card),
        );
      }
    }
  });
});
