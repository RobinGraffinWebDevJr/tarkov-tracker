/** Couleurs d'accent : une teinte stable par zone de la planque, utilisée pour distinguer les icônes. */

/** Teintes choisies pour rester lisibles sur le fond sombre (luminosité et saturation fixes). */
export const STATION_HUES = [
  4, 24, 42, 62, 88, 120, 152, 174, 196, 218, 246, 270, 296, 322
] as const

/** Hash FNV-1a 32 bits : déterministe et sans dépendance, pour ne pas lier la couleur à l'ordre de l'API. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Teinte (0-359) d'une zone : toujours la même pour un même identifiant. */
export function stationHue(stationId: string): number {
  return STATION_HUES[hash(stationId) % STATION_HUES.length]
}

/** Couleur CSS du glyphe d'une zone (claire, pour contraster avec la tuile sombre). */
export function stationColor(stationId: string): string {
  return `hsl(${stationHue(stationId)} 70% 66%)`
}

/** Couleur CSS du fond de la tuile d'une zone (même teinte, très sombre). */
export function stationTint(stationId: string): string {
  return `hsl(${stationHue(stationId)} 45% 22%)`
}
