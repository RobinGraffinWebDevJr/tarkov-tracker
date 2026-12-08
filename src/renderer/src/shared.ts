import type { GameMode, MapsData, QuestsData } from '../../shared/types'

/**
 * Données tarkov.dev partagées entre les pages : quêtes et maps sont lues par cinq pages, on ne les
 * charge qu'une fois par mode. Une mise à jour en arrière-plan (data:updated) vide l'entrée ; une
 * actualisation demandée la remplace.
 */
type Kind = 'quests' | 'maps'
const cache = new Map<string, Promise<unknown>>()
const key = (kind: Kind, mode: GameMode): string => `${kind}:${mode}`

function load<T>(kind: Kind, mode: GameMode, call: () => Promise<T>): Promise<T> {
  const k = key(kind, mode)
  let p = cache.get(k) as Promise<T> | undefined
  if (!p) {
    p = call().catch((e: unknown) => {
      cache.delete(k) // un échec n'est pas gardé : la visite suivante réessaie
      throw e
    })
    cache.set(k, p)
  }
  return p
}

export const sharedQuests = (mode: GameMode): Promise<QuestsData> =>
  load('quests', mode, () => window.api.getQuests(mode))
export const sharedMaps = (mode: GameMode): Promise<MapsData> =>
  load('maps', mode, () => window.api.getMaps(mode))

/** Une actualisation demandée remplace ce qui est partagé. */
export const setSharedQuests = (mode: GameMode, d: QuestsData): void => {
  cache.set(key('quests', mode), Promise.resolve(d))
}
export const setSharedMaps = (mode: GameMode, d: MapsData): void => {
  cache.set(key('maps', mode), Promise.resolve(d))
}

// Enregistré à l'import, donc avant les écoutes des pages : l'entrée est déjà vidée quand elles rechargent
window.api.onDataUpdated((u) => {
  if (u.kind === 'quests' || u.kind === 'maps') cache.delete(key(u.kind, u.mode))
})
