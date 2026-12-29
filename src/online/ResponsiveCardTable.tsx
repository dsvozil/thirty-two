import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Card, PlayerId } from "../game";
import { cardLabel } from "../play/labels";
import "./ResponsiveCardTable.css";
export type SmileySeat = { id: PlayerId; name: string; color: string; bid: number | null; tricks: number; points: number; active: boolean; leader: boolean };
type Play = { player: PlayerId; card: Card };
type Props = { players: readonly PlayerId[]; viewer: PlayerId; seats: readonly SmileySeat[]; plays: readonly Play[]; bidding: boolean; turn: string; bidTotal: string; roundScore?: Readonly<Record<PlayerId, number>> | null; roundKey?: string | null; winner?: PlayerId | null; trickKey?: string | null; resolvedPlays?: readonly Play[] };
// GUI A: the engine owns clockwise seat order. Only visual positions vary by player count.
// The viewer is always South; following seats run clockwise around the perimeter.
// These arrays are GUI-only and do not modify player identities, bidding or turn order.
const layouts: Record<number, readonly string[]> = {
  2: ["south", "north"],
  3: ["south", "northwest", "northeast"],
  4: ["south", "west", "north", "east"],
  5: ["south", "west", "northwest", "northeast", "east"],
};
export function ResponsiveCardTable({ players, viewer, seats, plays, bidding, turn, bidTotal, roundScore, roundKey, winner, trickKey, resolvedPlays }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const first = Math.max(0, players.indexOf(viewer));
  const ordered = [...players.slice(first), ...players.slice(0, first)];
  // GUI A1: 2-5 players are supported; fallback prevents missing-position crashes.
  const positions = layouts[players.length] ?? layouts[5];
  const pos = (p: PlayerId) => positions[ordered.indexOf(p)] ?? "east";
  const key = plays.map(p => `${p.player}:${cardLabel(p.card)}`).join("|");
  const prior = useRef<string | null>(null);
  const priorTrick = useRef<string | null>(trickKey ?? null);
  const [flight, setFlight] = useState<{ key: string; x: number; y: number } | null>(null);
  const [collect, setCollect] = useState<{ x: number; y: number } | null>(null);
  // GUI: a completed trick is frozen until the viewer confirms. Engine play is NOT paused.
  const [frozen, setFrozen] = useState<{ key: string; plays: readonly Play[]; winner: PlayerId } | null>(null);
  const acknowledged = useRef<string | null>(null);
  const [scoreVisible, setScoreVisible] = useState(false);
  useEffect(() => {
    if (prior.current === null) { prior.current = key; return; } // No replay on reconnect.
    const old = prior.current; prior.current = key;
    if (!key || key === old || (old && !key.startsWith(old))) return;
    const last = plays[plays.length - 1];
    const a = board.current?.querySelector(`[data-position="${pos(last.player)}"] .smiley-face`)?.getBoundingClientRect();
    const b = board.current?.querySelector(".smiley-cards")?.getBoundingClientRect();
    if (!a || !b) return;
    setFlight({ key, x: a.left + a.width/2 - b.left - b.width/2, y: a.top + a.height/2 - b.top - b.height/2 });
    const timer = window.setTimeout(() => setFlight(null), 500);
    return () => clearTimeout(timer);
  }, [key]);
  // GUI B: freeze the engine's lastResolvedTrick so rapid bot moves cannot erase it.
  useEffect(() => {
    if (!trickKey || !winner || !resolvedPlays?.length || acknowledged.current === trickKey) return;
    if (priorTrick.current === trickKey) return;
    priorTrick.current = trickKey;
    setFrozen({ key: trickKey, plays: [...resolvedPlays], winner });
  }, [trickKey, winner]);
  function confirmTrick() {
    if (!frozen) return;
    acknowledged.current = frozen.key;
    const a = board.current?.querySelector(`[data-position="${pos(frozen.winner)}"] .smiley-face`)?.getBoundingClientRect();
    const b = board.current?.querySelector(".smiley-cards")?.getBoundingClientRect();
    if (a && b) setCollect({ x: a.left + a.width/2 - b.left - b.width/2, y: a.top + a.height/2 - b.top - b.height/2 });
    window.setTimeout(() => { setCollect(null); setFrozen(null); }, 650);
  }
  const visiblePlays = frozen?.plays ?? plays;
  // GUI C: +13 (or any engine-supplied score) appears for four seconds at round completion.
  useEffect(() => {
    setScoreVisible(Boolean(roundKey && roundScore));
    if (!roundKey || !roundScore) return;
    const timer = window.setTimeout(() => setScoreVisible(false), 4000);
    return () => clearTimeout(timer);
  }, [roundKey]);
  return <section className="smiley-layout" aria-label="Clockwise card table">
    {/* GUI D: Legend is shown once; individual avatar statistics use only numbers. */}

    <div className="smiley-board" ref={board}>
      {ordered.map((id, i) => { const s = seats.find(x => x.id === id); if (!s) return null;
        return <div className={`smiley-seat ${s.active ? "smiley-active" : ""}`} data-position={positions[i]} key={id} style={{ "--seat-color": s.color } as CSSProperties}>
          {/* GUI E: CSS face; active turn has a gold ring AND an arrow. */}
          <div className="smiley-face" aria-hidden="true">🙂</div>
          <div className="smiley-name" title={s.name}>{s.name}{s.active ? " ◀" : ""}{s.leader ? " ★" : ""}</div>
          {/* GUI F: bid (blue), tricks (gold), cumulative points (white). */}
          <div className="smiley-stats" aria-label={`${s.name}: bid ${s.bid ?? "pending"}, tricks ${s.tricks}, points ${s.points}`}><span className="smiley-bid">{s.bid ?? "?"}</span><span className="smiley-tricks">{s.tricks}</span><span>{s.points}</span></div>
          {/* GUI G: temporary round award, never calculated in this component. */}
          {scoreVisible && roundScore && <div className="smiley-award" role="status">{(roundScore[id] ?? 0) >= 0 ? "+" : ""}{roundScore[id] ?? 0}</div>}
        </div>;
      })}
      {/* GUI H: centre changes content between bidding and playing, never changes seat positions. */}
      <div className="smiley-centre">{bidding && !frozen ? <><strong>{turn}</strong><small>{bidTotal}</small></> : <>
        <div className="smiley-cards">{visiblePlays.map((p,i) => { const s = seats.find(x => x.id === p.player); const moving = flight?.key === key && i === visiblePlays.length - 1 && !frozen;
          return <div key={`${p.player}-${i}`} className={`smiley-play ${moving ? "smiley-fly" : ""} ${collect ? "smiley-collect" : ""}`} style={{ "--seat-color": s?.color ?? "#fff", "--fly-x": `${moving ? flight.x : collect?.x ?? 0}px`, "--fly-y": `${moving ? flight.y : collect?.y ?? 0}px` } as CSSProperties} aria-label={`${s?.name ?? p.player} played ${cardLabel(p.card)}`}>
            {/* GUI I: ownership band over each played card. */}
            <div className="smiley-band" /><span className="smiley-direction">{pos(p.player).toUpperCase()}</span><div className={`smiley-card ${(/[♥♦]/.test(cardLabel(p.card)) || /heart|diamond/i.test(String(p.card.suit))) ? "smiley-red" : ""}`}>{cardLabel(p.card)}</div>
          </div>;
        })}</div>{frozen ? <button className="smiley-confirm" type="button" onClick={confirmTrick}>
          {seats.find(x => x.id === frozen.winner)?.name ?? "Player"} wins · Continue ▶
        </button> : <small>{turn}</small>}</>}</div>
    </div>
  </section>;
}
