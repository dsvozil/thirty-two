// PREVIEW: disposable game-screen mockup (TASK-005, sprint 2) — created early by a
// preview-ahead requested by the user (see DEC-005). NOT production code: it holds no game
// logic; every dynamic-looking value below is hard-coded. It becomes the PRODUCE base for the
// play page, where the RulesEngine (src/game/) fills in the real state.
import { useState, type CSSProperties } from 'react'

// PREVIEW: sample card, value + suit rank — will come from the RulesEngine Card type (DES-003).
type PreviewCard = { label: string }

// PREVIEW: hard-coded hands — will be produced by dealRound() from src/game/.
const BOT_HAND: PreviewCard[] = [{ label: '🂠' }, { label: '🂠' }, { label: '🂠' }]
const HUMAN_HAND: PreviewCard[] = [{ label: '7♥' }, { label: '5♣' }, { label: '3♦' }]

export default function GamePreview() {
  // PREVIEW: local selection only — the real turn uses the engine's compareCards/resolveTrick.
  // Sample opens on the 5♣ (index 1) so the preview shows the value-then-suit tie-break
  // (5♥ vs 5♣ → equal value, higher suit wins) — DES-003, REQ-002.
  const [selected, setSelected] = useState<number | null>(1)
  const [focused, setFocused] = useState<number | null>(null)

  return (
    <div style={{ maxWidth: 720, margin: '2rem auto', fontFamily: 'system-ui, sans-serif', color: '#1a1a1a' }}>
      {/* PREVIEW: header — final title/name may change (the card calls "Thirty-Two" provisional). */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1 style={{ margin: 0 }}>Thirty-Two</h1>
        <button
          // PREVIEW: restarts the match — will call the engine's newMatch().
          style={{ padding: '.4rem .8rem', cursor: 'pointer' }}
        >
          New match
        </button>
      </header>

      <p style={{ color: '#555' }}>Round 1 of 3 · you lead this trick</p>

      {/* PREVIEW: the bot's hand — face-down; the count comes from the round number (REQ-001). */}
      <section aria-label="Bot hand" style={{ display: 'flex', gap: '.5rem', justifyContent: 'center', margin: '1rem 0' }}>
        {BOT_HAND.map((c, i) => (
          <div key={i} style={cardStyle(true)}>{c.label}</div>
        ))}
      </section>

      {/* PREVIEW: the table — the two played cards and the trick result (REQ-002). */}
      <section
        aria-label="Table"
        style={{ display: 'flex', gap: '2rem', justifyContent: 'center', alignItems: 'center', minHeight: 120, background: '#f4f4f5', borderRadius: 12 }}
      >
        <div style={cardStyle(false)}>5♥</div>
        <span style={{ color: '#555' }}>vs</span>
        <div style={cardStyle(false)}>{selected !== null ? HUMAN_HAND[selected].label : '—'}</div>
      </section>

      <p role="status" style={{ textAlign: 'center', color: '#555' }}>
        {/* PREVIEW: the result line — will read the engine's resolveTrick() winner.
            RVW-015 (MEDIUM): role="status" announces the outcome to assistive tech (WCAG 4.1.3);
            RVW-021 (LOW): the sample text is deliberately generic so it no longer contradicts the cards shown. */}
        {selected === null ? 'Choose a card to play' : '5♣ beats 5♥ — equal value, the higher suit wins (placeholder example)'}
      </p>

      {/* PREVIEW: the player's hand — clicking plays the card (sequential play, REQ-002). */}
      <section aria-label="Your hand" style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', margin: '1rem 0' }}>
        {HUMAN_HAND.map((c, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            onFocus={() => setFocused(i)}
            onBlur={() => setFocused(null)}
            style={{
              ...cardStyle(false),
              cursor: 'pointer',
              // RVW-013 (HIGH): the focus ring is independent of the selection highlight,
              // so a keyboard user can always see which card is focused (WCAG 2.4.7).
              outline: focused === i ? '2px solid #1d4ed8' : selected === i ? '3px solid #2563eb' : 'none',
              outlineOffset: focused === i ? '2px' : undefined,
            }}
            aria-pressed={selected === i}
          >
            {c.label}
          </button>
        ))}
      </section>

      {/* PREVIEW: the scoreboard — rounds and tricks come from scoreRound()/scoreMatch() (REQ-003). */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
        <thead>
          <tr>
            <th style={cellStyle(true)}>—</th>
            <th style={cellStyle(true)}>R1</th>
            <th style={cellStyle(true)}>R2</th>
            <th style={cellStyle(true)}>R3</th>
            <th style={cellStyle(true)}>Tricks</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={cellStyle(false)}>You</td>
            <td style={cellStyle(false)}>1</td>
            <td style={cellStyle(false)}>—</td>
            <td style={cellStyle(false)}>—</td>
            <td style={cellStyle(false)}>1</td>
          </tr>
          <tr>
            <td style={cellStyle(false)}>Bot</td>
            <td style={cellStyle(false)}>0</td>
            <td style={cellStyle(false)}>—</td>
            <td style={cellStyle(false)}>—</td>
            <td style={cellStyle(false)}>0</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function cardStyle(faceDown: boolean): CSSProperties {
  return {
    width: 64,
    height: 92,
    display: 'grid',
    placeItems: 'center',
    fontSize: '1.4rem',
    borderRadius: 8,
    // RVW-014 (MEDIUM): card border/pattern darkened to >=3:1 non-text contrast (WCAG 1.4.11).
    border: '1px solid #949494',
    background: faceDown ? 'repeating-linear-gradient(45deg,#c9c9cf,#c9c9cf 6px,#8f8f96 6px,#8f8f96 12px)' : '#fff',
    color: '#111',
  }
}

function cellStyle(head: boolean): CSSProperties {
  return { border: '1px solid #e4e4e7', padding: '.4rem .6rem', textAlign: head ? 'center' : 'left', color: '#111' }
}
