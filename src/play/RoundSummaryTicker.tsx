import { useEffect, useState } from "react";
import type { PlayerId } from "../game";
import { OnlineNewsTicker } from "./OnlineNewsTicker";
import type { Projection } from "./protocol";
// GUI: A round-complete ticker interrupts normal news for exactly three displays.
// This component never changes game state and never re-computes scores.
type Props = { projection: Projection; roundKey: string | null; roundNumber: number; scores: Readonly<Record<PlayerId, number>> | null; players: readonly PlayerId[]; names: Readonly<Record<PlayerId, string>> };
export function RoundSummaryTicker({ projection, roundKey, roundNumber, scores, players, names }: Props) {
  const [repeat, setRepeat] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  useEffect(() => {
    if (!roundKey || !scores) { setRepeat(0); setActiveKey(null); return; }
    setActiveKey(roundKey); setRepeat(1);
    // GUI: three passes, 2.5 seconds each; normal ticker resumes afterward.
    const timers = [window.setTimeout(() => setRepeat(2), 2500), window.setTimeout(() => setRepeat(3), 5000), window.setTimeout(() => { setRepeat(0); setActiveKey(null); }, 7500)];
    return () => timers.forEach(clearTimeout);
  }, [roundKey]);
  if (!scores || !activeKey || repeat === 0) return <OnlineNewsTicker projection={projection} />;
  const summary = players.map(p => `${names[p]} ${scores[p] >= 0 ? "+" : ""}${scores[p]}`).join(" · ");
  return <div role="status" className="round-summary-ticker" style={{ width: "100%", maxWidth: "100%", height: "100%", display: "flex", alignItems: "center", overflow: "hidden", padding: "0 10px", boxSizing: "border-box", background: "#244637", color: "#fff" }}>
    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={summary}>Round {roundNumber}: {summary} ({repeat}/3)</span>
  </div>;
}
