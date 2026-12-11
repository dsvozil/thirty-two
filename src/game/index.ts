// Public surface of the rules engine (src/game/).
// Imported by the tests (sprint 1), the play page (TASK-005), the bot (TASK-004) and the
// online server (sprint 6). Framework-free (DEC-001 / DES-001).
//
// RVW-040 (closed, TASK-012): the `export *` barrel is the engine's INTENDED public surface,
// not an accidental leak. `src/game/` is a pure rules library consumed by the UI, the bot and
// the server; its helpers (`removeCard`, `cardId`, `RuleError`, …) are part of that contract
// (the sprint-1 review's "documented contract" concern). The architectural boundary that
// matters — the engine importing no UI/network — is enforced by TST-018, and the engine→bot
// seam by the one-way import scan (RVW-070), not by narrowing this barrel.
export * from "./types.js";
export * from "./rng.js";
export * from "./deck.js";
export * from "./trick.js";
export * from "./scoring.js";
export * from "./match.js";
export * from "./bidding.js";
export * from "./selectors.js";
export * from "./play.js";
export * from "./bot.js";
export * from "./llm.js";
export * from "./session.js";
