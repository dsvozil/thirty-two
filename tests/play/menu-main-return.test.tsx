// @vitest-environment jsdom
// TST-086 (sprint-6 hotfix): the pause menu returns to the MAIN menu.
// Bug: the header `Menu` control opened the pause overlay, which had no exit back to the
// landing (Start match). REQ-008 — the overlay must let the player leave the match to the
// main menu. This test fails before the fix (no control named "Main menu").
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../../src/App";

afterEach(cleanup);

describe("TST-086 the pause menu returns to the main menu (REQ-008)", () => {
  it("Menu → Main menu shows the entry menu again", () => {
    render(<App />);
    // Start a local match (the entry menu → play page).
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    // Open the pause overlay via the play page header's `Menu` control.
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    // The exit back to the landing.
    fireEvent.click(screen.getByRole("button", { name: "Main menu" }));
    // We are back on the entry menu (Start match is offered again).
    expect(screen.getByRole("button", { name: "Start match" })).toBeTruthy();
  });
});
