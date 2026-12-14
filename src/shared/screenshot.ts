import { aspectRatio, project } from './mapview.ts'
import type { MapView } from './types'

/**
 * Position du joueur lue dans le **nom** d'une capture d'écran du jeu, sans ouvrir l'image :
 * `AAAA-MM-JJ[HH-MM]_x, y, z_qx, qy, qz, qw … (0).png`. Coordonnées du jeu (y est la hauteur),
 * orientation en quaternion. Format relevé dans le code de TarkovMonitor ; la suite du nom varie.
 */
export interface PlayerPosition {
  x: number
  y: number
  z: number
  /** Direction du regard au sol (longueur 1), ou null si le regard est vertical */
  heading: { x: number; z: number } | null
  /** Moment de la capture (ms) */
  at: number
}

const N = '(-?\\d+(?:\\.\\d+)?)'
const NAME = new RegExp(
  `^\\d{4}-\\d{2}-\\d{2}\\[\\d{2}-\\d{2}\\]_?${N}, ${N}, ${N}_${N}, ${N}, ${N}, ${N}[^/\\\\]*\\.png$`,
  'i'
)

export function parseScreenshotName(name: string, at: number): PlayerPosition | null {
  const m = NAME.exec(name)
  if (!m) return null
  const [x, y, z, qx, qy, qz, qw] = m.slice(1).map(Number)
  // Un quaternion d'orientation a une norme de 1 : sinon le nom n'a pas le sens attendu
  if (Math.abs(Math.hypot(qx, qy, qz, qw) - 1) > 0.05) return null
  // Direction « devant » (0, 0, 1) tournée par le quaternion, projetée au sol
  const fx = 2 * (qx * qz + qw * qy)
  const fz = 1 - 2 * (qx * qx + qy * qy)
  const length = Math.hypot(fx, fz)
  return { x, y, z, heading: length > 0.1 ? { x: fx / length, z: fz / length } : null, at }
}

/** Angle de la flèche sur l'image de la carte : degrés dans le sens horaire depuis le haut */
export function screenAngle(view: MapView, p: PlayerPosition): number | null {
  if (!p.heading) return null
  const from = project(view, p.x, p.z)
  const to = project(view, p.x + p.heading.x, p.z + p.heading.z)
  // u et v vont de 0 à 1 : on remet la largeur à l'échelle de la hauteur
  const dx = (to.u - from.u) * aspectRatio(view)
  const dy = to.v - from.v
  return (Math.atan2(dx, -dy) * 180) / Math.PI
}

export interface PositionState {
  enabled: boolean
  /** Dossier des captures choisi par le joueur */
  dir: string | null
  last: PlayerPosition | null
  error: string | null
}
