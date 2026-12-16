import { swr } from './swr'
import { app } from 'electron'
import { join } from 'path'
import { mkdir, readFile, stat } from 'fs/promises'
import { writeFileAtomic } from './safejson'
import type { Faction, GameMode, MapBoss, MapInfo, MapsData, MapView } from '../shared/types'
import { gameToTile, isOnMap } from '../shared/mapview.ts'
import {
  ALT_VIEWS,
  TILES,
  VIEWS,
  detailView,
  type TileView,
  type View
} from '../shared/mapviews.ts'
import { floorStyle, floorsByMap, type MapFloor, type UpstreamGroup } from '../shared/floors.ts'
import { MAPS_UPSTREAM_URL } from '../shared/datasources.ts'
import { NO_ITEMS, toFrench } from '../shared/questfr.ts'
import { buildLootIndex } from '../shared/lootspawns.ts'
import { buildMapKeys, type RawKeyItem, type RawKeyMap } from '../shared/mapkeys.ts'

const BASE = 'https://json.tarkov.dev'
const LANG = 'fr'
/** Les maps changent rarement (patchs du jeu) */
const DATA_TTL_MS = 6 * 60 * 60 * 1000
const SVG_TTL_MS = 7 * 24 * 60 * 60 * 1000

/** Maps sans intérêt pour un raid normal */
const HIDDEN = new Set(['ground-zero-tutorial'])

interface Pos {
  x: number
  z: number
}
interface RawMap extends Partial<RawKeyMap> {
  id: string
  name: string
  normalizedName: string
  wiki?: string | null
  raidDuration: number
  players: string
  extracts: { id: string; name: string; faction?: string; position: Pos }[]
  transits: { id: string; description: string; map: string | null; position: Pos }[]
  bosses: { mob: string; spawnChance: number; spawnLocations: { name: string }[] }[]
  spawns?: { position: Pos & { y: number }; sides: string[]; categories: string[] }[]
}
type Translations = Record<string, string>

const dataPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `maps-cache-v9-${mode}.json`)
const svgDir = (): string => join(app.getPath('userData'), 'maps')

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`${path} : HTTP ${res.status}`)
  return (await res.json()) as T
}

const toFaction = (f: string | undefined): Faction =>
  f === 'pmc' || f === 'scav' || f === 'shared' ? f : 'unknown'

function toBosses(raw: RawMap['bosses'], tr: Translations): MapBoss[] {
  // Un boss peut apparaître plusieurs fois (vagues différentes) : on garde la meilleure chance
  const byMob = new Map<string, MapBoss>()
  for (const b of raw) {
    const zones = b.spawnLocations.map((l) => tr[l.name] ?? l.name)
    const prev = byMob.get(b.mob)
    if (prev) {
      prev.chance = Math.max(prev.chance, b.spawnChance)
      for (const z of zones) if (!prev.zones.includes(z)) prev.zones.push(z)
    } else {
      byMob.set(b.mob, { id: b.mob, name: tr[b.mob] ?? b.mob, chance: b.spawnChance, zones })
    }
  }
  return [...byMob.values()].sort((a, b) => b.chance - a.chance)
}

async function readCache(mode: GameMode): Promise<MapsData | null> {
  try {
    const data = JSON.parse(await readFile(dataPath(mode), 'utf-8')) as MapsData
    // La pose des cartes vient du code, pas du cache : une mise à jour de l'appli s'applique tout de suite
    return {
      ...data,
      maps: data.maps.map((m) => ({
        ...m,
        view: publicView(viewFor(m.normalizedName), m.normalizedName)
      }))
    }
  } catch {
    return null
  }
}

/**
 * Hauteurs des étages : lues dans la carte interactive de tarkov.dev, pas recopiées ici. Sans
 * elles, les cartes restent utilisables, seul le choix des étages manque.
 */
async function fetchFloors(): Promise<Map<string, MapFloor[]>> {
  try {
    const res = await fetch(MAPS_UPSTREAM_URL, { signal: AbortSignal.timeout(8_000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return floorsByMap((await res.json()) as UpstreamGroup[], (name) => {
      const view = viewFor(name)
      if (!view) return undefined
      return 'tiles' in view ? view.tiles.paths : null
    })
  } catch {
    // hors ligne ou format changé
    return new Map()
  }
}

async function fetchMaps(mode: GameMode): Promise<MapsData> {
  type ItemsFile = { data: { items: Record<string, RawKeyItem & { basePrice?: number }> } }
  const [raw, tr, itemsFile, itemsTrFile, floors] = await Promise.all([
    getJson<{ data: { maps: Record<string, RawMap> } }>(`${mode}/maps`),
    getJson<{ data: Translations }>(`${mode}/maps_${LANG}`),
    // Clés et loot sont un plus : sans les objets, la carte (extracts, transits, boss) reste utilisable
    getJson<ItemsFile>(`${mode}/items`).catch(() => null),
    getJson<{ data: Translations }>(`${mode}/items_${LANG}`).catch(() => null),
    fetchFloors()
  ])
  const itemsOk = itemsFile !== null && itemsTrFile !== null
  const items: ItemsFile = itemsFile ?? { data: { items: {} } }
  const itemsTr = itemsTrFile ?? { data: {} }
  const keyItems = new Map(
    Object.values(items.data.items)
      .filter((i) => i.types?.includes('keys'))
      .map((i) => [i.id, i])
  )
  const keyNames = {
    item: (id: string): string => itemsTr.data[`${id} Name`] ?? '',
    shortName: (id: string): string => itemsTr.data[`${id} ShortName`] ?? '',
    price: (id: string): number => items.data.items[id]?.basePrice ?? 0,
    container: (id: string): string => tr.data[`${id} Name`] ?? ''
  }
  // Ce que maps_fr laisse en anglais (lieux récents, transits) est traduit en plus
  const t: Translations = Object.fromEntries(
    Object.entries(tr.data).map(([k, v]) => [k, toFrench(v, NO_ITEMS)])
  )
  const names = new Map(
    Object.values(raw.data.maps).map((m) => [m.id, t[m.name] ?? m.normalizedName])
  )
  const maps: MapInfo[] = Object.values(raw.data.maps)
    .filter((m) => !HIDDEN.has(m.normalizedName) && m.extracts.length + m.transits.length > 0)
    .map((m) => {
      const base = publicView(viewFor(m.normalizedName), m.normalizedName)
      const own = floors.get(viewKey(m.normalizedName))
      const view = base && own ? { ...base, floors: own } : base
      // Extracts et transits d'une autre map, placés loin hors de la carte : ignorés
      const onMap = (p: Pos): boolean => isOnMap(view, p.x, p.z)
      return {
        id: m.id,
        normalizedName: m.normalizedName,
        name: names.get(m.id) ?? m.normalizedName,
        raidDuration: m.raidDuration,
        players: m.players,
        wiki: m.wiki ?? null,
        extracts: m.extracts
          .filter((e) => onMap(e.position))
          // tarkov.dev donne le même id aux versions PMC et Scav d'un extract (Usine, Bois) :
          // on rend l'id unique, sinon React confond les deux dans la liste
          .map((e, i) => ({
            id: `${e.id}:${i}`,
            name: t[e.name] ?? e.name,
            faction: toFaction(e.faction),
            ...xz(e.position)
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
        transits: m.transits
          .filter((tt) => onMap(tt.position))
          .map((tt) => ({
            id: tt.id,
            name: t[tt.description] ?? tt.description,
            target: tt.map ? (names.get(tt.map) ?? null) : null,
            ...xz(tt.position)
          })),
        bosses: toBosses(m.bosses, t),
        keys: buildMapKeys(
          {
            locks: m.locks ?? [],
            lootLoose: m.lootLoose ?? [],
            lootContainers: m.lootContainers ?? []
          },
          keyItems,
          keyNames,
          (p) => isOnMap(view, p.x, p.z)
        ),
        loot: buildLootIndex(
          m.lootLoose ?? [],
          (id) => ({
            name: keyNames.item(id),
            shortName: keyNames.shortName(id),
            iconLink: items.data.items[id]?.iconLink ?? null,
            price: keyNames.price(id),
            markedOnly: items.data.items[id]?.types?.includes('markedOnly') ?? false
          }),
          (p) => isOnMap(view, p.x, p.z),
          (m.locks ?? []).filter((l) => keyItems.has(l.key))
        ),
        spawns: (m.spawns ?? [])
          .filter(
            (s) =>
              s.categories.includes('player') &&
              (s.sides.includes('pmc') || s.sides.includes('all')) &&
              onMap(s.position)
          )
          .map((s) => ({ x: s.position.x, y: s.position.y, z: s.position.z })),
        view
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))

  const data: MapsData = { mode, maps, fetchedAt: Date.now(), fromCache: false }
  // Sans les objets, pas de cache : le prochain appel réessaie au lieu de garder 6 h de clés vides
  if (itemsOk) await writeFileAtomic(dataPath(mode), JSON.stringify(data))
  return data
}

export const getMaps = (mode: GameMode, forceRefresh = false): Promise<MapsData> =>
  swr({
    kind: 'maps',
    mode,
    force: forceRefresh,
    ttl: DATA_TTL_MS,
    read: () => readCache(mode),
    fetch: () => fetchMaps(mode),
    empty: (error) => ({ mode, maps: [], fetchedAt: 0, fromCache: true, error })
  })

const viewKey = (name: string): string => (Object.hasOwn(ALT_VIEWS, name) ? ALT_VIEWS[name] : name)

/** Seules les clés de VIEWS / ALT_VIEWS comptent : un nom venu du renderer ne peut pas viser autre chose. */
const viewFor = (name: string): View | null => {
  const key = viewKey(name)
  return Object.hasOwn(VIEWS, key) ? VIEWS[key] : null
}

const xz = (p: Pos): Pos => ({ x: p.x, z: p.z })

/** Ce que le renderer a besoin de savoir pour poser les repères */
const publicView = (v: View | null, name: string): MapView | null =>
  v && {
    rotation: v.rotation,
    bounds: v.bounds,
    ...(v.levels ? { levels: v.levels } : {}),
    ...(detailView(viewKey(name), v) ? { detail: true } : {})
  }

/**
 * Carte SVG en data URL, étages masqués et étirée sur ses coordonnées (preserveAspectRatio none),
 * pour que les marqueurs posés en pourcentage tombent au bon endroit.
 */
export async function getMapImage(
  normalizedName: string,
  level = 0,
  detailed = false,
  layer: string | null = null
): Promise<string | null> {
  const view = viewFor(normalizedName)
  if (!view) return null
  const detail = detailed ? detailView(viewKey(normalizedName), view) : null
  if (detail) return tileImage(detail, 0)
  if ('tiles' in view) return tileImage(view, level)
  const file = join(svgDir(), view.svgPath.split('/').pop() ?? 'map.svg')
  let svg: string | null = null
  try {
    if (Date.now() - (await stat(file)).mtimeMs < SVG_TTL_MS) svg = await readFile(file, 'utf-8')
  } catch {
    // pas encore en cache
  }
  if (!svg) {
    try {
      const res = await fetch(view.svgPath, { signal: AbortSignal.timeout(60_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      svg = await res.text()
      await writeFileAtomic(file, svg).catch(() => undefined)
    } catch (e) {
      // Hors ligne : une vieille copie vaut mieux que rien
      svg = await readFile(file, 'utf-8').catch(() => {
        throw e
      })
    }
  }
  const layerStyle = floorStyle(view.layer, layer)
  const patched = svg.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => {
    const clean = attrs.replace(/\spreserveAspectRatio="[^"]*"/, '')
    return `<svg${clean} preserveAspectRatio="none">${layerStyle}`
  })
  return `data:image/svg+xml;base64,${Buffer.from(patched).toString('base64')}`
}

const TILE_TTL_MS = 30 * 24 * 60 * 60 * 1000
const tileImages = new Map<string, Promise<string | null>>()
/** Une image assemblée pèse jusqu'à ~17 Mo : on n'en garde que les dernières vues */
const TILE_IMAGES_MAX = 4

/**
 * Carte en tuiles : les tuiles qui couvrent bounds, assemblées dans un SVG (data URL) recadré sur
 * bounds. Tuiles en cache disque, image en cache mémoire.
 */
function tileImage(view: TileView, level: number): Promise<string | null> {
  const lvl = Number.isInteger(level) && level >= 0 && level < view.tiles.paths.length ? level : 0
  const key = `${view.tiles.key}:${lvl}`
  let p = tileImages.get(key)
  if (!p) {
    p = buildTileImage(view, lvl).catch((e) => {
      tileImages.delete(key)
      throw e
    })
    tileImages.set(key, p)
    while (tileImages.size > TILE_IMAGES_MAX) tileImages.delete(tileImages.keys().next().value!)
  } else {
    // Remise en fin de file : la plus récemment vue est gardée le plus longtemps
    tileImages.delete(key)
    tileImages.set(key, p)
  }
  return p
}

async function buildTileImage(view: TileView, level: number): Promise<string | null> {
  const t = view.tiles
  const scale = 2 ** t.zoom
  const corners = view.bounds.map(([x, z]) => gameToTile(t, x, z))
  const x0 = Math.min(...corners.map((c) => c.px)) * scale
  const x1 = Math.max(...corners.map((c) => c.px)) * scale
  const y0 = Math.min(...corners.map((c) => c.py)) * scale
  const y1 = Math.max(...corners.map((c) => c.py)) * scale
  const T = t.tileSize
  const clamp = (n: number): number => Math.min(scale - 1, Math.max(0, n))
  const jobs: { x: number; y: number }[] = []
  for (let x = clamp(Math.floor(x0 / T)); x <= clamp(Math.ceil(x1 / T) - 1); x++)
    for (let y = clamp(Math.floor(y0 / T)); y <= clamp(Math.ceil(y1 / T) - 1); y++)
      jobs.push({ x, y })

  const dir = join(svgDir(), 'tiles', t.paths[level].replace(/[^a-z0-9_-]/gi, '_'), String(t.zoom))
  await mkdir(dir, { recursive: true })
  const images: string[] = []
  let failed = 0
  const run = async (job: { x: number; y: number }): Promise<void> => {
    const png = await tile(
      `${TILES}/${t.paths[level]}/${t.zoom}/${job.x}/${job.y}.png`,
      join(dir, `${job.x}_${job.y}.png`)
    )
    if (!png) {
      failed++
      return
    }
    images.push(
      `<image x="${job.x * T}" y="${job.y * T}" width="${T}" height="${T}" href="data:image/png;base64,${png.toString('base64')}"/>`
    )
  }
  // 8 téléchargements à la fois
  const queue = [...jobs]
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let j = queue.shift(); j; j = queue.shift()) await run(j)
    })
  )
  if (images.length === 0 || failed > jobs.length / 2) throw new Error('Tuiles injoignables')
  const w = x1 - x0
  const h = y1 - y0
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.round(w)}" height="${Math.round(h)}" preserveAspectRatio="none">${images.join('')}</svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

/** Une tuile : cache disque, sinon téléchargement ; null si elle n'existe pas */
async function tile(url: string, file: string): Promise<Buffer | null> {
  try {
    if (Date.now() - (await stat(file)).mtimeMs < TILE_TTL_MS) return await readFile(file)
  } catch {
    // pas encore en cache
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    await writeFileAtomic(file, buf).catch(() => undefined)
    return buf
  } catch {
    // Hors ligne : une vieille copie vaut mieux que rien
    return readFile(file).catch(() => null)
  }
}
