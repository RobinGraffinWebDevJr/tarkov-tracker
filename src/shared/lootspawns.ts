import { near } from './mapkeys.ts'
import type { MapKey, MapLootItem } from './types.ts'

interface Pos3 {
  x: number
  y: number
  z: number
}

export interface LootItemInfo {
  /** Nom français ('' si inconnu : l'objet est ignoré) */
  name: string
  shortName: string
  iconLink: string | null
  /** Prix de base, pour classer les objets précieux */
  price: number
  /** tarkov.dev : l'objet n'apparaît que dans les pièces à clé marquée */
  markedOnly?: boolean
}

const round = (n: number): number => Math.round(n * 10) / 10

/**
 * Index « objet → points d'apparition » d'une carte, à partir du loot au sol de tarkov.dev.
 * tarkov.dev ne donne pas de probabilité : un objet « peut » apparaître à ces points, rien de plus.
 * Un point proche d'une porte à clé (même estimation que le loot des clés) est dit « derrière une
 * clé » avec les clés concernées. Les objets les plus précieux d'abord.
 */
export function buildLootIndex(
  spawns: { position: Pos3; items: string[] }[],
  info: (id: string) => LootItemInfo,
  onMap: (p: Pos3) => boolean = () => true,
  locks: { key: string; position: Pos3 }[] = []
): MapLootItem[] {
  const byItem = new Map<string, MapLootItem['spots']>()
  for (const s of spawns) {
    if (!onMap(s.position)) continue
    const keys = [...new Set(locks.filter((l) => near(s.position, l.position)).map((l) => l.key))]
    const p = {
      x: round(s.position.x),
      y: round(s.position.y),
      z: round(s.position.z),
      ...(keys.length ? { keys } : {})
    }
    for (const id of new Set(s.items)) byItem.set(id, [...(byItem.get(id) ?? []), p])
  }
  const out: MapLootItem[] = []
  for (const [id, spots] of byItem) {
    const i = info(id)
    if (!i.name) continue
    out.push({
      id,
      name: i.name,
      shortName: i.shortName || i.name,
      iconLink: i.iconLink,
      price: i.price,
      markedOnly: i.markedOnly ?? false,
      spots
    })
  }
  return out.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name, 'fr'))
}

export interface LootAccess {
  /** Points d'apparition en accès libre (aucune porte à clé proche) */
  free: number
  /** Points derrière une porte à clé */
  locked: number
  /** Dont derrière une clé marquée */
  marked: number
  /** Clés concernées, marquées d'abord */
  keys: MapKey[]
}

/** Ce qu'il faut pour atteindre les points d'un objet sur une carte. */
export function lootAccess(item: MapLootItem, keys: MapKey[]): LootAccess {
  const byId = new Map(keys.map((k) => [k.id, k]))
  const used = new Map<string, MapKey>()
  let locked = 0
  let marked = 0
  for (const s of item.spots) {
    const ks = (s.keys ?? []).map((id) => byId.get(id)).filter((k): k is MapKey => !!k)
    if (ks.length === 0) continue
    locked++
    if (ks.some((k) => k.marked)) marked++
    for (const k of ks) used.set(k.id, k)
  }
  return {
    free: item.spots.length - locked,
    locked,
    marked,
    keys: [...used.values()].sort(
      (a, b) => Number(b.marked) - Number(a.marked) || (b.price ?? 0) - (a.price ?? 0)
    )
  }
}
