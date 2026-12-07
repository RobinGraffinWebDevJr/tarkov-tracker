import type { MapView } from './types'

function rotate(x: number, z: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180
  return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]
}

/**
 * Position (0 à 1) d'un point du jeu sur l'image de la carte : u depuis la gauche, v depuis le
 * haut. Même projection que la carte interactive de tarkov.dev (rotation puis échelle linéaire).
 */
export function project(view: MapView, x: number, z: number): { u: number; v: number } {
  const [a, b] = view.bounds.map(([bx, bz]) => rotate(bx, bz, view.rotation))
  const [px, pz] = rotate(x, z, view.rotation)
  const minX = Math.min(a[0], b[0])
  const maxZ = Math.max(a[1], b[1])
  return {
    u: (px - minX) / Math.abs(a[0] - b[0]),
    v: (maxZ - pz) / Math.abs(a[1] - b[1])
  }
}

/**
 * Le point tombe-t-il sur la carte (marge en fraction de sa taille) ? tarkov.dev rattache parfois
 * à une map des extracts d'une autre (Point zéro : Barrage ONU, Bunker scav) : ils sont loin
 * dehors. Sans carte connue, on garde tout.
 */
export function isOnMap(view: MapView | null, x: number, z: number, margin = 0.1): boolean {
  if (!view) return true
  const { u, v } = project(view, x, z)
  return u >= -margin && u <= 1 + margin && v >= -margin && v <= 1 + margin
}

/** Largeur / hauteur de l'image une fois posée sur ses coordonnées. */
export function aspectRatio(view: MapView): number {
  const [a, b] = view.bounds.map(([bx, bz]) => rotate(bx, bz, view.rotation))
  return Math.abs(a[0] - b[0]) / Math.abs(a[1] - b[1])
}

/** Inverse de project : point du jeu (x, z) sous une position (0 à 1) de l'image. */
export function unproject(view: MapView, u: number, v: number): { x: number; z: number } {
  const [a, b] = view.bounds.map(([bx, bz]) => rotate(bx, bz, view.rotation))
  const minX = Math.min(a[0], b[0])
  const maxZ = Math.max(a[1], b[1])
  const px = minX + u * Math.abs(a[0] - b[0])
  const pz = maxZ - v * Math.abs(a[1] - b[1])
  const [x, z] = rotate(px, pz, -view.rotation)
  return { x, z }
}

/**
 * Cartes en tuiles (Labo, Labyrinthe, Brise-glace) : même repère que la carte interactive de
 * tarkov.dev (Leaflet CRS.Simple). Au zoom 0, toutes les tuiles tiennent dans un carré de
 * tileSize pixels : px = a·x' + b, py = d − c·z', où (x', z') est le point du jeu tourné.
 */
export interface TileTransform {
  /** [a, b, c, d] de tarkov.dev (champ transform) */
  transform: [number, number, number, number]
  rotation: number
  tileSize: number
}

/** Pixel au zoom 0 d'un point du jeu */
export function gameToTile(t: TileTransform, x: number, z: number): { px: number; py: number } {
  const [a, b, c, d] = t.transform
  const [rx, rz] = rotate(x, z, t.rotation)
  return { px: a * rx + b, py: d - c * rz }
}

/** Point du jeu sous un pixel au zoom 0 */
export function tileToGame(t: TileTransform, px: number, py: number): { x: number; z: number } {
  const [a, b, c, d] = t.transform
  const [x, z] = rotate((px - b) / a, (d - py) / c, -t.rotation)
  return { x, z }
}
