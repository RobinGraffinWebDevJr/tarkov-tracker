import { useMemo, useSyncExternalStore } from 'react'
import type { GameMode } from '../../shared/types'

/** Texte sans accents ni majuscules, pour chercher sans se soucier de la saisie */
export { fold } from '../../shared/fold'

function loadIds(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string')
  } catch {
    /* liste illisible : on repart de zéro */
  }
  return []
}

/** Quêtes que le joueur compte faire, gardées par mode de jeu */
export function loadPlanned(mode: GameMode, extra?: string): string[] {
  const ids = loadIds(`plannedQuests-${mode}`)
  return extra && !ids.includes(extra) ? [...ids, extra] : ids
}

/** Quêtes décochées sur la carte, gardées par mode de jeu */
export const loadHidden = (mode: GameMode): string[] => loadIds(`hiddenQuests-${mode}`)

const keyListeners = new Set<() => void>()
const subscribeKeys = (fn: () => void): (() => void) => {
  keyListeners.add(fn)
  return () => keyListeners.delete(fn)
}

/** Clés que le joueur possède, cochées à la main et gardées par mode ; partagées entre les pages */
export function useOwnedKeys(mode: GameMode): [ReadonlySet<string>, (id: string) => void] {
  const raw = useSyncExternalStore(subscribeKeys, () => localStorage.getItem(`ownedKeys-${mode}`))
  // eslint-disable-next-line react-hooks/exhaustive-deps -- raw change quand la liste change
  const owned = useMemo(() => new Set(loadIds(`ownedKeys-${mode}`)), [mode, raw])
  const toggle = (id: string): void => {
    const next = new Set(owned)
    if (!next.delete(id)) next.add(id)
    localStorage.setItem(`ownedKeys-${mode}`, JSON.stringify([...next]))
    keyListeners.forEach((fn) => fn())
  }
  return [owned, toggle]
}
