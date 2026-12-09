/** Couleurs reprises des fonds d'objets de l'inventaire de Tarkov (bleu, vert, orange…). */

export interface GameColor {
  /** Fond de tuile, comme la case d'un objet dans l'inventaire */
  bg: string
  /** Liseré, plus clair */
  edge: string
}

export const GAME_COLORS = {
  blue: { bg: '#1f4a66', edge: '#3f87b5' },
  green: { bg: '#2f5a2b', edge: '#5f9e56' },
  orange: { bg: '#7a4b14', edge: '#c07a2a' },
  violet: { bg: '#4b2f6b', edge: '#8a5fc0' },
  red: { bg: '#6b2420', edge: '#b8483f' },
  yellow: { bg: '#6b5a14', edge: '#b8a22e' },
  tan: { bg: '#5a4b33', edge: '#9a8660' },
  grey: { bg: '#4a4d52', edge: '#848890' }
} as const satisfies Record<string, GameColor>

export type GameColorName = keyof typeof GAME_COLORS

/** Ordre fixe : l'affectation par hash en dépend. */
export const GAME_COLOR_NAMES = Object.keys(GAME_COLORS) as GameColorName[]

/** Hash FNV-1a 32 bits : déterministe et sans dépendance, pour ne pas lier la couleur à l'ordre de l'API. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Couleur de jeu d'une zone : toujours la même pour un même identifiant. */
export function stationColorName(stationId: string): GameColorName {
  return GAME_COLOR_NAMES[hash(stationId) % GAME_COLOR_NAMES.length]
}

export function stationColors(stationId: string): GameColor {
  return GAME_COLORS[stationColorName(stationId)]
}
