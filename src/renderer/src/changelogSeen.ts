import { useSyncExternalStore } from 'react'
import { isNewer } from '../../shared/version'

/** Dernier build du changelog que le joueur a vu : sert au repère « nouveau ». */
const KEY = 'changelogSeen'
const listeners = new Set<() => void>()

const read = (): string => localStorage.getItem(KEY) ?? ''

export function markSeen(build: string | null): void {
  if (!build || build === read()) return
  localStorage.setItem(KEY, build)
  listeners.forEach((l) => l())
}

/** Vrai si ce build est plus récent que le dernier vu (rien de « nouveau » au tout premier lancement). */
export const isUnseen = (build: string, seen: string): boolean =>
  seen !== '' && isNewer(build, seen)

export function useSeenBuild(): string {
  return useSyncExternalStore((cb) => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }, read)
}
