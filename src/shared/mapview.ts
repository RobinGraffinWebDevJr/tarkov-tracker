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

/** Largeur / hauteur de l'image une fois posée sur ses coordonnées. */
export function aspectRatio(view: MapView): number {
  const [a, b] = view.bounds.map(([bx, bz]) => rotate(bx, bz, view.rotation))
  return Math.abs(a[0] - b[0]) / Math.abs(a[1] - b[1])
}
