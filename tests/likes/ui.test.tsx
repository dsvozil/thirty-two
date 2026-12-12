// @vitest-environment jsdom
// TST-115/116/117/119/122 — the "Leave a like" overlay (REQ-021, REQ-103, REQ-108).
// Source: docs/sprints/sprint-09/test-strategy.md (TST-115..122), REQ-021 AC1..AC5, REQ-108.
//
// The overlay is a Testing Library (jsdom) integration test over <App/>. The network client is
// INJECTED (as the online mode does), so the UI is exercised without a real request: the fake
// records whether a submit happened, and returns a controlled list of the last 10.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import {
  Player1,
  Player2,
  cardId,
  createDeck,
  type Card,
  type MatchSession,
  type Rank,
  type Suit,
} from "../../src/game";
import type { Hearts, Like, LikesClient } from "../../src/likes/client";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

function deckWithout(cards: readonly Card[]): Card[] {
  const used = new Set(cards.map(cardId));
  return createDeck().filter((c) => !used.has(cardId(c)));
}

/** A deterministic round-1 session, used only to reach the in-match pause overlay. */
const SESSION: MatchSession = {
  players: [Player1, Player2],
  human: Player1,
  round: 1,
  roundFirstLeader: Player1,
  hands: { [Player1]: [card(13, "H")], [Player2]: [card(9, "H")] },
  trick: null,
  actor: Player1,
  phase: "playerTurn",
  history: [],
  result: null,
  deck: deckWithout([card(13, "H"), card(9, "H")]),
  roundTricks: [],
  bids: [],
  roundScores: {},
  difficulty: "expected",
};

/** A fake likes transport: records submits and returns a controlled, newest-first list. */
interface FakeClient extends LikesClient {
  readonly submits: { name: string; hearts: Hearts }[];
}

function fakeClient(initial: readonly Like[] = []): FakeClient {
  const state: Like[] = [...initial]; // newest first
  const submits: { name: string; hearts: Hearts }[] = [];
  return {
    submits,
    async list() {
      return [...state];
    },
    async submit(name, hearts) {
      submits.push({ name, hearts });
      const like: Like = { name, hearts, date: new Date().toISOString() };
      state.unshift(like);
      return like;
    },
  };
}

/** Render <App/> on the entry menu with a fake client and open the likes overlay. */
function openLikes(client: LikesClient) {
  const view = render(<App createSession={() => SESSION} likesClient={client} botMoveDelayMs={100000} />);
  fireEvent.click(screen.getByRole("button", { name: "Leave a like" }));
  return view;
}

afterEach(cleanup);

describe("TST-115 the entry menu offers Leave a like; it opens the overlay (REQ-021 AC1)", () => {
  it("the entry menu shows the control; activating it opens the overlay with Name, hearts and Send", async () => {
    render(<App createSession={() => SESSION} likesClient={fakeClient()} botMoveDelayMs={0} />);
    const menu = screen.getByRole("dialog", { name: "Menu" });
    const control = within(menu).getByRole("button", { name: "Leave a like" });
    expect(control).toBeTruthy();

    fireEvent.click(control);
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });
    expect(within(dialog).getByLabelText(/name/i)).toBeTruthy();
    const radios = within(dialog).getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(radios.map((radio) => (radio as HTMLInputElement).value)).toEqual(["1", "2", "3"]);
    expect(within(dialog).getByRole("button", { name: "Send" })).toBeTruthy();
  });

  it("the control is absent from the in-match pause overlay", () => {
    render(<App createSession={() => SESSION} likesClient={fakeClient()} botMoveDelayMs={100000} />);
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const pause = screen.getByRole("dialog", { name: "Menu" });
    expect(within(pause).queryByRole("button", { name: "Leave a like" })).toBeNull();
  });
});

describe("TST-116 Send stores {name, hearts, date}; nothing is stored before Send (REQ-021 AC2)", () => {
  it("no submit until Send; Send posts once and confirms in a role=status line", async () => {
    const client = fakeClient();
    openLikes(client);
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });
    expect(client.submits).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText(/name/i), { target: { value: "Alex" } });
    fireEvent.click(within(dialog).getByRole("radio", { name: /^3 hearts/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Send" }));

    const status = await within(dialog).findByRole("status");
    expect(status.textContent).toMatch(/saved/i);
    expect(client.submits).toEqual([{ name: "Alex", hearts: 3 }]);
  });

  it("an empty name is refused client-side with a per-field alert and no submit", async () => {
    const client = fakeClient();
    openLikes(client);
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send" }));

    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toMatch(/name/i);
    expect(client.submits).toHaveLength(0);
  });
});

describe("TST-117 the overlay shows the last 10, newest first (REQ-021 AC3)", () => {
  it("with 12 stored, the region lists 10 entries in a real ul/li, newest first", async () => {
    const initial: Like[] = Array.from({ length: 12 }, (_, i) => ({
      name: `N${i}`,
      hearts: 1 as Hearts,
      date: `2026-12-11T00:${String(i).padStart(2, "0")}:00.000Z`,
    })).reverse(); // newest first: N11 .. N0
    openLikes(fakeClient(initial));
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });

    const region = await within(dialog).findByRole("region", { name: /last 10/i });
    const items = within(region).getAllByRole("listitem");
    expect(items).toHaveLength(10);
    expect(items[0]!.textContent).toContain("N11");
    expect(items.at(-1)!.textContent).toContain("N2");
  });

  it("with no likes, the empty state is shown", async () => {
    openLikes(fakeClient());
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });
    expect(await within(dialog).findByText(/No likes yet/)).toBeTruthy();
  });
});

describe("RVW-1014 the list row carries its rating as TEXT, not only an aria-hidden glyph (REQ-021 AC3/AC5 / REQ-103)", () => {
  it("each of the last-10 rows exposes its heart count as sr-only text", async () => {
    const initial: Like[] = [
      { name: "Ada", hearts: 2, date: "2026-12-11T00:02:00.000Z" },
      { name: "Bo", hearts: 1, date: "2026-12-11T00:01:00.000Z" },
      { name: "Cy", hearts: 3, date: "2026-12-11T00:00:00.000Z" },
    ];
    openLikes(fakeClient(initial));
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });
    const region = await within(dialog).findByRole("region", { name: /last 10/i });
    const items = within(region).getAllByRole("listitem");
    expect(items).toHaveLength(3);

    // the rating is in the row's TEXT (sr-only): "2 hearts" / "1 heart" / "3 hearts"
    expect(items[0]!.textContent).toContain("2 hearts");
    expect(items[1]!.textContent).toContain("1 heart");
    expect(items[2]!.textContent).toContain("3 hearts");

    // the glyph stays decorative (aria-hidden), so it is NOT what conveys the rating
    const glyph = items[0]!.querySelector<HTMLElement>('[aria-hidden="true"]');
    expect(glyph).not.toBeNull();
    expect(glyph!.textContent).toBe("♥♥");

    // the textual rating is present but clipped (sr-only, never display:none)
    const rating = Array.from(items[0]!.querySelectorAll<HTMLElement>("span")).find((span) =>
      (span.textContent ?? "").includes("2 hearts"),
    ) as HTMLElement;
    expect(rating).toBeTruthy();
    expect(rating.style.position).toBe("absolute");
    expect(rating.style.width).toBe("1px");
    expect(rating.style.display).not.toBe("none");
  });
});

describe("TST-119 the overlay is keyboard-operable; the rating is not colour-only (REQ-021 AC5 / REQ-103)", () => {
  it("Name, the three hearts radios and Send are keyboard-reachable; hearts are labelled as text", async () => {
    openLikes(fakeClient());
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });

    const name = within(dialog).getByLabelText(/name/i);
    name.focus();
    expect(document.activeElement).toBe(name);

    const radios = within(dialog).getAllByRole("radio");
    for (const radio of radios) {
      radio.focus();
      expect(document.activeElement).toBe(radio);
    }
    for (const label of ["1 heart", "2 hearts", "3 hearts"]) {
      expect(dialog.textContent).toContain(label);
    }
    // the heart count is carried by a text glyph, not colour alone
    expect(dialog.textContent).toContain("♥");

    const send = within(dialog).getByRole("button", { name: "Send" });
    send.focus();
    expect(document.activeElement).toBe(send);
  });
});

describe("TST-122 stored text is rendered as text, never HTML (REQ-108)", () => {
  it("a <script>-bearing name appears literally and creates no element", async () => {
    const initial: Like[] = [
      { name: "<script>alert(1)</script>", hearts: 2, date: "2026-12-11T00:00:00.000Z" },
    ];
    const { container } = openLikes(fakeClient(initial));
    const dialog = await screen.findByRole("dialog", { name: "Leave a like" });

    const item = await within(dialog).findByRole("listitem");
    expect(item.textContent).toContain("<script>alert(1)</script>");
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("<script>alert(1)</script><");
  });
});
