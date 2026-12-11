// @vitest-environment jsdom
// Acceptance tests for TASK-021 / REQ-009 (the help screen's RULES CONTENT) + REQ-103
// (accessibility). Derived from REQ-009 AC1..AC4 (docs/sprints/sprint-04/reqs.md), the
// preview's panel B and its PRODUCE checklist (docs/sprints/sprint-04/preview.md — RVW-151
// the full match tie-break, RVW-152 turn order, RVW-157 the reachable exit, RVW-158 the
// >= 44px floor) and the TST-050..052 definitions in docs/sprints/sprint-04/test-strategy.md.
//
// Written BEFORE the rules body exists (atdd, Step 3.1): HelpScreen ships as a placeholder
// with an empty body (TASK-020), so TST-050/TST-051 fail on the missing copy while TST-052
// (the Back control, already final) passes as a regression test.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import HelpScreen from "../../src/play/HelpScreen";

/** The screen's rendered text, whitespace collapsed so substring assertions are stable. */
function text(container: HTMLElement): string {
  return (container.textContent ?? "").replace(/\s+/g, " ").trim();
}

afterEach(cleanup);

describe("REQ-009 AC1 (TST-050) — the help states the rules it must", () => {
  it("TST-050 the rendered text carries the suit order, the card values and the 3-round deal", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);

    // the suit order, low -> high (REQ-009 AC1)
    expect(body).toContain("♥ < ♦ < ♠ < ♣");
    // the card values (REQ-009 AC1)
    expect(body).toContain("1–8");
    // a match has 3 rounds, dealing 1, 2 then 3 cards (REQ-009 AC1)
    expect(body).toContain("3 rounds");
    expect(body).toContain("1, 2 then 3 cards");
  });
});

describe("REQ-009 AC2 (TST-051) — the help explains the winners with worked examples", () => {
  it("TST-051 the trick winner, the FULL round/match chain and the worked examples are present", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);

    // who takes a trick — value first, then suit (REQ-009 AC2)
    expect(body).toMatch(/higher value first, then the higher suit/i);
    // trick worked examples (REQ-009 AC2)
    expect(body).toContain("7♥ vs 4♣");
    expect(body).toContain("7♥ wins");
    expect(body).toContain("5♥ vs 5♣");
    expect(body).toContain("5♣ wins");

    // who wins a round and the match — the FULL chain (RVW-151)
    expect(body).toMatch(/most tricks wins the round/i);
    expect(body).toMatch(/most rounds wins the match/i);
    expect(body).toMatch(/most tricks decides/i);
    expect(body).toMatch(/draw/i);

    // the drawn-match example (REQ-003 AC3) and the rounds-tied, tricks-decided example
    expect(body).toContain("1–1 rounds / 3–3 tricks");
    expect(body).toContain("draw");
    expect(body).toContain("1–1 rounds, 4–2 tricks");
    expect(body).toMatch(/trick leader wins/i);
  });

  it("TST-051 (RVW-152) the help covers turn order", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);

    // the first leader of a match is chosen at random (REQ-005 AC1)
    expect(body).toMatch(/chosen at random/i);
    // the winner of a trick leads the next trick (REQ-005 AC3)
    expect(body).toMatch(/winner of a trick leads the next/i);
    // the first leader alternates each round (REQ-005 AC2)
    expect(body).toMatch(/alternates each round/i);
  });
});

describe("REQ-009 AC3 (TST-052) — Back to menu returns to the menu", () => {
  it("TST-052 activating Back to menu from the help overlay shows the menu", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "How to play" }));
    const help = screen.getByRole("dialog", { name: "How to play" });
    fireEvent.click(within(help).getByRole("button", { name: "Back to menu" }));

    expect(screen.queryByRole("dialog", { name: "How to play" })).toBeNull();
    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(within(menu).getByRole("button", { name: "Start match" })).toBeTruthy();
  });

  it("TST-052 (RVW-157/158) the panel scrolls and the exit keeps its >= 44px floor", () => {
    render(<HelpScreen />);
    const dialog = screen.getByRole("dialog", { name: "How to play" });

    // RVW-157: the dialog caps its height and scrolls, so the exit cannot scroll out of reach
    expect(dialog.style.overflowY).toBe("auto");
    expect(Number.parseFloat(dialog.style.maxHeight)).toBeGreaterThan(0);

    // RVW-158: the help's only control keeps the play page's >= 44px touch floor
    const back = screen.getByRole("button", { name: "Back to menu" });
    expect(Number.parseFloat(back.style.minHeight)).toBeGreaterThanOrEqual(44);
  });
});
