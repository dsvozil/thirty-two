import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Difficulty } from "../game";
import { MAIN_MENU_TRIBAL } from "./MenuArtwork";

type Props = {
 inMatch:boolean; round?:number; rounds?:number; turn?:string; matchOver?:boolean;
 playerCount:number; onPlayerCountChange:(n:number)=>void;
 difficulty:Difficulty; onDifficultyChange:(d:Difficulty)=>void;
 displayName:string; onDisplayNameChange:(s:string)=>void;
 llmEnabled:boolean; onLlmEnabledChange:(enabled:boolean)=>void;
 onLlmKeyChange:(key:string)=>void;
 initialFocus?:"first"|"howToPlay";
 onStart:()=>void; onPlayOnline:()=>void; onLeaveALike:()=>void;
 onResume:()=>void; onNewMatch:()=>void; onMainMenu:()=>void;
 onHelp:(opener:HTMLElement)=>void;
};
const button:CSSProperties={width:"100%",minHeight:46,padding:"10px 16px",border:"1px solid #cda356",borderRadius:12,background:"linear-gradient(180deg,#21583b,#0c3225)",color:"#fff0cc",fontWeight:850,fontSize:16,boxShadow:"inset 0 1px 0 #ffffff30,0 4px 12px #00180b66",cursor:"pointer"};
const field:CSSProperties={width:"100%",minHeight:40,borderRadius:8,border:"1px solid #c29b57",background:"#f8efd9",color:"#173a2b",padding:"6px 9px",boxSizing:"border-box"};
const label:CSSProperties={display:"grid",gap:5,fontWeight:800,fontSize:12,letterSpacing:.7,color:"#f6dfaa"};
export default function Menu({inMatch,round,rounds,turn,matchOver,playerCount,onPlayerCountChange,difficulty,onDifficultyChange,displayName,onDisplayNameChange,llmEnabled,onLlmEnabledChange,onLlmKeyChange,initialFocus,onStart,onPlayOnline,onLeaveALike,onResume,onNewMatch,onMainMenu,onHelp}:Props){
 const first=useRef<HTMLButtonElement>(null);
 const [settingsOpen,setSettingsOpen]=useState(false);
 useEffect(()=>{first.current?.focus();},[initialFocus]);
 return <main aria-label="Thirty-Two main menu" style={{minHeight:"100dvh",width:"100%",boxSizing:"border-box",display:"grid",placeItems:"center",padding:"clamp(12px,3vw,32px)",background:"radial-gradient(ellipse at center,#115037,#05261c 75%)",color:"#fff0cf",overflowY:"auto"}}>
  <div style={{width:"min(100%,560px)",display:"grid",gap:12,justifyItems:"center"}}>
   <div role="img" aria-label="Thirty-Two online by dsvozil gold tribal emblem" style={{width:"min(100%,440px)",aspectRatio:"1.12",backgroundImage:`url(${MAIN_MENU_TRIBAL})`,backgroundPosition:"center",backgroundSize:"contain",backgroundRepeat:"no-repeat",filter:"drop-shadow(0 4px 16px #0008)"}} />
   <nav aria-label="Main actions" style={{width:"min(100%,360px)",display:"grid",gap:9}}>
    <button ref={first} type="button" style={button} onClick={e=>onHelp(e.currentTarget)}>How to play</button>
    <button type="button" style={button} onClick={onPlayOnline}>Play online</button>
    <button type="button" style={button} onClick={onLeaveALike}>Leave a like</button>
   </nav>
   <section aria-label="Start match settings" style={{width:"min(100%,400px)",border:"1px solid #c39d5c",borderRadius:14,background:"#082d23dc",padding:12,boxSizing:"border-box",boxShadow:"0 5px 24px #00160e88"}}>
    <details open={settingsOpen} onToggle={e=>setSettingsOpen(e.currentTarget.open)}>
     <summary style={{cursor:"pointer",fontSize:16,fontWeight:850,padding:"7px 3px",color:"#ffe0a0"}}>Settings</summary>
     <div style={{display:"grid",gap:13,padding:"12px 2px"}}>
      <label style={label}>PLAYERS<select style={field} value={playerCount} onChange={e=>onPlayerCountChange(Number(e.target.value))}>{[2,3,4,5].map(n=><option key={n} value={n}>{n} players</option>)}</select></label>
      <label style={label}>BIDDING DIFFICULTY<select style={field} value={String(difficulty)} onChange={e=>onDifficultyChange(e.target.value as Difficulty)}><option value="expected">Expected</option><option value="random">Random</option><option value="optimal">Optimal</option></select></label>
      <div style={label}>OPPONENT<label style={{display:"flex",gap:9,alignItems:"center",fontSize:14,letterSpacing:0}}><input type="checkbox" checked={llmEnabled} onChange={e=>onLlmEnabledChange(e.target.checked)}/> AI opponent (optional)</label>{llmEnabled&&<label style={{display:"grid",gap:5,fontSize:12}}>API key<input type="password" autoComplete="off" style={field} onChange={e=>onLlmKeyChange(e.target.value)} placeholder="API key (not saved)" /></label>}</div>
      <label style={label}>YOUR NAME<input style={field} value={displayName} maxLength={40} onChange={e=>onDisplayNameChange(e.target.value)} placeholder="You" /></label>
     </div>
    </details>
    <button type="button" style={{...button,marginTop:8,background:"linear-gradient(180deg,#c69c4d,#87611f)",color:"#1e2b1c"}} onClick={inMatch?onNewMatch:onStart}>{inMatch?"Start new match":"Start match"}</button>
   </section>
   {inMatch&&<div style={{display:"grid",gap:8,width:"min(100%,400px)"}}><button type="button" style={button} onClick={onResume}>Resume match</button><button type="button" style={button} onClick={onMainMenu}>Main menu</button>{round!==undefined&&<small style={{textAlign:"center",color:"#ead6a7"}}>{matchOver?"Match finished":`Round ${round}${rounds?` of ${rounds}`:""}`}{turn?` · ${turn}`:""}</small>}</div>}
  </div>
 </main>;
}
