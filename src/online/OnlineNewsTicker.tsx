import { useEffect, useRef, useState } from "react";
import { isBidding, type PlayerId } from "../game";
import { cardLabel } from "../play/labels";
import type { Projection } from "./protocol";
import { defaultSeatName } from "./seatNames";

const CREDIT = "32-inspired by Neanderthaler by dsvozil";
const MACH_QA = "Q&A: Who is a dimensionless quantity in fluid dynamics representing the ratio of flow velocity past a boundary to the local speed of sound named after: Mach!";
type News = { id: number; text: string };

/** One-line, projection-driven match news. No game rules are recomputed. */
export function OnlineNewsTicker({ projection }: { readonly projection: Projection }) {
  const [items, setItems] = useState<News[]>([]);
  const [index, setIndex] = useState(0);
  const previous = useRef<Projection | null>(null);
  const nextId = useRef(0);
  const eventCount = useRef(0);
  const current = projection.session;
  useEffect(() => {
    const prior = previous.current;
    previous.current = projection;
    if (!current) return;
    const names = Object.fromEntries(current.players.map((player, i) => [
      player, projection.seats.find(s => s.seat === player)?.displayName?.trim() || defaultSeatName(i),
    ])) as Record<PlayerId, string>;
    const name = (player: PlayerId) => names[player] ?? player;
    const messages: string[] = [];
    const old = prior?.session;
    if (!old) {
      if (current.actor) messages.push(isBidding(current) ? `${name(current.actor)} bids next` : `${name(current.actor)} to play`);
    } else {
      // Round progress is already in the fixed header, so do not repeat it here.
      // A new round resets the bids and trick plays; compare only within one round.
      if (current.round === old.round) {
        const leftIndex = (current.players.indexOf(projection.seat) + 1) % current.players.length;
        const leftPlayer = current.players[leftIndex];
        for (const bid of current.bids.slice(old.bids.length)) {
          messages.push(`${name(bid.player)} bids ${bid.amount}`);
          if (bid.player === leftPlayer) messages.push(`Player on your left (${name(bid.player)}) bids ${bid.amount} tricks`);
        }
        const oldPlays = old.trick?.plays.length ?? 0;
        for (const play of (current.trick?.plays ?? []).slice(oldPlays)) messages.push(`${name(play.player)} plays ${cardLabel(play.card)}`);
      }
      const oldTrick = old.lastResolvedTrick;
      const trick = current.lastResolvedTrick;
      const signature = (t: typeof trick) => t?.plays.map(p => `${p.player}:${cardLabel(p.card)}`).join("|") ?? "";
      if (trick?.winner && signature(trick) !== signature(oldTrick)) messages.push(`${name(trick.winner)} wins the trick`);
      if (current.round !== old.round || current.bids.length !== old.bids.length) {
        const total = current.bids.reduce((sum, bid) => sum + bid.amount, 0);
        if (current.bids.length) messages.push(`Total bids ${total} · ${current.roundSize} cards available`);
      }
      if (current.actor && (current.actor !== old.actor || isBidding(current) !== isBidding(old))) {
        messages.push(isBidding(current) ? `${name(current.actor)} bids next` : `${name(current.actor)} to play next`);
      }
      for (const player of current.players) {
        const delta = (current.roundScores[player] ?? 0) - (old.roundScores[player] ?? 0);
        if (delta !== 0) messages.push(`${name(player)} ${delta > 0 ? "gains" : "loses"} ${Math.abs(delta)} points`);
      }
      for (const seat of projection.seats) {
        const before = prior?.seats.find(s => s.seatId === seat.seatId);
        if (before && before.connection !== seat.connection && (seat.connection === "disconnected" || seat.connection === "connected")) {
          messages.push(`${name(seat.seat)} ${seat.connection}`);
        }
      }
      if (current.result && !old.result) messages.push("Match complete · final scores available");
    }
    if (!messages.length) return;
    const additions: News[] = [];
    for (const text of messages) {
      additions.push({ id: nextId.current++, text });
      eventCount.current++;
      if (eventCount.current % 3 === 0) additions.push({ id: nextId.current++, text: CREDIT });
      if (eventCount.current % 5 === 0) additions.push({ id: nextId.current++, text: MACH_QA });
    }
    setItems(existing => [...existing, ...additions].slice(-30));
  }, [projection, current]);
  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % items.length), 5000);
    return () => window.clearInterval(timer);
  }, [items.length]);
  const message = items[index % Math.max(1, items.length)]?.text ?? "Waiting for the next move…";
  return (
    <section aria-label="Match news" className="online-news-ticker"
      style={{ position: "relative", display: "block", flex: "none", height: 44,
        minHeight: 44, maxHeight: 44, minWidth: 0, width: "100%", maxWidth: "100%",
        boxSizing: "border-box", overflow: "hidden", contain: "layout inline-size paint",
        borderRadius: 8, background: "#17243a", color: "#fff" }}>
      <style>{`
        .online-news-ticker .news-moving { position: absolute; left: 0; top: 0;
          display: flex; align-items: center; height: 44px; width: max-content;
          white-space: nowrap; padding-left: 100%; box-sizing: content-box;
          animation: online-news-scroll 5s linear both; }
        @keyframes online-news-scroll { from { transform: translateX(0); } to { transform: translateX(-100%); } }
        .online-news-ticker:hover .news-moving, .online-news-ticker:focus-within .news-moving { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) {
          .online-news-ticker .news-moving { animation: none; width: 100%; padding-left: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        }
      `}</style>
      <span aria-hidden="true" key={items[index % Math.max(1, items.length)]?.id ?? -1}
        className="news-moving" style={{ fontWeight: 600, fontSize: "0.9rem" }}>{message}</span>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}
        aria-live="polite" aria-atomic="true">{message}</span>
    </section>
  );
}
