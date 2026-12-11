// Seedable random source (DES-002 / DEC-002).
// `createRng(seed)` is the seedable generator. Supplying a fresh, entropy-seeded generator
// per match is the **caller's** responsibility (to be wired in a future sprint); this module
// never reaches for an ambient entropy source itself, keeping `src/game/` framework-free.
import { RuleError, type Rng } from "./types.js";

/**
 * Draw an index in `0..length-1` from `rng`, guarding the injected source at the boundary
 * (RVW-048 / RVW-808). A value outside `[0, 1)` would index outside the array (`r === 1`
 * → `length`) or bias the draw; the production RNG is in range, so this makes a bad caller
 * fail loudly instead of silently corrupting the draw. The single home of the range check,
 * shared by `shuffle` (deck.ts) and `firstLeader` (match.ts).
 *
 * @param rng the injected random source in [0, 1).
 * @param length the number of choices (a positive integer).
 * @returns an integer in `0..length-1`.
 * @throws {RuleError} when `length` is not positive, or `rng` returns a value outside [0, 1).
 */
export function drawIndex(rng: Rng, length: number): number {
  if (!Number.isInteger(length) || length < 1) {
    throw new RuleError(`cannot draw an index from a length of ${length}: must be a positive integer`);
  }
  const r = rng();
  if (!(r >= 0 && r < 1)) {
    throw new RuleError(`rng must return a number in [0, 1), got ${r}`);
  }
  return Math.floor(r * length);
}

/**
 * mulberry32 — a small, fast, seedable 32-bit PRNG (public-domain algorithm by
 * Tommy Ettinger). Returns a function producing doubles in [0, 1), suitable as
 * the injected `Rng` of `shuffle`. The same seed always yields the same sequence,
 * which is what keeps the random rules (shuffle, first leader) testable.
 */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
