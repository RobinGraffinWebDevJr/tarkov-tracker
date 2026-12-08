import { fold } from './fold.ts'
import { lootAccess, type LootAccess } from './lootspawns.ts'
import type { MapInfo, MapKey, MapLootItem } from './types.ts'

/** Une clé et les cartes où elle ouvre quelque chose */
export interface KeyEntry {
  key: MapKey
  maps: { map: MapInfo; key: MapKey }[]
}

export function groupKeys(maps: MapInfo[]): KeyEntry[] {
  const byId = new Map<string, KeyEntry>()
  for (const map of maps)
    for (const key of map.keys) {
      const cur = byId.get(key.id)
      if (cur) cur.maps.push({ map, key })
      else byId.set(key.id, { key, maps: [{ map, key }] })
    }
  return [...byId.values()].sort(
    (a, b) =>
      Number(b.key.marked) - Number(a.key.marked) ||
      (b.key.price ?? 0) - (a.key.price ?? 0) ||
      a.key.name.localeCompare(b.key.name, 'fr')
  )
}

/** Résumé d'accès d'un objet sur l'ensemble des cartes, pour la pastille de la liste */
export function accessTag(e: { item: MapLootItem; access: LootAccess[] }): string {
  if (e.item.markedOnly) return 'Uniquement en pièce à clé marquée'
  const free = e.access.reduce((n, a) => n + a.free, 0)
  const locked = e.access.reduce((n, a) => n + a.locked, 0)
  const marked = e.access.reduce((n, a) => n + a.marked, 0)
  if (locked === 0) return 'Sans clé'
  if (free === 0) return marked > 0 ? 'Clé marquée nécessaire' : 'Clé nécessaire'
  return 'Avec ou sans clé'
}

/** Phrase d'accès sur une carte : ce qu'il faut pour atteindre les points */
export function accessText(a: LootAccess): string {
  if (a.locked === 0) return 'Accès libre : aucune clé nécessaire.'
  const keys = a.keys.map((k) => (k.marked ? `${k.name} (clé marquée)` : k.name)).join(', ')
  return a.free === 0
    ? `Toujours derrière une porte à clé : ${keys}.`
    : `${a.free} point(s) en accès libre, ${a.locked} derrière une porte à clé : ${keys}.`
}

/** Un objet et les cartes où il peut apparaître au sol */
export interface ItemEntry {
  item: MapLootItem
  maps: { map: MapInfo; item: MapLootItem; access: LootAccess }[]
  spots: number
}

export function groupItems(maps: MapInfo[]): ItemEntry[] {
  const byId = new Map<string, ItemEntry>()
  for (const map of maps)
    for (const item of map.loot) {
      const cur = byId.get(item.id)
      const row = { map, item, access: lootAccess(item, map.keys) }
      if (cur) {
        cur.maps.push(row)
        cur.spots += item.spots.length
      } else byId.set(item.id, { item, maps: [row], spots: item.spots.length })
    }
  return [...byId.values()].sort(
    (a, b) => b.item.price - a.item.price || a.item.name.localeCompare(b.item.name, 'fr')
  )
}

export type KeyView = 'marked' | 'all'

/** Clés à afficher : marquées ou toutes, sur une carte (ou toutes), dont le nom contient la recherche */
export function filterKeys(
  entries: KeyEntry[],
  f: { view: KeyView; mapId: string; search: string }
): KeyEntry[] {
  const needle = fold(f.search.trim())
  return entries.filter(
    (e) =>
      (f.view === 'all' || e.key.marked) &&
      (!f.mapId || e.maps.some((m) => m.map.id === f.mapId)) &&
      (!needle || fold(e.key.name).includes(needle) || fold(e.key.shortName).includes(needle))
  )
}

/** Objets à afficher : sans recherche, les plus précieux ; sinon ceux dont le nom la contient */
export function filterItems(
  entries: ItemEntry[],
  search: string,
  limits = { top: 40, results: 60 }
): ItemEntry[] {
  const needle = fold(search.trim())
  if (!needle) return entries.slice(0, limits.top)
  return entries
    .filter((e) => fold(e.item.name).includes(needle) || fold(e.item.shortName).includes(needle))
    .slice(0, limits.results)
}
