/** Embedded court illustrations, self-contained data URIs. */
const portrait = (rank: string, suit: string): string => {
  const red = suit === "♥" || suit === "♦";
  const ink = red ? "#a32b36" : "#243c42";
  const face = rank === "K" ? "♚" : rank === "Q" ? "♛" : "♞";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect width="100" height="140" rx="6" fill="#fff7e4"/><rect x="5" y="5" width="90" height="130" rx="4" fill="none" stroke="#b08b47" stroke-width="2"/><path d="M17 100 Q50 45 83 100 L78 128 H22Z" fill="${ink}" stroke="#d4ac54" stroke-width="3"/><circle cx="50" cy="59" r="19" fill="#f2caa0" stroke="#6b4934" stroke-width="2"/><path d="M27 48 L31 23 43 34 50 17 57 34 69 23 73 48Z" fill="#dfb75a" stroke="#70451d" stroke-width="2"/><text x="50" y="89" font-size="36" text-anchor="middle" fill="#d9b45f">${face}</text><text x="50" y="121" font-family="Georgia" font-size="21" font-weight="bold" text-anchor="middle" fill="#f8e7bd">${rank}</text><text x="10" y="22" font-size="17" fill="${ink}">${suit}</text></svg>`;
  // UTF-8-safe base64, suitable for browsers without bundler asset configuration.
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
};
export const COURT_FACES: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.fromEntries(
  ["K", "Q", "J"].map(rank => [rank, Object.fromEntries(["♥", "♦", "♣", "♠"].map(suit => [suit, portrait(rank, suit)]))])
);
