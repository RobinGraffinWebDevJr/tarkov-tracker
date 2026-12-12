import './assets/fonts.css'
import './assets/main.css'
import './assets/themes.css'
import { initTheme } from './theme'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { GameModeProvider } from './gameMode'
import Overlay from './pages/Overlay'

initTheme()
const isOverlay = window.location.hash === '#overlay'
if (isOverlay) document.body.classList.add('is-overlay')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isOverlay ? (
      <Overlay />
    ) : (
      <GameModeProvider>
        <App />
      </GameModeProvider>
    )}
  </StrictMode>
)
