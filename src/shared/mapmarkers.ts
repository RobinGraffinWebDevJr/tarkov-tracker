import type { MapKey, MapLootItem } from './types.ts'

/** Repère posé sur une carte */
export interface Marker {
  id: string
  /** Repères d'un même objectif : mis en évidence ensemble */
  group?: string
  name: string
  /** Texte affiché quand le repère est sélectionné */
  detail?: string
  /** Libellé affiché seulement quand le repère est sélectionné (loot : des centaines de points) */
  quiet?: boolean
  cls: string
  /** Texte court dans le repère (numéro d'étape du tracé) */
  badge?: string
  x: number
  z: number
}

/** Portes de la clé choisie depuis la page Clés (aucun calque : la carte reste lisible) */
export function keyMarkers(keys: MapKey[], keyId: string | undefined): Marker[] {
  return keys
    .filter((k) => k.id === keyId)
    .flatMap((k) =>
      k.doors.map((d, i) => ({
        id: `${k.id}:d${i}`,
        group: `key:${k.id}`,
        name: k.shortName,
        detail: `${k.name} : ${d.type === 'container' ? 'conteneur' : 'porte'}`,
        cls: k.marked ? 'key marked' : 'key',
        x: d.x,
        z: d.z
      }))
    )
}

/** Points d'apparition de l'objet choisi depuis la page Loot */
export function lootMarkers(
  loot: MapLootItem[],
  itemId: string | undefined,
  keys: MapKey[]
): Marker[] {
  const item = loot.find((i) => i.id === itemId)
  if (!item) return []
  const byId = new Map(keys.map((k) => [k.id, k]))
  return item.spots.map((p, i) => {
    const needed = (p.keys ?? []).map((id) => byId.get(id)).filter((k) => !!k)
    return {
      // Pas de groupe : chaque point se sélectionne seul, sinon un clic les met tous en évidence
      id: `loot:${item.id}:${i}`,
      quiet: true,
      name: item.shortName,
      detail: needed.length
        ? `${item.name} : peut apparaître derrière une porte à clé (${needed.map((k) => k.name).join(', ')})`
        : `${item.name} : peut apparaître ici, sans clé (sans probabilité connue)`,
      cls: needed.length ? 'loot locked' : 'loot',
      x: p.x,
      z: p.z
    }
  })
}
