import type { GameMode, HideoutData, MapsData, QuestsData } from '../../shared/types'

/** Message lisible d'une erreur d'appel au processus principal. */
export const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e))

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
