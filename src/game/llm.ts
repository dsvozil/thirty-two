// The client-side LLM opponent adapter (TASK-009 / REQ-019 / REQ-107 / DES-022).
//
// A card chooser with the SAME decision view as the rule-based policy (`BotInput`): it asks a
// hosted LLM to pick one card from the bot's own hand. The call goes **browser → provider
// directly** — the project's server is never involved (REQ-019 AC3).
//
// SECURITY (REQ-107) — the player's API key:
//   * is held IN MEMORY (by the caller) and used ONLY as the `Authorization` header;
//   * is never written to any browser storage, or to a cookie;
//   * is never logged, rendered, or placed in an error string / the URL;
//   * is never proxied through the project's own server.
// The outgoing prompt carries PUBLIC information only — the bot's own hand, plus the cards
// already played to the trick. Another player's hand is never sent (REQ-019 AC4).
//
// On ANY failure — no key, network error, non-2xx, unparsable reply, or a card not in hand —
// it delegates to the rule-based `decideCard`, so the match always continues (REQ-019 AC1/AC2).
//
// NOTE: this module is deliberately the ONLY network surface in `src/game/` (the pure rules
// engine is framework-free — DEC-001). The policy scans exempt it explicitly (TST-018/TST-057),
// exactly as they list `src/online/client.ts` (DEC-032).
import type { Card } from "./types.js";
import { cardId, rankLabel } from "./types.js";
import { decideCard, type BotInput } from "./bot.js";

/** The default provider — an OpenAI-compatible chat-completions endpoint, called browser-direct. */
export const DEFAULT_LLM_ENDPOINT = "https://api.openai.com/v1/chat/completions";
/** The default model (small, cheap, adequate for a one-card choice). */
export const DEFAULT_LLM_MODEL = "gpt-4o-mini";

/** The card-decision contract: the same view as `decideCard`, but async (the model answers). */
export type CardChooser = (input: BotInput) => Promise<Card>;

export interface LlmConfig {
  /** The player-supplied API key — kept in memory by the caller (REQ-107). */
  readonly apiKey: string;
  /** The model id (defaults to {@link DEFAULT_LLM_MODEL}). */
  readonly model?: string;
  /** The provider endpoint (defaults to {@link DEFAULT_LLM_ENDPOINT}); must be an external https URL. */
  readonly endpoint?: string;
  /** The transport (defaults to the global `fetch`); injectable so a test needs no network. */
  readonly fetchImpl?: typeof fetch;
  /** The request timeout in ms (default 10 000). */
  readonly timeoutMs?: number;
}

const SUIT_SYMBOL: Readonly<Record<string, string>> = { H: "♥", D: "♦", S: "♠", C: "♣" };

/** A card's human label, e.g. `J♥` (rank label then suit symbol) — the model's reply format. */
function describeCard(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit] ?? card.suit}`;
}

/**
 * The prompt sent to the provider (REQ-019 AC4). It carries the bot's OWN hand and the cards
 * already played to the trick — public information from the bot's point of view — and never
 * another player's hand.
 */
export function buildPrompt(input: BotInput): string {
  const hand = input.hand.map(describeCard).join(", ");
  const lines = [
    "You are playing the trick-taking card game Thirty-Two.",
    `Your hand: ${hand}.`,
    input.playedCard !== undefined
      ? `Cards already played to this trick: ${describeCard(input.playedCard)} — follow and beat it if you can.`
      : "You are leading this trick.",
    'Choose exactly ONE card from your hand. Reply with only its label (for example "J♥").',
  ];
  return lines.join("\n");
}

/**
 * Parse the provider's reply into a card of `hand`, or `null` when it names none. A label
 * (`J♥`) is preferred over a bare id (`JH`) so prose is less likely to match by accident.
 * The returned card is always a member of `hand`.
 */
export function parseCardChoice(text: string, hand: readonly Card[]): Card | null {
  const haystack = text.toLowerCase();
  for (const card of hand) {
    if (haystack.includes(describeCard(card).toLowerCase())) return card;
  }
  for (const card of hand) {
    if (haystack.includes(cardId(card).toLowerCase())) return card;
  }
  return null;
}

/**
 * Build the async LLM chooser. The returned `CardChooser` never throws: any failure resolves
 * to the rule-based `decideCard(input)` (REQ-019 AC2).
 */
export function createLlmChooser(config: LlmConfig): CardChooser {
  const doFetch = config.fetchImpl ?? fetch;
  const endpoint = config.endpoint ?? DEFAULT_LLM_ENDPOINT;
  const model = config.model ?? DEFAULT_LLM_MODEL;
  const timeoutMs = config.timeoutMs ?? 10_000;

  return async function chooseCardWithLlm(input: BotInput): Promise<Card> {
    const key = config.apiKey.trim();
    // No key → the rule-based bot (REQ-019 AC1).
    if (key === "") return decideCard(input);
    try {
      const response = await doFetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // The key travels in the header only — never the URL, body, a log or storage.
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: buildPrompt(input) }],
          temperature: 0,
          max_tokens: 8,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) return decideCard(input);
      const data = (await response.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      const card = typeof content === "string" ? parseCardChoice(content, input.hand) : null;
      return card ?? decideCard(input);
    } catch {
      // Any failure — network, timeout, malformed body — falls back to the rule-based bot.
      return decideCard(input);
    }
  };
}
