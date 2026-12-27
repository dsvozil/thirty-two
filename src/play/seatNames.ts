/** Default public name for a seat, derived from its 0-based colour index. */
export const DEFAULT_SEAT_NAMES = ["Blue", "Red", "Green", "Amber", "Violet"] as const;
export function defaultSeatName(index: number): string {
  return DEFAULT_SEAT_NAMES[index] ?? `Player${index + 1}`;
}
