import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { GameMode, HideoutData, MapsData, QuestsData } from '../../shared/types'

/** Message lisible d'une erreur d'appel au processus principal. */
export const errorText = (e: unknown): string =>
  (e instanceof Error ? e.message : String(e)).replace(
    // Préfixe technique ajouté par Electron aux erreurs du processus principal
    /^Error invoking remote method '[^']+': (?:Error: )?/,
    ''
  )

/**
 * Données vides portant un message d'erreur : ce que la page affiche quand l'appel lui-même a
 * échoué (et pas seulement le réseau), pour ne pas rester sur « Chargement… » sans fin.
 */
export const emptyHideout = (mode: GameMode, error: string): HideoutData => ({
  mode,
  stations: [],
  fetchedAt: 0,
  fromCache: true,
  error
})
export const emptyMaps = (mode: GameMode, error: string): MapsData => ({
  mode,
  maps: [],
  fetchedAt: 0,
  fromCache: true,
  error
})
export const emptyQuests = (mode: GameMode, error: string): QuestsData => ({
  mode,
  quests: [],
  traders: [],
  fetchedAt: 0,
  fromCache: true,
  error
})

/** Garde les données déjà affichées et y ajoute l'erreur ; sans données, prend la version vide. */
export const keepWithError = <T extends { error?: string }>(prev: T | null, empty: T): T =>
  prev ? { ...prev, error: empty.error } : empty

/**
 * Une donnée en cache est mise à jour en arrière-plan : à la fin on la recharge (le cache est
 * alors frais), et si la mise à jour échoue on garde l'affichage en y ajoutant l'erreur.
 */
export function useRefreshed<T extends { error?: string; stale?: boolean }>(
  kind: string,
  mode: GameMode,
  set: Dispatch<SetStateAction<T | null>>,
  load: () => Promise<T>
): void {
  const latest = useRef(load)
  useEffect(() => {
    latest.current = load
  })
  useEffect(
    () =>
      window.api.onDataUpdated((u) => {
        if (u.kind !== kind || u.mode !== mode) return
        if (u.error) set((d) => (d ? { ...d, stale: false, error: u.error } : d))
        else
          void latest
            .current()
            .then(set)
            .catch(() => undefined)
      }),
    [kind, mode, set]
  )
}
