// TST-090 — the LLM adapter falls back to the rule-based bot on failure (REQ-019) · unit.
// Source: docs/sprints/sprint-07/test-strategy.md (TST-090), REQ-019 AC1/AC2/AC4, REQ-107, DES-022.
//
// The adapter is exercised with an injected transport, so the suite makes no real network call.
// Every failure mode must resolve to the rule-based `decideCard` — a match never stalls.
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_LLM_ENDPOINT,
  buildPrompt,
  createLlmChooser,
  decideCard,
  parseCardChoice,
  type BotInput,
  type Card,
  type Rank,
  type Suit,
} from "../../src/game";

const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

// The bot's view: J♥ + 9♥ in hand, the A♥ already played to the trick (public info).
const INPUT: BotInput = { hand: [card(11, "H"), card(9, "H")], unseen: [], playedCard: card(14, "H") };
const PUBLIC_INPUT: BotInput = { hand: [card(11, "H"), card(9, "H")], unseen: [] };

/** A transport that answers 200 with the given completion content. */
function respondWith(content: string): typeof fetch {
  return (async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content } }] }),
  })) as unknown as typeof fetch;
}

/** A transport that answers a non-2xx status. */
function respondStatus(status: number): typeof fetch {
  return (async () => ({ ok: false, status, json: async () => ({}) })) as unknown as typeof fetch;
}

/** A transport that rejects (network error / timeout). */
const rejects: typeof fetch = (async () => {
  throw new Error("network down");
}) as unknown as typeof fetch;

describe("TST-090 the LLM adapter prefers the model's card when it is legal (REQ-019 AC2)", () => {
  it("returns the model's card when the reply names a card in hand", async () => {
    const chooser = createLlmChooser({ apiKey: "sk-test", fetchImpl: respondWith("J♥") });
    await expect(chooser(INPUT)).resolves.toEqual(card(11, "H"));
  });
});

describe("TST-090 the LLM adapter falls back to the rule-based bot on any failure (REQ-019 AC1/AC2)", () => {
  it("no key → the rule-based bot, and the provider is not called", async () => {
    const fetchImpl = vi.fn(respondWith("J♥"));
    const chooser = createLlmChooser({ apiKey: "   ", fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(chooser(INPUT)).resolves.toEqual(decideCard(INPUT));
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("network failure → the rule-based bot", async () => {
    const chooser = createLlmChooser({ apiKey: "sk-test", fetchImpl: rejects });
    await expect(chooser(INPUT)).resolves.toEqual(decideCard(INPUT));
  });

  it("non-2xx response → the rule-based bot", async () => {
    const chooser = createLlmChooser({ apiKey: "sk-test", fetchImpl: respondStatus(429) });
    await expect(chooser(INPUT)).resolves.toEqual(decideCard(INPUT));
  });

  it("an unparsable reply → the rule-based bot", async () => {
    const chooser = createLlmChooser({ apiKey: "sk-test", fetchImpl: respondWith("I cannot say.") });
    await expect(chooser(INPUT)).resolves.toEqual(decideCard(INPUT));
  });

  it("a card NOT in hand → the rule-based bot", async () => {
    // A♥ is on the table, not in the bot's hand — it must be rejected, not played.
    const chooser = createLlmChooser({ apiKey: "sk-test", fetchImpl: respondWith("A♥") });
    await expect(chooser(INPUT)).resolves.toEqual(decideCard(INPUT));
  });
});

describe("TST-090 the outgoing prompt carries public information only (REQ-019 AC4)", () => {
  it("names the bot's own hand + the played card, and no other hand", () => {
    const prompt = buildPrompt(INPUT);
    expect(prompt).toContain("J♥");
    expect(prompt).toContain("9♥");
    expect(prompt).toContain("A♥"); // the played card (public)
    // a card that is in NEITHER the bot's hand nor the table never appears
    expect(prompt).not.toContain("Q♣");
    expect(prompt).not.toContain("KC");
  });

  it("leads with the bot's hand when there is no played card", () => {
    expect(buildPrompt(PUBLIC_INPUT)).toContain("You are leading this trick.");
  });
});

describe("TST-090 parseCardChoice only returns a card in hand", () => {
  it("parses a label, an id (case-insensitive), and rejects prose / out-of-hand cards", () => {
    const hand = [card(11, "H"), card(9, "H")];
    expect(parseCardChoice("I play J♥", hand)).toEqual(card(11, "H"));
    expect(parseCardChoice("jh", hand)).toEqual(card(11, "H"));
    expect(parseCardChoice("no idea", hand)).toBeNull();
    expect(parseCardChoice("A♠", hand)).toBeNull();
  });
});

describe("TST-090 the key travels only in the Authorization header (REQ-107)", () => {
  it("posts to the provider URL with the key in the header, never in the body", async () => {
    let captured: { url: string; init: RequestInit } | undefined;
    const capture: typeof fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      captured = { url: String(url), init: init ?? {} };
      return { ok: true, json: async () => ({ choices: [{ message: { content: "9♥" } }] }) };
    }) as unknown as typeof fetch;

    const chooser = createLlmChooser({ apiKey: "sk-secret", fetchImpl: capture });
    await chooser(INPUT);

    expect(captured).toBeDefined();
    expect(captured!.url).toBe(DEFAULT_LLM_ENDPOINT);
    expect(captured!.url).not.toContain("sk-secret");
    const headers = captured!.init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk-secret");
    expect(String(captured!.init.body)).not.toContain("sk-secret");
  });
});
