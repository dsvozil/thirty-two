import { useEffect, useRef, useState } from "react";
import type { Card, PlayerId } from "../game";
import { cardLabel } from "../play/labels";
import "./ResponsiveCardTable.css";

export interface TableSeat {
  id: PlayerId;
  name: string;
  color: string;
  bid: number | null;
  tricks: number;
  points: number;
  active: boolean;
  leader: boolean;
}
export interface TablePlay { player: PlayerId; card: Card }
interface Props {
  players: readonly PlayerId[];
  viewer: PlayerId;
  seats: readonly TableSeat[];
  plays: readonly TablePlay[];
  bidding: boolean;
  turnText: string;
  bidTotal: string;
  resolvedWinner?: PlayerId | null;
  resolvedKey?: string | null;
}

// GUI 1: Seats rotate with the viewer, but the engine's clockwise player order never changes.
// From South, clockwise screen positions are West, Northwest, Northeast, East.
const positions = ["south", "west", "northwest", "northeast", "east"];
export function ResponsiveCardTable({ players, viewer, seats, plays, bidding, turnText, bidTotal, resolvedWinner, resolvedKey }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<{ key: string; x: number; y: number } | null>(null);
  const [collection, setCollection] = useState<{ key: string; x: number; y: number } | null>(null);
  const lastPlay = useRef<string | null>(null);
  const lastResolved = useRef<string | null>(null);
  const mounted = useRef(false);
  const start = Math.max(0, players.indexOf(viewer));
  const ordered = [...players.slice(start), ...players.slice(0, start)];
  const positionFor = (id: PlayerId) => positions[ordered.indexOf(id)] ?? "east";
  const playKey = plays.map(p => `${p.player}:${cardLabel(p.card)}`).join("|");

  // GUI 2: Animate only NEW server-projected plays, not an already populated trick on reconnect.
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; lastPlay.current = playKey; return; }
    if (playKey === lastPlay.current) return;
    const old = lastPlay.current ?? "";
    lastPlay.current = playKey;
    if (!playKey || (old && !playKey.startsWith(old))) return;
    const latest = plays[plays.length - 1];
    const board = boardRef.current;
    const source = board?.querySelector(`[data-seat-position="${positionFor(latest.player)}"] .rct-avatar`);
    const target = board?.querySelector(".rct-trick");
    if (!source || !target) return;
    const a = source.getBoundingClientRect(), b = target.getBoundingClientRect();
    setFlight({ key: playKey, x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2 });
    const timer = window.setTimeout(() => setFlight(null), 520);
    return () => window.clearTimeout(timer);
  }, [playKey]);

  // GUI 3: When the engine resolves a trick, collect its cards toward the engine-selected winner.
  // This is decorative; the existing TrickResultOverlay remains the authoritative result UI.
  useEffect(() => {
    if (!resolvedKey || !resolvedWinner || lastResolved.current === resolvedKey) return;
    lastResolved.current = resolvedKey;
    const board = boardRef.current;
    const target = board?.querySelector(`[data-seat-position="${positionFor(resolvedWinner)}"] .rct-avatar`);
    const origin = board?.querySelector(".rct-trick");
    if (!target || !origin) return;
    const a = target.getBoundingClientRect(), b = origin.getBoundingClientRect();
    setCollection({ key: resolvedKey, x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2 });
    const timer = window.setTimeout(() => setCollection(null), 650);
    return () => window.clearTimeout(timer);
  }, [resolvedKey, resolvedWinner]);

  return <section className="rct-wrap" aria-label="Clockwise card table">
    <div className="rct-legend" aria-label="Player statistics legend"><span className="rct-bid">●</span> Bid <span className="rct-tricks">●</span> Tricks <span>●</span> Total points</div>
    <div className="rct-board" ref={boardRef}>
      {ordered.map((id, index) => {
        const s = seats.find(item => item.id === id);
        if (!s) return null;
        return <div key={id} className={`rct-seat ${s.active ? "rct-active" : ""}`} data-seat-position={positions[index]} style={{ "--seat-color": s.color } as React.CSSProperties}>
          {/* GUI 4: CSS-only face avatar, no image asset or external dependency. */}
          <div className="rct-avatar" aria-hidden="true" />
          {/* GUI 5: The turn is marked by BOTH a glowing ring and text for accessibility. */}
          <div className="rct-name" title={s.name}>{s.name}{s.active ? " ◀" : ""}{s.leader ? " ★" : ""}</div>
          {/* GUI 6: Compact coloured values: bid / tricks / cumulative points. */}
          <div className="rct-stats" aria-label={`Bid ${s.bid ?? "not yet"}, tricks ${s.tricks}, total points ${s.points}`}>
            <span className="rct-bid">{s.bid ?? "?"}</span><span className="rct-tricks">{s.tricks}</span><span>{s.points}</span>
          </div>
        </div>;
      })}
      {/* GUI 7: The centre is intentionally informational during bidding; controls live below. */}
      <div className="rct-centre">
        {bidding ? <><strong>{turnText}</strong><small>{bidTotal}</small></> : <>
          <div className="rct-trick" aria-label="Cards played this trick">
            {plays.map((p, index) => {
              const seat = seats.find(s => s.id === p.player);
              const label = cardLabel(p.card);
              const flying = flight?.key === playKey && index === plays.length - 1;
              return <div className={`rct-play ${flying ? "rct-flying" : ""} ${collection ? "rct-collecting" : ""}`} key={`${p.player}-${index}`} style={{ "--seat-color": seat?.color ?? "#fff", "--flight-x": `${flying ? flight.x : collection?.x ?? 0}px`, "--flight-y": `${flying ? flight.y : collection?.y ?? 0}px` } as React.CSSProperties}>
                {/* GUI 8: A colour band identifies who played each card. */}
                <div className="rct-card-band" title={seat?.name} /><div className="rct-card-face">{label}</div>
              </div>;
            })}
          </div><small>{turnText}</small>
        </>}
      </div>
    </div>
  </section>;
}
