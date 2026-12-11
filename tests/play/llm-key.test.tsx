// @vitest-environment jsdom
// TST-089 — a valid key is never persisted/proxied; no key in storage/logs/DOM/URL (REQ-107).
// Source: docs/sprints/sprint-07/test-strategy.md (TST-089), REQ-107, REQ-019 AC3, DES-022.
//
// Two layers: a static scan of the secret-handling modules (no storage/log/URL sink, and the
// key travels only in the Authorization header to an external provider — never the project's
// own server), and a live check that typing a key leaves no trace in the DOM, the URL or
// storage.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import App from "../../src/App";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");

/**
 * Every entry of a web storage area, flattened to one string (so a leak is visible). Returns
 * "" when the storage area is unavailable — in that case it cannot hold the key either.
 */
function dumpStorage(storage: Storage | undefined): string {
  if (storage === undefined) return "";
  let out = "";
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key !== null) out += `${key}=${storage.getItem(key)};`;
  }
  return out;
}

afterEach(cleanup);

describe("TST-089 the adapter keeps the key in memory only (REQ-107)", () => {
  const llm = read("src/game/llm.ts");

  it("TST-089 no storage / cookie / log / URL sink in the adapter", () => {
    expect(llm).not.toMatch(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/);
    expect(llm).not.toMatch(/\bconsole\.\w+/);
    expect(llm).not.toMatch(/\b(?:location|history\.(?:push|replace)State|URLSearchParams)\b/);
  });

  it("TST-089 the key travels only in the Authorization header to an external provider", () => {
    expect(llm).toMatch(/Authorization/);
    expect(llm).toMatch(/https:\/\//); // an external provider, not a same-origin path
    expect(llm).not.toMatch(/\/api\//); // never the project's own server
  });

  it("TST-089 the UI modules never touch storage (menu / app / play page)", () => {
    for (const file of ["src/play/Menu.tsx", "src/App.tsx", "src/play/PlayPage.tsx"]) {
      expect(read(file), `${file} must not persist the key`).not.toMatch(
        /\b(?:localStorage|sessionStorage|indexedDB)\b/,
      );
    }
  });
});

describe("TST-089 typing a key leaves no trace in the DOM, the URL or storage (REQ-107)", () => {
  it("the key is masked and never rendered as page text, markup, storage or the URL", () => {
    const KEY = "sk-live-SECRET-1234567890";
    render(<App />);

    // enable the LLM opponent, then type the key (a password field)
    fireEvent.click(screen.getByRole("checkbox", { name: /Play against an LLM/i }));
    const field = screen.getByLabelText("API key") as HTMLInputElement;
    fireEvent.change(field, { target: { value: KEY } });

    expect(field.getAttribute("type")).toBe("password"); // masked, never shown as text
    expect(document.body.textContent).not.toContain(KEY);
    expect(document.body.innerHTML).not.toContain(KEY);
    expect(window.location.href).not.toContain(KEY);
    expect(dumpStorage(window.localStorage)).not.toContain(KEY);
    expect(dumpStorage(window.sessionStorage)).not.toContain(KEY);
  });
});
