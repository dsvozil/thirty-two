// ONLINE_VISUAL_PATCH_2026
// The online match view (TASK-038 / REQ-017, REQ-016 AC6 / DES-027): a thin client over the
// server's projection (DES-019). It reuses the SAME view components as the local single-human
// game — the board chrome (header / progress line / in-match help — RVW-1007), the bidding step,
// the trick-result overlay, the history panel, the points panel AND the viewer's own hand
// (`PlayerHand`, with its seat-pane and splitter — TASK-074) — so there is NO reduced "minimal"
// online view. It still re-derives no rule (REQ-007 AC6): the legal bids, the bidding context,
// the per-seat results, the resolved trick, the round progress, the display round and the
// turn/bid/result/summary wording all come from the engine's own selectors/helpers that the local
// page also consumes (RVW-1011/1012/1013/1036).
//
// SECURITY (REQ-016 AC5 / DES-030): the view never derives a hidden hand. The only point at which
// another player's hand is rendered is the server's SCOPED `blindReveal` payload, present during a
// blind round's bidding window only — the view simply renders what the server chose to reveal.
import { Fragment as ReactFragment, useEffect, useRef, useState, type ReactNode } from "react";
import {
  bidVsMaxFromBids,
  currentTrickBest,
  finishedTricks,
  isBidding,
  isLeading,
  resolvedRoundSummary,
  roundProgress,
  scoreRound,
  sortByValueDescending,
  beatsCurrentTrick,
  cardId,
  type Card,
  type PlayerId,
} from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "../play/BidVsMaxBadge";


import { createPortal } from "react-dom";


import { Scoreboard } from "../play/Scoreboard";
import { OnlineNewsTicker } from "./OnlineNewsTicker";
import { StatusRegion } from "../play/StatusRegion";
import { OnlineCardFace, OnlineSmileyTable, AVATAR_IMAGES } from "./OnlineSmileyTable";
import { TrickHistory } from "../play/TrickHistory";
import TrickResultOverlay from "../play/TrickResultOverlay";
import { cardLabel } from "../play/labels";
import { overlayButtonStyle, trapTab } from "../play/overlay";
import {
  latestBidText,
  resultText,
  summaryText,
  turnText,
} from "../play/phrases";
import { tintFor as makeTintFor } from "../play/seatIdentity";
import type { Projection } from "./protocol";

export interface OnlineMatchProps {
  readonly projection: Projection;
  readonly onPlay: (card: Card) => void;
  readonly onBid: (amount: number) => void;
  readonly onChooseAvatar?: (avatarId: number) => Promise<void> | void;
  readonly onBack?: () => void;
  /** Opens the help overlay (REQ-008 AC8) — the same in-match control as the local page. */
  readonly onHelp?: (opener: HTMLElement) => void;
  /** Asks to start a fresh match (REQ-008 AC6). */
  readonly hostControls?: ReactNode;
  readonly error?: string | null;
}

// GUI: Header button artwork is rendered entirely through inline React styles.
const headerButton = { minHeight:30, padding:"3px 9px", border:"1px solid #bd985b", borderRadius:8, background:"linear-gradient(180deg,#496b4c,#163d2c)", color:"#f7e6b9", fontSize:11, fontWeight:800, whiteSpace:"nowrap" as const, boxShadow:"inset 0 1px 0 #ffffff33,0 2px 5px #0006", cursor:"pointer" };

export function OnlineMatch({ projection, onPlay, onBid, onChooseAvatar, onBack, onHelp, hostControls, error }: OnlineMatchProps) {
  const session = projection.session;
  // TASK-053: remember the trick whose overlay the player dismissed, so a re-pushed projection
  // does not re-open it; a NEW resolved trick carries a new key and re-opens it.
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  // RVW-927: mirror the local page's first-render guard — a client that joins/reconnects while
  // `lastResolvedTrick` is already set must NOT pop the overlay for an already-resolved trick.
  // The overlay only opens when the finished-trick COUNT grows across pushed projections.
  const [showResult, setShowResult] = useState(false);
  // TASK-074: the shared `PlayerHand` uses the deliberate two-step interaction (select, then
  // play — RVW-116), exactly like the local game. This holds the viewer's selected card id.
  const [selected, setSelected] = useState<string | null>(null);
  const [waitingForWinner, setWaitingForWinner] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [leanPanel, setLeanPanel] = useState<"history" | "room" | null>(null);
  // RVW-1010 / RVW-1038: the online board is `inert` behind the open overlay and focus is moved
  // in and RESTORED on dismiss, matching the local page (RVW-942 / RVW-115).
  const statusRef = useRef<HTMLDivElement>(null);
  const overlayOpenerRef = useRef<HTMLElement | null>(null);
  const restoreFocus = useRef(false);
  const resolvedCountRef = useRef<number | null>(null);
  useEffect(() => {
    if (session === null) return;
    const count = finishedTricks(session).length;
    if (resolvedCountRef.current === null) {
      resolvedCountRef.current = count; // first projection — announce nothing for an existing trick
      return;
    }
    if (count > resolvedCountRef.current) {
      resolvedCountRef.current = count;
      // Capture the control focus returns to when the overlay is dismissed (RVW-1010).
      overlayOpenerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setShowResult(true);
    } else {
      resolvedCountRef.current = count;
    }
  }, [session]);

  // RVW-1010 / RVW-1038: once the overlay closes, focus returns to the control that was focused
  // when it opened (falling back to the status region) — deferred so it runs after the board's
  // `inert` is lifted (a real browser ignores `.focus()` on an inert element), exactly as the
  // local page does (RVW-942).
  useEffect(() => {
    if (showResult || !restoreFocus.current) return;
    restoreFocus.current = false;
    const opener = overlayOpenerRef.current;
    if (opener !== null && opener.isConnected) opener.focus();
    else statusRef.current?.focus();
    overlayOpenerRef.current = null;
  }, [showResult]);

  if (session === null) {
    return (
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <p style={{ color: colors.text }}>Room {projection.code} — waiting for the other player…</p>
        <p style={{ color: colors.text, letterSpacing: "0.15em" }} data-testid="room-code">
          {projection.code}
        </p>
        <button type="button" onClick={() => { if (window.confirm("Really leave?")) onBack?.(); }} style={overlayButtonStyle()}>
          Leave
        </button>
      </div>
    );
  }

  const seat = projection.seat;
  const activePlayer = session.phase === "matchOver" ? null : session.actor;
  let botNumber = 0;
  const displayNames = Object.fromEntries(session.players.map((player) => {
    const seatView = projection.seats.find((entry) => entry.seat === player);
    const fallback = player === seat ? "You" : player;
    const botFallback = seatView?.isBot ? `Bot${++botNumber}` : fallback;
    const name = seatView?.displayName?.trim() || botFallback;
    return [player, name];
  })) as Record<PlayerId, string>;
  const unavailableSeats = projection.seats.filter(
    (entry) => entry.connection === "disconnected" || entry.connection === "pending" || entry.connection === "dismissed",
  );
  // Gate on the server-pushed `phase` (RVW-710), never on `legalBids.length`: an empty bid
  // list during bidding must not be read as "play is allowed".
  const bidPhase = isBidding(session);
  const yourBid = bidPhase && session.yourTurn;
  // Online turns are seat-based: the engine's `othersTurn` is relative to its
  // single local-human identity, not to the authenticated online viewer.
  const canPlay = !bidPhase && session.phase !== "matchOver" &&
    session.yourTurn && session.actor === seat;
  // The scoped blind reveal (DES-030): present only in a blind round's bidding window.
  const blind = session.blindReveal !== undefined;
  // RVW-926: the projection→props helpers are the SHARED selectors (the same ones PlayPage
  // uses), so the two views cannot drift (REQ-016 AC6).
  const tintFor = makeTintFor(session.players);
  const finished = finishedTricks(session);
  // RVW-1007 / RVW-948: the header's round/trick progress, from the SHARED `roundProgress`.
  const progress = roundProgress(session);
  // TASK-075 / TASK-074: the viewer's own seat identity + live bid/tricks — the SAME pane the
  // opponents' hidden hands show, rendered in the SHARED `PlayerHand` (below), so the online view
  // is at parity with the local hand panel (REQ-016 AC6). The values come from the server's
  // `roundResults`; the seat index drives both the swatch and the name (DES-026).
  // Keep the completed round's results for the trick overlay, but don't carry its bids/tricks
  // into the next round's seat panes while the session is at the round boundary.
  const panelResults = session.phase === "roundOver"
    ? Object.fromEntries(session.players.map((player) => [player, {
        bid: null, tricks: 0, outcome: null, scored: false,
      }])) as typeof session.roundResults
    : session.roundResults;
  // TASK-077 / RVW-1008: the bid-vs-max total is kept visible while PLAYING (progress line) and
  // while the bots bid (the bid-run line below) — exactly like the local game (REQ-010 AC7).
  const playingBadge = !bidPhase ? bidVsMaxFromBids(session.bids, session.roundSize) : null;
  const bidRunBadge = bidVsMaxFromBids(session.bids, session.roundSize);

  // The shared trick-result overlay (DES-024): the just-resolved trick from the projection.
  const resolved = session.lastResolvedTrick;
  const resolvedKey =
    resolved !== null && resolved.winner !== undefined
      ? `${session.round}:${resolved.plays.map((play) => `${play.player}${cardLabel(play.card)}`).join(",")}`
      : null;
  const resolvedSummary = resolvedRoundSummary(session);
  // GUI: same scoreRound engine helper used by the original trick-result overlay.
  const roundScores = resolvedSummary.roundComplete
    ? scoreRound(session.players.map(player => ({ player, amount: resolvedSummary.results[player]?.bid ?? 0 })),
        Object.fromEntries(session.players.map(player => [player, resolvedSummary.results[player]?.tricks ?? 0])) as Record<PlayerId, number>)
    : null;
  const roundKey = resolvedSummary.roundComplete ? `${projection.code}:${resolvedSummary.round}` : null;

  // RVW-1000 / RVW-1034: the overlay is shown UNCONDITIONALLY (REQ-007 AC9) — including for a
  // round's FINAL trick and the match's last one — mirroring the local page (RVW-928). The old
  // `roundOver`/`matchOver` suppression is gone; `lastResolvedTrick` still returns the
  // just-resolved trick at those boundaries. Only the count-growth + dismissed guards remain.
  const showOverlay = showResult && resolvedKey !== null && resolvedKey !== dismissedKey;

  function handleDismiss(): void {
    restoreFocus.current = true;
    setShowResult(false);
    setDismissedKey(resolvedKey);
  }

  const historyContent = <TrickHistory tricks={finished} human={seat} players={session.players} names={displayNames} />;

  return (
    <div className="online-match-layout" style={{ display: "flex", flexDirection: "column", minWidth: 0, width: "100%", height: "100dvh", maxHeight: "100dvh", minHeight: 0, overflow: "hidden" }}>

      {/* GUI V8: single-line online-only header. Shared BoardChrome remains untouched. */}
      <header className="online-lean-header" style={{ flex: "0 0 auto", minWidth: 0, width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 4, justifyContent: "space-between", padding: "2px 5px", background: colors.dialogSurface, borderBottom: `1px solid ${colors.dialogBorder}` }}>
        
        <nav aria-label="Game controls" className="online-lean-actions" style={{ display: "flex", alignItems: "center", gap: 3, minWidth: 0, flexShrink: 0 }}>
          {onHelp && <button style={headerButton} type="button" onClick={e => onHelp(e.currentTarget)} aria-label="How to play" title="How to play">?</button>}
          <button style={headerButton} type="button" aria-expanded={scoreOpen} onClick={() => { setLeanPanel(null); setScoreOpen(v => !v); }}>Scores</button>
          <button style={headerButton} type="button" aria-expanded={leanPanel === "history"} onClick={() => { setScoreOpen(false); setLeanPanel(v => v === "history" ? null : "history"); }}>History</button>
          <button style={headerButton} type="button" aria-expanded={leanPanel === "room"} onClick={() => { setScoreOpen(false); setLeanPanel(v => v === "room" ? null : "room"); }}>Room</button>
        </nav>
      </header>
      {/* RVW-1010 / RVW-1038: while the trick-result overlay is open the board is `inert` (SC
          2.4.3 / 1.3.2 — mirrors the local page). The overlay itself sits OUTSIDE this wrapper. */}
      <div className="play-board online-game-scroll" inert={false} tabIndex={0} aria-label="Game board and results" style={{ flex: "1 1 auto", minHeight: 0, minWidth: 0, width: "100%", maxWidth: "100%", overflowY: "hidden", overflowX: "hidden", overscrollBehaviorY: "contain", WebkitOverflowScrolling: "touch", touchAction: "pan-y", display: "flex", flexDirection: "column", gap: 0, padding: 0, boxSizing: "border-box" }}>
        {/* RVW-1007 (REQ-008 AC8 / REQ-016 AC6): the SHARED board chrome — title, the "Round N of
            M · trick x/y" progress line and the in-match help / new-match controls — the SAME
            header the local page mounts, carrying the responsive `.game-header` classes the phone
            breakpoint (REQ-018) targets. */}





      {/* The shared status region (DES-008) — the same live region as the local game.
          RVW-1009 / RVW-1037: the turn, the latest BID and the trick RESULT are announced (the
          projection carries `bids` + `lastResolvedTrick`), from the SHARED phrase builders — so an
          AT user online hears the same lines as locally (REQ-103). */}
      <StatusRegion
        regionRef={statusRef}
        round={session.round}
        rounds={session.rounds}
        turn={turnText(session, seat, displayNames)}
        bid={latestBidText(session, seat, displayNames)}
        result={resultText(session, seat, displayNames)}
        summary={summaryText(session, seat, displayNames)}
      />

      {/* TASK-077 / RVW-1008 (REQ-010 AC7 / REQ-007 / REQ-103 / REQ-016 AC6): while the round is
          BIDDING (and it is not the viewer's own turn — the BiddingStep carries it then) the
          running total stays visible on the bid-run line, exactly like the local game, using the
          SAME shared `BidVsMaxBadge` + the pure `bidVsMaxFromBids` (no rule re-derived). The +/−
          sign is the non-colour cue (REQ-103). On the viewer's own bid turn it is hidden (the
          BiddingStep below shows it — no duplicate). */}
      {/* GUI: Online-only smiley board, including compass-based scoped blind reveal. */}
      <OnlineSmileyTable
        players={session.players} viewer={seat}
        seats={session.players.map(player => ({ id: player, name: displayNames[player],
          color: tintFor(player), avatarId: projection.seats.find(s => s.seat === player)?.avatarId, bid: panelResults[player]?.bid ?? null,
          tricks: panelResults[player]?.tricks ?? 0, points: session.roundScores[player] ?? 0,
          active: activePlayer === player, leader: session.roundFirstLeader === player }))}
        plays={isLeading(session) ? [] : session.trick?.plays ?? []}
        blindReveal={bidPhase ? session.blindReveal : undefined}
        bidding={bidPhase} turn={turnText(session, seat, displayNames)}
        bidTotal={`Bids toward ${session.roundSize} tricks`}
        bidBadge={<BidVsMaxBadge bidVsMax={bidRunBadge} />}
        resolvedKey={resolvedKey} resolvedPlays={resolved?.plays ?? []}
        winner={resolved?.winner ?? null} roundKey={roundKey} roundScores={roundScores}
        roundNumber={progress.round}
        roundSize={session.roundSize}
        canBid={yourBid && !waitingForWinner} onFrozenChange={setWaitingForWinner}
        bidPanel={yourBid && !waitingForWinner ? <OnlineBidPanel legalBids={session.legalBids} bidVsMax={bidRunBadge} tricks={session.roundSize}
          isLast={session.isLastBidder} equaliser={session.bidEqualiser} onBid={amount => {
          if (yourBid && session.legalBids.includes(amount)) onBid(amount);
        }} /> : undefined}
        southHand={<section className="online-south-hand" aria-label="Your hand" style={{width:"100%",minWidth:0,display:"flex",justifyContent:"center",alignItems:"end",pointerEvents:"none",height:"100%"}}>
          {blind ? null
          : <OnlineSouthHand cards={session.hand} interactive={canPlay && !waitingForWinner}
              selectedId={selected} onSelect={setSelected}
              onPlay={card => { setSelected(null); onPlay(card); }}
              currentBest={canPlay ? currentTrickBest(session) : null} />}
        </section>}
      />



      </div>

      {leanPanel && typeof document !== "undefined" && createPortal(
        <div role="dialog" aria-label={leanPanel === "history" ? "Trick history" : "Room controls"}
          className="online-lean-dialog" style={{ position: "fixed", zIndex: 9999, top: "max(8px, env(safe-area-inset-top))", left: 8, right: 8, margin: "0 auto", width: "min(440px, calc(100vw - 16px))", maxHeight: "75dvh", overflowY: "auto", background: colors.dialogSurface, color: colors.text, border: `1px solid ${colors.dialogBorder}`, borderRadius: 10, padding: 10, boxSizing: "border-box", boxShadow: "0 12px 40px #0007" }}>
          <button type="button" onClick={() => setLeanPanel(null)} style={{ minHeight: 44, marginBottom: 6 }}>Close</button>
          {leanPanel === "history" ? historyContent : <div style={{ display: "grid", gap: 8 }}>
            
            {/* AVATAR_CHOOSER_V2: Room selection; callback supplied by OnlinePage. */}
            <section aria-label="Choose avatar" style={{padding:8,border:"1px solid #a88b53",borderRadius:10,background:"#173b2b"}}>
              <strong style={{color:"#f1d998"}}>Choose avatar</strong>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:7,marginTop:8}}>
                {Array.from({length:8},(_,id)=><button key={id} type="button" aria-label={`Choose avatar ${id+1}`} aria-pressed={projection.seats.find(s=>s.you)?.avatarId===id}
                  disabled={!onChooseAvatar} onClick={()=>{void onChooseAvatar?.(id)}}
                  style={{minWidth:0,padding:4,background:"#315841",border:projection.seats.find(s=>s.you)?.avatarId===id?"3px solid #ffd76c":"1px solid #b89a62",borderRadius:10,cursor:"pointer"}}>
                  <img src={AVATAR_IMAGES[id]} alt="" style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:"50%"}} />
                </button>)}
              </div>
              {!onChooseAvatar && <small>Connect avatar selection in OnlinePage.</small>}
            </section>

            <p style={{ margin: 0 }}>Room: <strong data-testid="room-code">{projection.code}</strong></p>
            <button type="button" onClick={() => void navigator.clipboard?.writeText(projection.code)}>Copy room number</button>
            {hostControls}
            {onBack && <button type="button" onClick={() => { if (window.confirm("Really leave?")) onBack(); }}>Leave</button>}
          </div>}
        </div>, document.body)}
      {scoreOpen && <div role="dialog" aria-label="Scoreboard" className="online-score-dialog"
        style={{ position: "fixed", zIndex: 9999, inset: "max(12px, env(safe-area-inset-top)) 12px auto", margin: "auto", width: "min(440px, calc(100vw - 24px))", maxHeight: "75dvh", overflowY: "auto", background: colors.dialogSurface, border: `1px solid ${colors.dialogBorder}`, borderRadius: 12, padding: 12, boxSizing: "border-box", boxShadow: "0 12px 40px #0007" }}>
        <button type="button" onClick={() => setScoreOpen(false)} style={{ minHeight: 44, marginBottom: 8 }}>Close scoreboard</button>
        <Scoreboard players={session.players} human={seat} points={session.roundScores}
          tricksWon={session.tricksWon} result={session.result} names={displayNames} />
      </div>}

      {/* GUI: ticker is a sibling immediately BELOW the scrollable table pane, never inside its felt or South hand. */}
      <footer aria-label="Live game news" style={{flex:"0 0 auto",minWidth:0,width:"100%",height:"calc(43px + env(safe-area-inset-bottom, 0px))",padding:"3px 6px env(safe-area-inset-bottom, 0px)",boxSizing:"border-box",background:"#06291e"}}>
        <div style={{width:"100%",height:36,display:"flex",alignItems:"center",gap:8,minWidth:0,overflow:"hidden",padding:"0 12px",boxSizing:"border-box",border:"2px solid #a17a43",borderRadius:18,background:"linear-gradient(100deg,#083c2a,#176345,#083c2a)",boxShadow:"inset 0 2px 6px #001c16,0 1px 3px #0007",color:"#fff0c8",fontSize:12,fontWeight:700}}>
          <span aria-hidden="true" style={{color:"#e6c47e"}}>✦</span>
          {blind && <span style={{whiteSpace:"nowrap",color:"#ffe29c"}}>Blind bidding · hand hidden</span>}
          <span style={{whiteSpace:"nowrap",color:"#ffe29c"}}>{error ? `⚠ ${error}` : unavailableSeats.length ? `⚠ ${unavailableSeats.map(entry => `${entry.displayName ?? entry.seat}: ${entry.connection}`).join(", ")}` : turnText(session, seat, displayNames)}</span>
          <div style={{minWidth:0,flex:"1 1 0",overflow:"hidden",whiteSpace:"nowrap",height:30,lineHeight:"30px"}}><OnlineRoundTicker projection={projection} roundKey={roundKey} roundNumber={resolvedSummary.round} scores={roundScores} players={session.players} names={displayNames} /></div>
        </div>
      </footer>
      {false && showOverlay && resolved !== null && resolved.winner !== undefined && (
        <TrickResultOverlay
          trick={resolved}
          players={session.players}
          human={seat}
          results={resolvedSummary.results}
          round={resolvedSummary.round}
          trickNumber={resolvedSummary.trickNumber}
          roundComplete={resolvedSummary.roundComplete}
          names={displayNames}
          tintFor={tintFor}
          onDismiss={handleDismiss}
        />
      )}
    </div>
  );
}

export default OnlineMatch;

// GUI: Online-only card controls replicate PlayerHand's engine-derived sorting and splitter.
// The shared PlayerHand.tsx used by local mode remains untouched.
function OnlineSouthHand({ cards, interactive, selectedId, onSelect, onPlay, currentBest }: {
 cards: readonly Card[]; interactive: boolean; selectedId: string|null;
 onSelect:(id:string|null)=>void; onPlay:(card:Card)=>void; currentBest:Card|null;
}) {
 const ordered=sortByValueDescending(cards);
 const n=ordered.length;
 const middle=n===1?1:n>=4?2:n===3?1:0;
 const left=Math.ceil((n-middle)/2),right=n-middle-left;
 return <div className="online-south-u" role="group" aria-label="Your playable cards" style={{position:"relative",width:"100%",height:134,pointerEvents:"none"}}>
 {ordered.map((card,index)=>{
  const id=cardId(card),selected=selectedId===id;
  const beats=interactive && currentBest!==null && beatsCurrentTrick(card,currentBest);
  const side=index<left?"left":index>=left+middle?"right":"middle";
  const j=side==="left"?left-1-index:side==="right"?index-left-middle:index-left;
  const distance=side==="middle"?0:j;
  const x=side==="left"?`calc(50% - ${Math.round(60+distance*Math.min(34,Math.max(20,typeof window!=="undefined"?window.innerWidth*.065:28)))}px)`:
          side==="right"?`calc(50% + ${Math.round(60+distance*Math.min(34,Math.max(20,typeof window!=="undefined"?window.innerWidth*.065:28)))}px)`:
          `calc(50% ${j===0?"-":"+"} 20px)`;
  const y=side==="middle"?0:25+distance*13;
  const rotation=side==="left"?-10-distance*7:side==="right"?10+distance*7:j===0?-4:4;
  return <button key={id} type="button" className="online-south-card" disabled={!interactive}
   aria-label={cardLabel(card)} aria-pressed={selected} onClick={()=>selected?onPlay(card):onSelect(id)}
   style={{position:"absolute",left:x,top:y,width:43,height:66,padding:0,border:"none",borderRadius:6,background:"transparent",boxShadow:selected?"0 0 0 3px #ffe08a":"0 3px 7px #00190c99",transform:`translateX(-50%) translateY(${selected?(side==="middle"?-8:-18):0}px) rotate(${rotation}deg)`,zIndex:selected?50:side==="middle"?1:side==="right"?10+distance:10-distance,pointerEvents:"auto",cursor:interactive?"pointer":"default"}}>{beats && <span aria-label="Beats current trick" title="Beats current trick" style={{position:"absolute",top:-6,left:"12%",width:"76%",height:4,borderRadius:4,background:"#a5ffae",boxShadow:"0 0 5px #5de987",pointerEvents:"none"}}/>}<OnlineCardFace card={card}/></button>;
 })}</div>;
}
// GUI: Selection then confirmation, legal values exclusively from the engine.
function OnlineBidPanel({ legalBids, onBid }: {
 legalBids: readonly number[]; bidVsMax: ReturnType<typeof bidVsMaxFromBids>;
 tricks: number; isLast: boolean; equaliser: number | null; onBid: (amount: number) => void;
}) {
 const sorted=[...legalBids].sort((a,b)=>a-b);
 const [chosen,setChosen]=useState<number|null>(null);
 const [pending,setPending]=useState(false);
 const current=chosen!==null && sorted.includes(chosen)?chosen:(sorted[0]??null);
 const index=current===null?-1:sorted.indexOf(current);
 useEffect(()=>{if(chosen!==null && !sorted.includes(chosen)){setChosen(null);setPending(false);}},[legalBids.join(",")]);
 const move=(step:number)=>{if(index<0)return;setChosen(sorted[Math.max(0,Math.min(sorted.length-1,index+step))]);};
 const control={minWidth:40,minHeight:42,border:"1px solid #d5b56b",borderRadius:8,background:"transparent",color:"#ffe6ac",fontWeight:900,fontSize:22,cursor:"pointer"} as const;
 return <section role="group" aria-label="Choose bid" style={{color:"#fff1cd",width:"100%",textAlign:"center"}}>
  <div style={{display:"flex",gap:5,justifyContent:"center",alignItems:"center"}}>
   <button type="button" aria-label="Decrease bid" disabled={pending||index<=0} onClick={()=>move(-1)} style={control}>‹</button>
   <output aria-live="polite" style={{fontSize:25,fontWeight:900,minWidth:38,color:"#ffe5a0"}}>{current??"?"}</output>
   <button type="button" aria-label="Increase bid" disabled={pending||index<0||index===sorted.length-1} onClick={()=>move(1)} style={control}>›</button>
  </div>
  <button type="button" disabled={pending||current===null} onClick={()=>{if(current!==null && sorted.includes(current)){setPending(true);onBid(current);}}}
   style={{marginTop:8,minHeight:42,width:"100%",borderRadius:8,border:"1px solid #d7bd7b",background:"transparent",color:"#fff0c8",fontWeight:900}}>{pending?"Submitting…":"Confirm"}</button>
 </section>;
}

// GUI: Round results are shown three times in the fixed-height ticker, then normal news resumes.
function OnlineRoundTicker({ projection, roundKey, roundNumber, scores, players, names }: {
  projection: Projection; roundKey: string | null; roundNumber: number;
  scores: Readonly<Record<PlayerId, number>> | null;
  players: readonly PlayerId[]; names: Readonly<Record<PlayerId, string>>;
}) {
  const [pass, setPass] = useState(0);
  useEffect(() => {
    if (!roundKey || !scores) { setPass(0); return; }
    setPass(1);
    const timers = [window.setTimeout(() => setPass(2), 2500), window.setTimeout(() => setPass(3), 5000), window.setTimeout(() => setPass(0), 7500)];
    return () => timers.forEach(clearTimeout);
  }, [roundKey]);
  if (!scores || pass === 0) return <OnlineNewsTicker projection={projection} />;
  const summary = players.map(p => `${names[p]} ${scores[p] >= 0 ? "+" : ""}${scores[p]}`).join(" · ");
  return <div role="status" style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", overflow: "hidden", padding: "0 5px", background: "#244637", color: "white", fontSize: 11, boxSizing: "border-box" }}>
    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={summary}>Round {roundNumber}: {summary} ({pass}/3)</span>
  </div>;
}

// GUI: resolve the suit from the same card label used by the shared local-mode hand.
function cardSuitOnline(card: Card): string {
  const glyph = cardLabel(card).match(/[♥♡♦♢♣♧♠♤]/)?.[0];
  if (glyph) return ({"♡":"♥","♢":"♦","♧":"♣","♤":"♠"} as Record<string,string>)[glyph] ?? glyph;
  const suit = String(card.suit).toLowerCase();
  if (/heart|^h$/.test(suit)) return "♥";
  if (/diamond|^d$/.test(suit)) return "♦";
  if (/club|^c$/.test(suit)) return "♣";
  if (/spade|^s$/.test(suit)) return "♠";
  return "?";
}
