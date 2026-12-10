// Seedable random source (DES-002 / DEC-002).
// Production passes a fresh entropy-seeded generator per match; tests pass a fixed seed.
import type { Rng } from "./types";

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
