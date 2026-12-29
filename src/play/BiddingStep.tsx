// GUI: Full-width bidding panel BELOW the smiley table. No game rule is computed here.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { BidVsMax } from "../game";
import { colors } from "../theme";
import BidVsMaxBadge from "./BidVsMaxBadge";
import { trapTab } from "./overlay";
export interface BiddingStepProps { readonly tricks: number; readonly legalBids: readonly number[]; readonly isLast: boolean; readonly equaliser: number | null; readonly bidVsMax: BidVsMax; readonly onBid: (amount: number) => void }
export function BiddingStep({ tricks, legalBids, isLast, equaliser, bidVsMax, onBid }: BiddingStepProps) {
  const section = useRef<HTMLElement>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => { section.current?.focus(); }, []);
  // GUI: Preserve the original focus trap and mandatory-bid Escape behaviour.
  function keyDown(e: ReactKeyboardEvent<HTMLElement>) { if (e.key === "Escape") return; trapTab(e, section.current); }
  const valid = chosen !== null && legalBids.includes(chosen);
  return <section ref={section} role="region" aria-label="Bidding" tabIndex={-1} className="bidding-step" onKeyDown={keyDown} style={{ color: colors.text }}>
    {/* GUI: Existing engine-provided bid-vs-maximum badge. */}
    <p style={{ margin: "0 0 .6rem" }}><BidVsMaxBadge bidVsMax={bidVsMax} /> of {tricks} cards bid</p>
    <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={pending}>
      <legend style={{ fontWeight: 700, marginBottom: 8 }}>Choose your bid</legend>
      {/* GUI: Legal numbers only, large touch targets, clear selected state. */}
      <div className="bid-options" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(44px,1fr))", gap: 6 }}>
        {legalBids.map(value => <button key={value} type="button" aria-label={`Select bid ${value}`} aria-pressed={chosen === value}
          onClick={() => setChosen(value)} style={{ minHeight: 44, borderRadius: 8, fontWeight: 800, fontSize: 18,
            color: "#173826", background: chosen === value ? "#ffe18a" : "#f2e8cb", border: chosen === value ? "2px solid white" : "2px solid transparent" }}>{value}</button>)}
      </div>
    </fieldset>
    {/* GUI: Two-step bidding: selection is reversible until explicitly confirmed. */}
    <button type="button" disabled={!valid || pending} onClick={() => { if (!valid || chosen === null) return; setPending(true); onBid(chosen); }}
      style={{ display: "block", width: "100%", minHeight: 44, marginTop: 8, borderRadius: 8, background: "#34885b", color: "white", fontWeight: 800, opacity: valid && !pending ? 1 : .5 }}>
      {pending ? "Submitting bid…" : chosen === null ? "Choose a bid" : `Confirm bid ${chosen}`}
    </button>
    {isLast && equaliser !== null && <p role="note" style={{ fontSize: 12 }}>You bid last. {equaliser} is unavailable because the total cannot equal {tricks}.</p>}
  </section>;
}
