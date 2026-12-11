// @vitest-environment jsdom
// TASK-011 / REQ-005 / DEC-009 — player display names. The engine alias (Player1) stays
// internal; a chosen display name is a view-only layer shown for the human seat, falling back
// to "You". The menu offers a name input, and the chosen name reaches the scoreboard.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import { Player1, Player2 } from "../../src/game";
import { seatName } from "../../src/play/labels";

afterEach(cleanup);

describe("TASK-011 — player display names (REQ-005 / DEC-009)", () => {
  it("TASK-011 seatName falls back to You / the engine alias, and uses a chosen name when set", () => {
    expect(seatName(Player1, Player1)).toBe("You");
    expect(seatName(Player2, Player1)).toBe("Player2");
    expect(seatName(Player1, Player1, { [Player1]: "Ada" })).toBe("Ada");
    // a blank name is ignored (falls back)
    expect(seatName(Player1, Player1, { [Player1]: "  " })).toBe("You");
    // the engine alias is untouched for a seat with no chosen name
    expect(seatName(Player2, Player1, { [Player1]: "Ada" })).toBe("Player2");
  });

  it("TASK-011 a name typed in the menu appears for the human seat once the match starts", () => {
    render(<App botMoveDelayMs={100000} />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));

    // the scoreboard's human row shows the chosen name, not "You"
    expect(screen.getByRole("rowheader", { name: "Ada" })).toBeTruthy();
    expect(screen.queryByRole("rowheader", { name: "You" })).toBeNull();
  });
});
