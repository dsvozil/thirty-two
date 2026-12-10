// PREVIEW: dev-only entry that mounts the game-screen mockup at /preview.html (DEC-005).
// Not built into the production bundle (Vite only builds index.html) and not part of the app.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import GamePreview from './GamePreview'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GamePreview />
  </StrictMode>,
)
