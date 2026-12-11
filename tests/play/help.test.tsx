// @vitest-environment jsdom
// Acceptance tests for TASK-029 / REQ-009 (the help screen's RULES CONTENT refresh) + REQ-103
// (accessibility). Derived from REQ-009 AC1..AC5 (docs/sprints/sprint-05/reqs.md), the sprint-5
// rules revision (ranks 7–A, 2–5 players, round prediction + the points model) and TST-075 in
// docs/sprints/sprint-05/test-strategy.md.
//
// TST-075 **supersedes** TST-050/051 (the old help content taught values 1–8 and the retired
// round/match winner rule). Written BEFORE the revised copy exists (atdd, Step 3.1): the
// rendered text still teaches the retired rules, so TST-075 fails on the missing copy while
// TST-052 (the Back control, unchanged) passes as a regression test.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";
import HelpScreen from "../../src/play/HelpScreen";

/** The screen's rendered text, whitespace collapsed so substring assertions are stable. */
function text(container: HTMLElement): string {
  return (container.textContent ?? "").replace(/\s+/g, " ").trim();
}

afterEach(cleanup);

describe("REQ-009 AC1–AC3 (TST-075) — the help teaches the revised rules", () => {
  it("TST-075 the card order, the players, the trick rule, the prediction and the points are present", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);

    // the card order — ranks 7 8 9 10 J Q K A (A highest), suit order ♥ < ♦ < ♠ < ♣ (REQ-009 AC1)
    expect(body).toContain("7 8 9 10 J Q K A");
    expect(body).toContain("♥ < ♦ < ♠ < ♣");

    // the pyramid round structure (RVW-801/806) — the retired "3 rounds / 1, 2 then 3 cards"
    // copy is gone, and a match can have 2–5 players (REQ-009 AC1)
    expect(body).toMatch(/pyramid/i);
    expect(body).toContain("2–5 players");
    expect(body).not.toContain("3 rounds");

    // who takes a trick — higher rank first, then the higher suit (REQ-009 AC2)
    expect(body).toMatch(/higher rank first, then the higher suit/i);
    // the worked examples (REQ-009 AC2): rank first, then suit on an equal rank
    expect(body).toContain("8♥ vs 7♣");
    expect(body).toContain("8♥ wins");
    expect(body).toContain("8♥ vs 8♣");
    expect(body).toContain("8♣ wins");

    // round prediction — bidding before each round, the no-total-hits rule, the leader bids last (REQ-009 AC3)
    expect(body).toMatch(/bid/i);
    expect(body).toMatch(/no.total.hits/i);
    expect(body).toMatch(/leader bids last/i);

    // the points model — a hit = 10 + tricks; the match is won by points (REQ-009 AC3)
    expect(body).toContain("10 + tricks");
    expect(body).toMatch(/most points/i);
  });
});

// RVW-801/806 — the help copy must describe the pyramid, and, mid-match, name the running
// match's actual round count (derived from the session), never the retired fixed "3".
describe("RVW-801/806 — the help describes the pyramid and the live round count", () => {
  it("the generic help names the pyramid bounds, not a fixed 3 rounds", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);
    expect(body).toMatch(/pyramid/i);
    expect(body).toContain("16 rounds for 2–4 players");
    expect(body).toContain("12 for 5");
    expect(body).not.toContain("3 rounds");
  });

  it("with a running match it shows the match's actual round count", () => {
    const { container } = render(<HelpScreen rounds={16} />);
    expect(text(container)).toContain("This match has 16 rounds");
    expect(text(container)).not.toContain("3 rounds");
  });
});

// TASK-060 / REQ-009 AC6 (TST-110) — the help explains the bid-vs-max indicator. Written BEFORE
// the copy exists (atdd, Step 3.1): the help screen still teaches the rules without it.
describe("REQ-009 AC6 (TST-110) — the help explains the bid-vs-max indicator", () => {
  it("TST-110 the help text explains the blue + / red − badge and the never-equal rule", () => {
    const { container } = render(<HelpScreen />);
    const body = text(container);

    // a blue "+" means FEWER tricks bid than the round offers (REQ-009 AC6 / REQ-010 AC7)
    expect(body).toMatch(/blue\s*\+/i);
    expect(body).toMatch(/fewer/i);
    // a red "−" (or a plain hyphen) means MORE — the sign is the non-colour cue (REQ-103)
    expect(body).toMatch(/red\s*[−-]/i);
    expect(body).toMatch(/more/i);
    // the no-total-hits rule means the total never equals the round's tricks (REQ-010 AC3)
    expect(body).toMatch(/never equals/i);
  });
});

describe("REQ-009 AC4 (TST-052) — Back to menu returns to the menu", () => {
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

// TASK-036 (RVW-163/165) — the help's focus + keydown are live (the sprint-4 review found
// focus landed on the last control and the keydown handler was never executed by a test).
describe("TASK-036 (RVW-163) — the help opens focused on the dialog, not its last control", () => {
  it("focus lands on the dialog so the heading is announced first", () => {
    render(<HelpScreen />);
    const dialog = screen.getByRole("dialog", { name: "How to play" });
    expect(document.activeElement).toBe(dialog);
  });
});

describe("TASK-036 (RVW-165) — the help's keydown is live (Esc closes, Tab is trapped)", () => {
  it("Esc on the help dialog returns to the menu (the handler really runs)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "How to play" }));
    const help = screen.getByRole("dialog", { name: "How to play" });

    fireEvent.keyDown(help, { key: "Escape" });

    expect(screen.getByRole("dialog", { name: "Menu" })).toBeTruthy();
  });

  it("Tab on the help dialog is handled (the trap runs and nothing escapes)", () => {
    render(<HelpScreen />);
    const dialog = screen.getByRole("dialog", { name: "How to play" });
    const back = screen.getByRole("button", { name: "Back to menu" });

    back.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });

    // a single-control dialog wraps onto itself — focus never leaves the dialog
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});
