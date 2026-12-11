// @vitest-environment jsdom
// TST-071 — the menu picks the player count AND the bidding difficulty (REQ-008 AC1/AC2,
// REQ-015 AC1/AC2). The difficulty group defaults to Expected, offers Simple, and each option
// carries its consequence (RVW-602/508). The choice must reach `startMatch`, so the bots bid
// with the chosen policy: `startMatch` is spied on to assert the wiring.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, type Mock } from "vitest";

vi.mock("../../src/game", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/game")>();
  return { ...actual, startMatch: vi.fn(actual.startMatch) };
});

import App from "../../src/App";
import { Player1, startMatch } from "../../src/game";

const startMatchMock = startMatch as unknown as Mock;

afterEach(() => {
  cleanup();
  startMatchMock.mockClear();
});

describe("TST-071 — the menu picks the bidding difficulty (REQ-015 AC1/AC2)", () => {
  it("TST-071 offers a bidding-difficulty dropdown (default Expected, offers Simple) with consequence hints", () => {
    render(<App />);

    const group = screen.getByRole("group", { name: /bidding difficulty/i });
    const select = within(group).getByRole("combobox", { name: "Bidding difficulty" }) as HTMLSelectElement;

    // default Expected (DES-016 Inform-tier decision); Simple is offered too (TASK-047: a dropdown)
    expect(select.value).toBe("expected");
    const expected = within(select).getByRole("option", { name: /Expected/ });
    const simple = within(select).getByRole("option", { name: /Simple/ });

    // RVW-602/508: each option states its concrete consequence
    expect(expected.textContent).toMatch(/bids to its tricks/i);
    expect(simple.textContent).toMatch(/fixed amount/i);
  });

  it("TST-071 the chosen player count + difficulty reach startMatch (the bots bid with the chosen policy)", () => {
    render(<App />);

    fireEvent.change(
      within(screen.getByRole("group", { name: "Players" })).getByRole("combobox", { name: "Players" }),
      { target: { value: "4" } },
    );
    fireEvent.change(
      within(screen.getByRole("group", { name: /bidding difficulty/i })).getByRole("combobox", {
        name: "Bidding difficulty",
      }),
      { target: { value: "simple" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));

    // the engine is invoked with the chosen player count and the Simple bid policy (REQ-015)
    expect(startMatchMock).toHaveBeenCalledTimes(1);
    expect(startMatchMock).toHaveBeenCalledWith(expect.any(Function), 4, Player1, "simple");
  });
});
