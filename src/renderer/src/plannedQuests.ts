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
