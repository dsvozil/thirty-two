// Shared test fixtures for the engine suite (RVW-046): a single `card(rank, suit)` literal
// builder, imported by bot.test.ts / scoring.test.ts / trick.test.ts instead of being
// re-declared (three verbatim copies before the extraction). Pure and dependency-free, so it
// stays valid under both the client (`tsconfig.json`) and server (`tsconfig.server.json`)
// programs.
import type { Card, Rank, Suit } from "../../src/game";

/** Build a card literal, e.g. `card(14, "H")` is the ace of hearts. */
export const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });
