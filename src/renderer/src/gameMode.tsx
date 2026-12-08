import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { GameMode } from '../../shared/types'

/**
 * Mode de jeu (PvP / PvE) unique pour toute l'application. Les pages l'utilisent sans le gérer :
 * le sélecteur est dans la barre latérale, et un raid détecté dans les logs le met à jour.
 */
interface Ctx {
  mode: GameMode
  setMode: (m: GameMode) => void
}

const GameModeContext = createContext<Ctx>({ mode: 'regular', setMode: () => undefined })

const read = (): GameMode => (localStorage.getItem('gameMode') === 'pve' ? 'pve' : 'regular')

export function GameModeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [mode, setModeState] = useState<GameMode>(read)
  const setMode = useCallback((m: GameMode) => {
    localStorage.setItem('gameMode', m)
    setModeState(m)
  }, [])
  const value = useMemo(() => ({ mode, setMode }), [mode, setMode])
  return <GameModeContext.Provider value={value}>{children}</GameModeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useGameMode = (): Ctx => useContext(GameModeContext)
