import { useEffect, useState } from 'react'
import type { PlayerPosition, PositionState } from '../../shared/screenshot'

/** Réglage et dernière position lue dans les captures, tenus à jour */
export function usePosition(): {
  state: PositionState | null
  setState: (s: PositionState) => void
} {
  const [state, setState] = useState<PositionState | null>(null)
  useEffect(() => {
    let alive = true
    void window.api.getPosition().then((s) => alive && setState(s))
    const off = window.api.onPosition((last: PlayerPosition | null) =>
      setState((s) => s && { ...s, last })
    )
    return () => {
      alive = false
      off()
    }
  }, [])
  return { state, setState }
}
