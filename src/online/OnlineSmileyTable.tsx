import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Card, PlayerId } from "../game";
import { cardLabel } from "../play/labels";
import "./OnlineSmileyTable.css";

type Play = { player: PlayerId; card: Card };
export type SmileySeat = { id: PlayerId; name: string; color: string; bid: number | null; tricks: number; points: number; active: boolean; leader: boolean };
type Props = { players: readonly PlayerId[]; viewer: PlayerId; seats: readonly SmileySeat[]; plays: readonly Play[];
  blindReveal?: Partial<Record<PlayerId, readonly Card[]>>; bidding: boolean; turn: string; bidTotal: string;
  resolvedKey: string | null; resolvedPlays: readonly Play[]; winner: PlayerId | null;
  roundKey: string | null; roundScores: Readonly<Record<PlayerId, number>> | null };
// GUI 1: Rotate clockwise engine seat order to South. No game rule changes.
const layouts: Record<number, readonly string[]> = {
  2: ["south", "north"], 3: ["south", "northwest", "northeast"],
  4: ["south", "west", "north", "east"],
  5: ["south", "west", "northwest", "northeast", "east"],
};
export function OnlineSmileyTable({ players, viewer, seats, plays, blindReveal, bidding, turn, bidTotal, resolvedKey, resolvedPlays, winner, roundKey, roundScores }: Props) {
  const start = Math.max(0, players.indexOf(viewer));
  const ordered = [...players.slice(start), ...players.slice(0, start)];
  const positions = layouts[players.length] ?? layouts[5];
  const compass = (id: PlayerId) => positions[ordered.indexOf(id)] ?? "east";
  const board = useRef<HTMLDivElement>(null);
  const previous = useRef<string | null>(resolvedKey);
  const [frozen, setFrozen] = useState<{ key: string; plays: readonly Play[]; winner: PlayerId } | null>(null);
  const [collect, setCollect] = useState<{ x: number; y: number } | null>(null);
  const [showScores, setShowScores] = useState(false);
  const [flight, setFlight] = useState<{ key: string; x: number; y: number } | null>(null);
  const previousPlays = useRef<string | null>(null);
  const playKey = plays.map(p => `${p.player}:${cardLabel(p.card)}`).join("|");
  // GUI 2: A server-projected completed trick is held until the viewer clicks Continue.
  // This is only a UI freeze; it cannot pause the engine or recover skipped server events.
  useEffect(() => {
    if (!resolvedKey || !winner || !resolvedPlays.length || previous.current === resolvedKey) return;
    previous.current = resolvedKey;
    setFrozen({ key: resolvedKey, plays: [...resolvedPlays], winner });
  }, [resolvedKey, winner]);
  // GUI 3: Animate newly pushed individual plays. Existing plays on join are not replayed.
  useEffect(() => {
    if (previousPlays.current === null) { previousPlays.current = playKey; return; }
    const old = previousPlays.current; previousPlays.current = playKey;
    if (!playKey || playKey === old || (old && !playKey.startsWith(old))) return;
    const last = plays[plays.length - 1];
    const a = board.current?.querySelector(`[data-compass="${compass(last.player)}"] .smile-avatar`)?.getBoundingClientRect();
    const b = board.current?.querySelector(".smile-trick")?.getBoundingClientRect();
    if (!a || !b) return;
    setFlight({ key: playKey, x: a.left + a.width/2 - b.left - b.width/2, y: a.top + a.height/2 - b.top - b.height/2 });
    const timer = window.setTimeout(() => setFlight(null), 500);
    return () => clearTimeout(timer);
  }, [playKey]);
  // GUI 4: Engine-computed round scores appear temporarily below each smiley.
  useEffect(() => { setShowScores(Boolean(roundKey && roundScores));
    if (!roundKey || !roundScores) return;
    const timer = window.setTimeout(() => setShowScores(false), 4000);
    return () => clearTimeout(timer);
  }, [roundKey]);
  function continueTrick() {
    if (!frozen) return;
    const a = board.current?.querySelector(`[data-compass="${compass(frozen.winner)}"] .smile-avatar`)?.getBoundingClientRect();
    const b = board.current?.querySelector(".smile-trick")?.getBoundingClientRect();
    if (a && b) setCollect({ x: a.left + a.width/2 - b.left - b.width/2, y: a.top + a.height/2 - b.top - b.height/2 });
    window.setTimeout(() => { setCollect(null); setFrozen(null); }, 650);
  }
  const visible = frozen?.plays ?? plays;
  return <section className="smile-wrap" aria-label="Online card table">
    <div className="smile-board" ref={board}>
      {ordered.map((id,i) => { const s = seats.find(x => x.id === id); if (!s) return null;
        const revealed = id === viewer ? undefined : blindReveal?.[id];
        return <div className={`smile-seat ${s.active ? "smile-active" : ""}`} key={id} data-compass={positions[i]} style={{ "--seat-color": s.color } as CSSProperties}>
          {/* GUI 5: Face avatar, player name, compact bid/tricks/points. */}
          <div className="smile-avatar" aria-hidden="true">🙂</div>
          <div className="smile-name" title={s.name}>{s.name}{s.active ? " ◀" : ""}{s.leader ? " ★" : ""}</div>
          <div className="smile-stats" aria-label={`${s.name}: bid ${s.bid ?? "pending"}, tricks ${s.tricks}, points ${s.points}`}>
            <span className="smile-blue">{s.bid ?? "?"}</span><span className="smile-gold">{s.tricks}</span><span>{s.points}</span>
          </div>
          {/* GUI 6: Blind-revealed opponent cards stay at THAT opponent's compass position.
              No fallback hand is inferred: only server-provided cards are rendered. */}
          {revealed && <div className="smile-reveal" aria-label={`${s.name} revealed cards`}>
            {revealed.map((card,j) => <span className={`smile-mini-card ${isRed(card) ? "smile-red" : ""}`} key={j}>{cardLabel(card)}</span>)}
          </div>}
          {showScores && roundScores && <div className="smile-award" role="status">{(roundScores[id] ?? 0) >= 0 ? "+" : ""}{roundScores[id] ?? 0}</div>}
        </div>;
      })}
      {/* GUI 7: Centre cards carry compass labels and high-contrast ownership bands. */}
      <div className="smile-centre">{bidding && !frozen ? <><strong>{turn}</strong><small>{bidTotal}</small></> : <>
        <div className="smile-trick">{visible.map((p,i) => { const s = seats.find(x => x.id === p.player);
          const moving = !frozen && flight?.key === playKey && i === visible.length-1;
          return <div key={`${p.player}-${i}`} className={`smile-play ${moving ? "smile-fly" : ""} ${collect ? "smile-collect" : ""}`}
            style={{ "--seat-color": s?.color ?? "#fff", "--fly-x": `${moving ? flight.x : collect?.x ?? 0}px`, "--fly-y": `${moving ? flight.y : collect?.y ?? 0}px` } as CSSProperties}>
            <div className="smile-band" title={s?.name} /><span className="smile-direction">{compass(p.player).toUpperCase()}</span>
            <div className={`smile-card ${isRed(p.card) ? "smile-red" : ""}`}>{cardLabel(p.card)}</div>
          </div>;
        })}</div>
        {frozen ? <button type="button" className="smile-continue" onClick={continueTrick}>{seats.find(s => s.id === frozen.winner)?.name} wins · Continue ▶</button> : <small>{turn}</small>}
      </>}</div>
    </div>
  </section>;
}
function isRed(card: Card): boolean { return /[♥♦]/.test(cardLabel(card)) || /heart|diamond/i.test(String(card.suit)); }
