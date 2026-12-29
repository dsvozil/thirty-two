import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Card, PlayerId } from "../game";
import { cardLabel } from "../play/labels";
import "./OnlineSmileyTable.css";

type Play = { player: PlayerId; card: Card };
export type SmileySeat = { id: PlayerId; name: string; color: string; bid: number | null; tricks: number; points: number; active: boolean; leader: boolean };
type Props = { players: readonly PlayerId[]; viewer: PlayerId; seats: readonly SmileySeat[]; plays: readonly Play[];
  blindReveal?: Partial<Record<PlayerId, readonly Card[]>>; bidding: boolean; turn: string; bidTotal: string;
  resolvedKey: string | null; resolvedPlays: readonly Play[]; winner: PlayerId | null;
  roundKey: string | null; roundScores: Readonly<Record<PlayerId, number>> | null;
  southHand: ReactNode; canBid: boolean; bidPanel?: ReactNode };
// GUI 1: Rotate clockwise engine seat order to South. No game rule changes.
const layouts: Record<number, readonly string[]> = {
  2: ["south", "north"], 3: ["south", "northwest", "northeast"],
  4: ["south", "west", "north", "east"],
  5: ["south", "west", "northwest", "northeast", "east"],
};
export function OnlineSmileyTable({ players, viewer, seats, plays, blindReveal, bidding, turn, bidTotal, resolvedKey, resolvedPlays, winner, roundKey, roundScores, southHand, canBid, bidPanel }: Props) {
  const start = Math.max(0, players.indexOf(viewer));
  const ordered = [...players.slice(start), ...players.slice(0, start)];
  const positions = layouts[players.length] ?? layouts[5];
  const compass = (id: PlayerId) => positions[ordered.indexOf(id)] ?? "east";
  const board = useRef<HTMLDivElement>(null);
  const previous = useRef<string | null>(resolvedKey);
  const [frozen, setFrozen] = useState<{ key: string; plays: readonly Play[]; winner: PlayerId } | null>(null);
  const [collect, setCollect] = useState<Record<string, { x: number; y: number }> | null>(null);
  const [showScores, setShowScores] = useState(false);
  // GUI: centre opens an in-table bidding menu. The engine still validates bids.
  const [bidOpen, setBidOpen] = useState(false);
  useEffect(() => { if (!bidding || !canBid) setBidOpen(false); }, [bidding, canBid]);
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
    const b = board.current?.querySelector(`[data-compass="${compass(last.player)}"].smile-play`)?.getBoundingClientRect();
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
    if (a) {
      const offsets: Record<string, { x: number; y: number }> = {};
      for (const play of frozen.plays) {
        const b = board.current?.querySelector(`[data-compass="${compass(play.player)}"].smile-play`)?.getBoundingClientRect();
        if (b) offsets[String(play.player)] = { x: a.left + a.width/2 - b.left - b.width/2,
          y: a.top + a.height/2 - b.top - b.height/2 };
      }
      setCollect(offsets);
    }
    window.setTimeout(() => { setCollect(null); setFrozen(null); }, 650);
  }
  const visible = frozen?.plays ?? plays;
  return <section className="smile-wrap" aria-label="Online card table">
    {/* GUI: self-contained stylesheet fallback; prevents unstyled text-only table. */}
    <style>{`/* GUI 1: Responsive width chain. Every child can shrink without widening the page. */
.smile-wrap,.smile-board{width:100%;max-width:100%;min-width:0;box-sizing:border-box}
.smile-wrap{container-type:inline-size;color:#f1f8f1}
/* GUI 2: Green felt board, responsive to the width of its actual parent. */
.smile-board{position:relative;aspect-ratio:1.06;min-height:330px;max-height:550px;border:5px solid #a37a46;border-radius:30% / 22%;background:radial-gradient(ellipse,#28774e,#11432f);container-type:inline-size;overflow:hidden}
/* GUI 3: Compass seats selected dynamically for 2, 3, 4 or 5 players. */
.smile-seat{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;gap:2px;width:clamp(65px,22cqw,110px);font-size:11px;text-align:center}
.smile-seat[data-compass=south]{bottom:2%;left:50%;transform:translateX(-50%)}
.smile-seat[data-compass=north]{top:2%;left:50%;transform:translateX(-50%)}
.smile-seat[data-compass=west]{top:58%;left:1%}
.smile-seat[data-compass=east]{top:58%;right:1%}
.smile-seat[data-compass=northwest]{top:15%;left:1%}
.smile-seat[data-compass=northeast]{top:15%;right:1%}
/* GUI 4: Emoji avatar avoids missing CSS pseudo-face glyphs. */
.smile-avatar{display:grid;place-items:center;width:clamp(36px,10cqw,48px);height:clamp(36px,10cqw,48px);border:4px solid var(--seat-color);border-radius:50%;background:#fff1c8;font-size:clamp(22px,7cqw,32px);line-height:1}
.smile-active .smile-avatar{box-shadow:0 0 0 4px #ffe28b77,0 0 16px #ffe28b;animation:smile-pulse 1.4s infinite}
.smile-name{font-weight:750;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 2px #000}
.smile-stats{display:flex;gap:7px;background:#10291fee;padding:3px 6px;border-radius:12px;font-weight:800}
.smile-blue{color:#79ceff}.smile-gold{color:#ffd56f}
/* GUI 5: Blind reveal cards are miniature, wrap within each compass seat, and stay readable. */
.smile-reveal{display:flex;justify-content:center;flex-wrap:wrap;gap:2px;max-width:100%;max-height:90px;overflow-y:auto;padding:2px;background:#10291fbd;border-radius:5px}
.smile-mini-card{display:grid;place-items:center;min-width:22px;height:29px;padding:1px 2px;border:1px solid #222;border-radius:3px;background:#fff9ed;color:#14241b;font-size:10px;font-weight:800}
.smile-red{color:#b51e2c!important}
.smile-award{font-size:19px;font-weight:900;color:#86f0a0;text-shadow:0 2px 6px #000;animation:smile-pop .6s both}
/* GUI 6: Centre cards, owner bands and compass identifiers. */
.smile-centre{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);width:42%;max-width:220px;background:#123a2edc;border:1px dashed #a1c7a8;border-radius:12px;text-align:center;padding:8px 4px;z-index:1}
.smile-centre strong{display:block;color:#ffe28b;font-size:clamp(11px,3cqw,16px)}.smile-centre small{display:block;font-size:11px;margin-top:4px}
.smile-trick{display:flex;justify-content:center;gap:3px;flex-wrap:wrap}
.smile-play{width:clamp(23px,7cqw,40px);filter:drop-shadow(0 2px 3px #0007)}
.smile-band{height:7px;background:var(--seat-color);border:1px solid #182c23;box-shadow:0 0 0 1px #fff8}

.smile-card{display:grid;place-items:center;min-height:39px;background:#fff9ed;color:#182c23;border-radius:0 0 4px 4px;font-size:clamp(10px,3cqw,15px);font-weight:800}
/* GUI 7: Viewer confirms resolved trick; collection is decorative and does not block the engine. */
.smile-continue{display:block;width:100%;min-height:44px;margin-top:6px;border:2px solid #ffe18a;border-radius:8px;background:#205f41;color:white;font-weight:800;cursor:pointer;font-size:12px}
.smile-continue:focus-visible{outline:3px solid #fff}
.smile-fly{animation:smile-flight .5s ease-out both}.smile-collect{animation:smile-take .6s ease-in forwards}
@keyframes smile-pulse{50%{box-shadow:0 0 0 7px #ffe28b33,0 0 21px #ffe28b}}
@keyframes smile-pop{from{opacity:0;transform:translateY(12px) scale(.5)}to{opacity:1;transform:none}}
@keyframes smile-flight{from{opacity:.2;transform:translate(var(--fly-x),var(--fly-y)) scale(.45)}to{opacity:1;transform:none}}
@keyframes smile-take{to{opacity:0;transform:translate(var(--fly-x),var(--fly-y)) scale(.25)}}
/* GUI 8: South hand belongs visually to the same table, with independent horizontal scrolling. */
.online-south-hand{width:100%;min-width:0;max-width:100%;box-sizing:border-box;background:#173c2c;border:2px solid #a37a46;border-radius:14px;padding:8px;color:#eef8f0}
.online-south-cards{display:flex;gap:5px;overflow-x:auto;scrollbar-width:thin;padding:7px 2px 12px;align-items:center}
.online-south-card{flex:0 0 42px;min-height:62px;border:2px solid #ccc;border-radius:6px;background:#fff9ed;color:#192d22;font-weight:800;font-size:16px;cursor:pointer}
.online-south-card[disabled]{cursor:not-allowed;background:#d2d4cb;color:#27372c}
.online-south-card[aria-pressed=true]{box-shadow:inset 0 0 0 3px #e7aa23;transform:translateY(-4px)}
.online-south-card:focus-visible{outline:3px solid #ffe28b;outline-offset:2px}
.online-south-divider{flex:0 0 2px;align-self:stretch;background:#f0d78a}
.online-south-splitlabel{flex:0 0 auto;font-size:10px;white-space:nowrap}
.online-blind-note{text-align:center;font-style:italic;min-height:65px;display:grid;place-items:center}
.online-bid-panel{width:100%;min-width:0;background:#203f31;border:1px solid #729b7d;border-radius:10px;padding:10px;box-sizing:border-box}
.online-bid-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(44px,1fr));gap:6px}
.online-bid-choices button{min-height:44px;border-radius:8px;font-weight:800;font-size:18px}
@container(max-width:340px){.smile-seat{width:65px}.smile-centre{width:40%;padding:6px 2px}.smile-stats{gap:5px;padding:2px 4px}.smile-mini-card{min-width:20px;height:26px;font-size:9px}}
@media(prefers-reduced-motion:reduce){.smile-active .smile-avatar,.smile-award,.smile-fly,.smile-collect{animation:none!important}}

/* V7 GUI 11: one-screen layout; the board occupies available height and width. */
.smile-wrap{height:100%;min-height:0;display:flex;flex-direction:column}
.smile-board{flex:1 1 auto;height:100%;min-height:330px;max-height:none;aspect-ratio:auto;border-radius:24% / 18%}
/* V7 GUI 12: lift South smiley above the hand dock. */
.smile-seat[data-compass=south]{bottom:87px}
.smile-seat[data-compass=west],.smile-seat[data-compass=east]{top:50%}
/* V7 GUI 13: played cards occupy fixed compass-related areas. */
.smile-trick{position:absolute;inset:0;pointer-events:none;z-index:2}
.smile-play{position:absolute;transform:translate(-50%,-50%);pointer-events:none}
.smile-play[data-compass=north]{top:27%;left:50%}
.smile-play[data-compass=northwest]{top:32%;left:35%}
.smile-play[data-compass=northeast]{top:32%;left:65%}
.smile-play[data-compass=west]{top:52%;left:30%}
.smile-play[data-compass=east]{top:52%;left:70%}
.smile-play[data-compass=south]{top:66%;left:50%}
/* V7 GUI 14: centre is a single prominent action or status. */
.smile-centre{top:48%;left:50%;width:32%;max-width:180px;z-index:3;background:#123a2edc;padding:6px 3px}
.smile-main-action{width:100%;min-height:44px;border:2px solid #ffe18a;border-radius:8px;background:#205f41;color:white;font-weight:800;font-size:12px;cursor:pointer}
/* V7 GUI 15: fan-like hand on the southern felt, with dynamic overlap and no page overflow. */
.smile-south-dock{position:absolute;bottom:1%;left:5%;right:5%;height:76px;z-index:4;min-width:0;display:flex;align-items:end;justify-content:center}
.smile-south-dock .online-south-hand{border:0;background:transparent;padding:0;min-width:0}
.smile-south-dock .online-south-cards{display:flex;justify-content:center;overflow:visible;gap:0;padding:4px 2px 6px;max-width:100%}
.smile-south-dock .online-south-card{flex:1 1 0;min-width:0;max-width:45px;height:61px;margin-left:clamp(-14px,-2cqw,-4px);font-size:clamp(10px,2.7cqw,16px);position:relative;padding:0}
.smile-south-dock .online-south-card:first-child{margin-left:0}
.smile-south-dock .online-south-card[aria-pressed=true]{z-index:5;transform:translateY(-9px)}
.smile-south-dock .online-south-divider{flex:0 0 2px;margin:0 2px}
.smile-south-dock .online-south-splitlabel{display:none}
.smile-south-dock .online-blind-note{font-size:11px;min-height:44px;padding:4px;background:#143c2f;border-radius:8px}
/* V7 GUI 16: bidding menu opens over the felt, within the table's bounds. */
.smile-bid-scrim{position:absolute;inset:0;z-index:9;display:grid;place-items:center;background:#09291dc9;padding:10px;box-sizing:border-box}
.smile-bid-popover{width:min(100%,370px);max-height:90%;overflow-y:auto;overscroll-behavior:contain;background:#203f31;border:2px solid #ffe18a;border-radius:12px;padding:10px;box-sizing:border-box}
.smile-close{float:right;min-height:44px;border:1px solid #b1c9b7;border-radius:7px;background:#315e46;color:white;cursor:pointer}
.smile-bid-popover .online-bid-panel{clear:both;border:0;padding:4px}
/* V7 GUI 17: short screens may scroll the board region, never squash cards below touch size. */
@media(max-height:560px){.smile-board{min-height:330px}.smile-south-dock{height:65px}.smile-seat[data-compass=south]{bottom:74px}}

/* V7 GUI 18: card animations retain the absolute compass anchor throughout. */
@keyframes smile-flight{from{opacity:.2;transform:translate(calc(-50% + var(--fly-x)),calc(-50% + var(--fly-y))) scale(.45)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes smile-take{from{opacity:1;transform:translate(-50%,-50%) scale(1)}to{opacity:0;transform:translate(calc(-50% + var(--fly-x)),calc(-50% + var(--fly-y))) scale(.25)}}
/* V7 GUI 19: compact hand cards retain a visible clickable area. */
.smile-south-dock .online-south-card{min-width:22px}
.smile-south-dock .online-south-cards{width:100%}
`}</style>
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
      {/* GUI 7: Played cards are placed toward their owner's seat, not in a central row. */}
      <div className="smile-trick" aria-label="Played cards by seat">
        {visible.map((p,i) => { const seat = seats.find(x => x.id === p.player);
          const moving = !frozen && flight?.key === playKey && i === visible.length - 1;
          return <div key={`${p.player}-${i}`} data-compass={compass(p.player)}
            className={`smile-play ${moving ? "smile-fly" : ""} ${collect ? "smile-collect" : ""}`}
            style={{ "--seat-color": seat?.color ?? "#fff", "--fly-x": `${moving ? flight.x : collect?.[String(p.player)]?.x ?? 0}px`, "--fly-y": `${moving ? flight.y : collect?.[String(p.player)]?.y ?? 0}px` } as CSSProperties}
            aria-label={`${seat?.name ?? p.player} played ${cardLabel(p.card)}`}>
            <div className="smile-band" title={seat?.name} />
            <div className={`smile-card ${isRed(p.card) ? "smile-red" : ""}`}>{cardLabel(p.card)}</div>
          </div>;
        })}
      </div>
      {/* GUI 8: Context-sensitive centre. No compass text is shown. */}
      <div className="smile-centre">
        {frozen ? <button type="button" className="smile-continue" onClick={continueTrick}>
          {seats.find(x => x.id === frozen.winner)?.name} wins · Continue ▶</button>
        : bidding && canBid ? <button type="button" className="smile-main-action" aria-expanded={bidOpen}
            onClick={() => setBidOpen(true)}>Choose your bid</button>
        : <><strong>{turn}</strong>{bidding && <small>{bidTotal}</small>}</>}
      </div>
      {/* GUI 9: South hand is docked INSIDE the felt board; no separate scrolling panel. */}
      <div className="smile-south-dock">{southHand}</div>
      {/* GUI 10: In-table bidding popover. Scroll only the menu on exceptionally short screens. */}
      {bidding && canBid && bidOpen && <div className="smile-bid-scrim">
        <div className="smile-bid-popover" role="group" aria-label="Bid selection">
          <button type="button" className="smile-close" onClick={() => setBidOpen(false)}>Close ✕</button>
          {bidPanel}
        </div>
      </div>}
    </div>
  </section>;
}
function isRed(card: Card): boolean { return /[♥♦]/.test(cardLabel(card)) || /heart|diamond/i.test(String(card.suit)); }
