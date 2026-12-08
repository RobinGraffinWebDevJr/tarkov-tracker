/**
 * Ce que le texte d'un objectif ne dit pas : combien de fois (40 éliminations, 5 000 dollars) et
 * sur quelles maps. tarkov.dev fournit ces données à part ; sans elles, « Éliminez des scavs d'un
 * tir dans la tête » ne dit ni combien ni où.
 */
import { listNames } from './questneeds.ts'

export interface ObjectiveFactsInput {
  type: string
  count?: number
  maps?: string[]
}

/** « × 40 », « × 1 000 000 » ; rien quand la quantité est de 1 ou absente */
export function countLabel(count: number | undefined): string | null {
  if (!count || count <= 1) return null
  return `× ${count.toLocaleString('fr-FR')}`
}

/**
 * Maps d'une élimination (« n'importe laquelle » quand la liste est vide). Les autres objectifs
 * (déposer, localiser…) ont déjà leur lieu dans le texte ou une position sur la carte.
 */
export function mapsLabel(o: ObjectiveFactsInput, nameOf: (id: string) => string): string | null {
  if (o.type !== 'shoot') return null
  const maps = (o.maps ?? []).map(nameOf).filter(Boolean)
  if (maps.length === 0) return 'Maps : n’importe laquelle'
  return `Maps : ${listNames(maps)}`
}

/** Maps d'un objectif assez peu nombreuses pour compter comme une contrainte (pas « partout ») */
export const MAX_RESTRICTIVE_MAPS = 5
