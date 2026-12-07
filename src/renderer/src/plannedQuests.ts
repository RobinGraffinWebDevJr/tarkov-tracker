import type { GameMode } from '../../shared/types'

/** Texte sans accents ni majuscules, pour chercher sans se soucier de la saisie */
export const fold = (t: string): string =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Quêtes que le joueur compte faire, gardées par mode de jeu */
export function loadPlanned(mode: GameMode, extra?: string): string[] {
  let ids: string[] = []
  try {
    const v = JSON.parse(localStorage.getItem(`plannedQuests-${mode}`) ?? '[]')
    if (Array.isArray(v)) ids = v.filter((x): x is string => typeof x === 'string')
  } catch {
    /* liste illisible : on repart de zéro */
  }
  return extra && !ids.includes(extra) ? [...ids, extra] : ids
}
