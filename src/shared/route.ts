/**
 * Tracé d'un raid sur une carte : ordonne les objectifs d'une map en un chemin court qui finit au
 * transit vers la map suivante (ou à l'extract le plus proche), et repère les portes à clé que le
 * chemin croise. C'est une estimation : le jeu ne publie ni point d'arrivée ni itinéraire.
 * Logique pure, testée sans Electron.
 */
import type { MapExtract, MapInfo, MapKey } from './types.ts'

export interface RouteSpot {
  x: number
  z: number
  y?: number
}

export interface RouteStopInput {
  id: string
  label: string
  /** Emplacements possibles (centre de zone, point) : le chemin passe par le plus proche */
  spots: RouteSpot[]
}

export interface RoutePoint {
  kind: 'start' | 'stop' | 'exit'
  id: string
  label: string
  x: number
  z: number
  y?: number
  /** 0 pour le spawn, puis 1, 2, 3… dans l'ordre du chemin (la sortie prend le dernier numéro) */
  order: number
}

export interface RouteExit {
  label: string
  x: number
  z: number
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  Math.hypot(a.x - b.x, a.z - b.z)

const nearestSpot = (spots: RouteSpot[], from: { x: number; z: number }): RouteSpot =>
  spots.reduce((best, s) => (dist(s, from) < dist(best, from) ? s : best))

/**
 * Chemin « plus proche voisin » : depuis le spawn s'il est connu, sinon depuis l'objectif le plus
 * éloigné de la sortie (on arrive en général de l'autre côté de la carte), puis chaque fois vers
 * l'objectif le plus proche, jusqu'à la sortie. Les objectifs sans emplacement sont ignorés (ils
 * restent dans la liste).
 */
export function orderRoute(
  stops: RouteStopInput[],
  exit: RouteExit | null,
  start?: RouteSpot | null
): RoutePoint[] {
  const todo = stops.filter((s) => s.spots.length > 0)
  const out: RoutePoint[] = []
  let at: { x: number; z: number } | null = start ?? null
  if (!start && exit && todo.length > 0) {
    // Départ : l'objectif dont le meilleur emplacement est le plus loin de la sortie
    let first = 0
    let far = -1
    todo.forEach((s, i) => {
      const d = dist(nearestSpot(s.spots, exit), exit)
      if (d > far) {
        far = d
        first = i
      }
    })
    const s = todo.splice(first, 1)[0]
    const spot = nearestSpot(s.spots, exit)
    out.push({ kind: 'stop', id: s.id, label: s.label, ...spot, order: 1 })
    at = spot
  } else if (!start && todo.length > 0) {
    const s = todo.shift()!
    out.push({ kind: 'stop', id: s.id, label: s.label, ...s.spots[0], order: 1 })
    at = s.spots[0]
  }
  while (todo.length > 0 && at) {
    const here: { x: number; z: number } = at
    let pick = 0
    let best = Infinity
    todo.forEach((s, i) => {
      const d = dist(nearestSpot(s.spots, here), here)
      if (d < best) {
        best = d
        pick = i
      }
    })
    const s = todo.splice(pick, 1)[0]
    const spot = nearestSpot(s.spots, here)
    out.push({ kind: 'stop', id: s.id, label: s.label, ...spot, order: out.length + 1 })
    at = spot
  }
  if (exit && out.length > 0)
    out.push({
      kind: 'exit',
      id: 'exit',
      label: exit.label,
      x: exit.x,
      z: exit.z,
      order: out.length + 1
    })
  if (start && out.length > 0)
    out.unshift({ kind: 'start', id: 'start', label: 'Ton spawn', ...start, order: 0 })
  return out
}

/** Longueur du chemin en mètres du jeu (distances à plat, entre points consécutifs). */
export const routeLength = (points: RoutePoint[]): number =>
  points.slice(1).reduce((n, p, i) => n + dist(points[i], p), 0)

/**
 * Sortie du chemin : le transit qui mène à la map suivante du raid (par son nom), sinon l'extract
 * PMC ou partagé le plus proche du dernier objectif. null s'il n'y a ni l'un ni l'autre.
 */
export function exitFor(
  map: Pick<MapInfo, 'transits' | 'extracts'>,
  nextTransit: string | undefined,
  last: { x: number; z: number } | null
): RouteExit | null {
  if (nextTransit) {
    const t = map.transits.find((x) => x.name === nextTransit)
    if (t) return { label: `Transit : ${t.target ? `vers ${t.target}` : t.name}`, x: t.x, z: t.z }
  }
  const usable: MapExtract[] = map.extracts.filter((e) => e.faction !== 'scav')
  if (usable.length === 0 || !last) return null
  const e = usable.reduce((best, x) => (dist(x, last) < dist(best, last) ? x : best))
  return { label: `Extract : ${e.name}`, x: e.x, z: e.z }
}

/** Portée horizontale (m) à laquelle une porte à clé est dite « sur le chemin » d'un point. */
export const KEY_REACH = 8

export interface KeyHit {
  id: string
  name: string
  marked: boolean
}

/** Clés dont une porte ou un conteneur est près du point (même étage si les hauteurs sont connues). */
export function keysNear(point: RouteSpot, keys: MapKey[], reach = KEY_REACH): KeyHit[] {
  return keys
    .filter((k) =>
      k.doors.some(
        (d) =>
          Math.hypot(d.x - point.x, d.z - point.z) <= reach &&
          (point.y === undefined || Math.abs(d.y - point.y) <= 4)
      )
    )
    .map((k) => ({ id: k.id, name: k.name, marked: k.marked }))
}

/**
 * Tracé complet d'une map : objectifs positionnés enchaînés, puis la sortie (transit vers la map
 * suivante, sinon extract le plus proche du dernier objectif). Quand aucun objectif n'a de position
 * (éliminations, objets à trouver), la sortie seule est tracée si le transit est connu : la carte
 * montre au moins où quitter la map. Avec un spawn, le chemin en part ; il figure toujours dans le
 * résultat, même quand il n'y a rien d'autre à tracer.
 */
export function planRoute(
  stops: RouteStopInput[],
  map: Pick<MapInfo, 'transits' | 'extracts'>,
  nextTransit: string | undefined,
  start?: RouteSpot | null
): RoutePoint[] {
  const last = orderRoute(stops, null, start).findLast((p) => p.kind === 'stop') ?? null
  const exit = exitFor(map, nextTransit, last)
  const ordered = orderRoute(stops, exit, start)
  if (ordered.length > 0) return ordered
  const out: RoutePoint[] = start
    ? [{ kind: 'start', id: 'start', label: 'Ton spawn', ...start, order: 0 }]
    : []
  if (exit)
    out.push({ kind: 'exit', id: 'exit', label: exit.label, x: exit.x, z: exit.z, order: 1 })
  return out
}

/** Distance (m) sous laquelle un clic est ramené sur un point de spawn connu. */
export const SPAWN_SNAP = 40

/**
 * Départ choisi par un clic : le point de spawn le plus proche s'il est à portée, sinon l'endroit
 * cliqué (raid Scav, arrivée par transit, carte sans spawns connus).
 */
export function snapSpawn(spawns: RouteSpot[], at: RouteSpot): RouteSpot {
  if (spawns.length === 0) return at
  const near = nearestSpot(spawns, at)
  return dist(near, at) <= SPAWN_SNAP ? near : at
}

/**
 * Clés qui manquent pour un objectif : un groupe = des clés équivalentes, une seule suffit. Les clés
 * inconnues de la carte (sans porte ici) ne bloquent pas : le joueur ne pourrait pas les cocher.
 */
export function missingKeys(
  required: string[][] | undefined,
  keys: MapKey[],
  owned: ReadonlySet<string>
): MapKey[][] {
  return (required ?? [])
    .map((group) => keys.filter((k) => group.includes(k.id)))
    .filter((group) => group.length > 0 && !group.some((k) => owned.has(k.id)))
}
