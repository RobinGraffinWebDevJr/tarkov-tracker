/**
 * Classe d'un objet en un coup d'œil : classe de protection (gilets, casques, armures) et palier
 * de pénétration des munitions. Logique pure, testée sans Electron.
 */

export type TierKind = 'armor' | 'ammo'

export interface ItemTier {
  kind: TierKind
  /** 1 à 6 */
  level: number
  /** Texte court du repère : « Cl. 4 », « P4 » */
  label: string
  /** Explication au survol */
  title: string
}

/** Données utiles d'un objet pour en tirer la classe */
export interface TierInput {
  armorClass?: number | string | null
  penetration?: number | null
  damage?: number | null
  projectileCount?: number | null
}

/** Couleurs de 1 à 6 ; 5 et 6 se distinguent nettement des autres */
export const TIER_COLORS: Record<number, string> = {
  1: '#9aa0a6',
  2: '#6fbf73',
  3: '#4aa3df',
  4: '#b07cff',
  5: '#ff9f43',
  6: '#ff4d4d'
}

/** Classe de protection 1 à 6, null si l'objet n'en a pas (0, absente ou hors plage) */
export function armorLevel(armorClass: number | string | null | undefined): number | null {
  const n = Number(armorClass)
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null
}

/**
 * Palier de pénétration 1 à 6 : une balle de pénétration 10 à 19 traverse la classe 1,
 * 20 à 29 la classe 2, etc. ; 60 et plus : classe 6. En dessous de 10, pas de palier.
 */
export function penetrationLevel(pen: number | null | undefined): number | null {
  if (pen == null || !Number.isFinite(pen) || pen < 10) return null
  return Math.min(6, Math.floor(pen / 10))
}

export function itemTier(i: TierInput): ItemTier | null {
  const a = armorLevel(i.armorClass)
  if (a)
    return {
      kind: 'armor',
      level: a,
      label: `Cl. ${a}`,
      title: `Classe de protection ${a} sur 6`
    }
  const p = penetrationLevel(i.penetration)
  if (p) {
    const dmg =
      i.damage != null
        ? ` · ${i.damage} dégâts${i.projectileCount && i.projectileCount > 1 ? ` ×${i.projectileCount}` : ''}`
        : ''
    return {
      kind: 'ammo',
      level: p,
      label: `P${p}`,
      title: `Pénétration ${i.penetration} : traverse jusqu'à la classe ${p}${dmg}`
    }
  }
  return null
}

/** Légende affichée dans l'appli */
export const TIER_LEGEND = [
  'Cl. 1 à 6 : classe de protection des gilets, casques et armures.',
  'P1 à P6 : palier de pénétration des munitions (P4 traverse jusqu’à la classe 4).',
  'Les classes 5 et 6 sont en orange et en rouge.'
]
