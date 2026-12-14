import { useSyncExternalStore } from 'react'
import { HINTS, parseSeen } from '../../shared/hints'

/** « ? » déjà ouverts, partagés entre les pages, le menu et l'aide */
const KEY = 'hintsSeen'
const listeners = new Set<() => void>()
let seen = parseSeen(localStorage.getItem(KEY))

function save(next: string[]): void {
  seen = parseSeen(JSON.stringify(next))
  localStorage.setItem(KEY, JSON.stringify(seen))
  for (const l of listeners) l()
}

export const markSeen = (id: string): void => {
  if (!seen.includes(id)) save([...seen, id])
}
export const markAllSeen = (): void => save(HINTS.map((h) => h.id))
export const resetSeen = (): void => save([])

export const useSeenHints = (): string[] =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => seen
  )
