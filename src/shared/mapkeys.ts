import type { KeyRarity, MapKey } from './types.ts'

/** Loot « proche » d'une porte : rayon horizontal et écart de hauteur, en mètres du jeu. */
export const LOOT_RADIUS = 6
export const LOOT_HEIGHT = 4

interface Pos3 {
  x: number
  y: number
  z: number
}

/** Ce que tarkov.dev donne d'une carte pour les clés (seulement les champs utilisés) */
export interface RawKeyMap {
  locks: { key: string; lockType: string; position: Pos3 }[]
  lootLoose: { position: Pos3; items: string[] }[]
  lootContainers: { lootContainer: string; position: Pos3 }[]
}

export interface RawKeyItem {
  id: string
  normalizedName: string
  iconLink?: string | null
  basePrice?: number | null
  avg24hPrice?: number | null
  lastOfferCount?: number | null
  types?: string[]
  properties?: { uses?: number | null } | null
}

export interface KeyNames {
  /** Nom français d'un objet ('' si inconnu) */
  item: (id: string) => string
  shortName: (id: string) => string
  /** Prix de base d'un objet, pour classer le loot (0 si inconnu) */
  price: (id: string) => number
  /** Nom français d'un type de conteneur ('' si inconnu) */
  container: (id: string) => string
}

/**
 * Rareté estimée. Une clé marquée est toujours très rare en raid, même si le marché en propose
 * (à plusieurs millions) ; pour les autres, on se fie aux offres : sans offre, elle ne se trouve qu'en raid.
 */
export function keyRarity(
  offers: number | null | undefined,
  noFlea: boolean,
  marked = false
): KeyRarity {
  if (marked || noFlea || !offers) return 'tres-rare'
  if (offers <= 3) return 'rare'
  if (offers <= 15) return 'peu-courante'
  return 'courante'
}

/** Deux positions assez proches pour être dans la même pièce (estimation) */
export const near = (a: Pos3, b: Pos3): boolean =>
  Math.hypot(a.x - b.x, a.z - b.z) <= LOOT_RADIUS && Math.abs(a.y - b.y) <= LOOT_HEIGHT

/**
 * Clés d'une carte avec les portes qu'elles ouvrent et le loot qui peut se trouver à proximité.
 * Le loot est une estimation : tarkov.dev ne dit pas ce que contient une pièce, seulement où sont
 * les points d'apparition et les conteneurs. Clés marquées d'abord, puis par valeur décroissante.
 */
export function buildMapKeys(
  map: RawKeyMap,
  keyItems: Map<string, RawKeyItem>,
  names: KeyNames,
  onMap: (p: Pos3) => boolean = () => true
): MapKey[] {
  const byKey = new Map<string, RawKeyMap['locks']>()
  for (const l of map.locks) {
    if (!keyItems.has(l.key) || !onMap(l.position)) continue
    byKey.set(l.key, [...(byKey.get(l.key) ?? []), l])
  }
  const keys: MapKey[] = []
  for (const [id, locks] of byKey) {
    const item = keyItems.get(id) as RawKeyItem
    const doors = locks.map((l) => l.position)
    const spots = map.lootLoose.filter((s) => doors.some((d) => near(s.position, d)))
    const items = new Map<string, { name: string; price: number; spots: number }>()
    for (const s of spots)
      for (const it of new Set(s.items)) {
        const name = names.item(it)
        if (!name) continue
        const cur = items.get(it)
        if (cur) cur.spots++
        else items.set(it, { name, price: names.price(it), spots: 1 })
      }
    const containers = new Map<string, number>()
    for (const c of map.lootContainers)
      if (doors.some((d) => near(c.position, d))) {
        const n = names.container(c.lootContainer)
        if (n) containers.set(n, (containers.get(n) ?? 0) + 1)
      }
    const noFlea = item.types?.includes('noFlea') ?? false
    const marked = item.normalizedName.includes('marked')
    keys.push({
      id,
      name: names.item(id) || item.normalizedName,
      shortName: names.shortName(id) || names.item(id) || item.normalizedName,
      iconLink: item.iconLink ?? null,
      marked,
      uses: item.properties?.uses ?? null,
      price: item.avg24hPrice || null,
      offers: item.lastOfferCount ?? null,
      rarity: keyRarity(item.lastOfferCount, noFlea, marked),
      doors: locks.map((l) => ({ ...l.position, type: l.lockType })),
      loot: {
        spots: spots.length,
        items: [...items.values()]
          .sort((a, b) => b.price - a.price || b.spots - a.spots)
          .slice(0, 12),
        containers: [...containers]
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
      }
    })
  }
  return keys.sort(
    (a, b) =>
      Number(b.marked) - Number(a.marked) ||
      (b.price ?? 0) - (a.price ?? 0) ||
      a.name.localeCompare(b.name, 'fr')
  )
}

export const RARITY_LABEL: Record<KeyRarity, string> = {
  'tres-rare': 'Très rare',
  rare: 'Rare',
  'peu-courante': 'Peu courante',
  courante: 'Courante'
}
