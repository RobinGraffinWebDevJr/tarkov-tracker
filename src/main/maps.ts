import { app } from 'electron'
import { join } from 'path'
import { mkdir, readFile, stat, writeFile } from 'fs/promises'
import type { Faction, GameMode, MapBoss, MapInfo, MapsData, MapView } from '../shared/types'

const BASE = 'https://json.tarkov.dev'
const LANG = 'fr'
/** Les maps changent rarement (patchs du jeu) */
const DATA_TTL_MS = 6 * 60 * 60 * 1000
const SVG_TTL_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Pose des cartes SVG, reprise de la carte interactive de tarkov.dev
 * (github.com/the-hideout/tarkov-dev, src/data/maps.json : svgPath, svgLayer, coordinateRotation,
 * svgBounds ou bounds). Labo, Labyrinthe et Brise-glace n'existent qu'en tuiles : pas de carte.
 */
const SVG = 'https://assets.tarkov.dev/maps/svg'
const VIEWS: Record<string, MapView> = {
  customs: {
    svgPath: `${SVG}/Customs.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [698, -307],
      [-372, 237]
    ]
  },
  factory: {
    svgPath: `${SVG}/Factory.svg`,
    layer: 'Ground_Floor',
    rotation: 90,
    bounds: [
      [77, -64.5],
      [-65.5, 67.4]
    ]
  },
  woods: {
    svgPath: `${SVG}/Woods.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [646, -914],
      [-761, 442]
    ]
  },
  lighthouse: {
    svgPath: `${SVG}/Lighthouse.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [515, -998],
      [-545, 725]
    ]
  },
  shoreline: {
    svgPath: `${SVG}/Shoreline.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [504, -415],
      [-1056, 618]
    ]
  },
  reserve: {
    svgPath: `${SVG}/Reserve.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [289, -274],
      [-303, 272]
    ]
  },
  interchange: {
    svgPath: `${SVG}/Interchange.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [598, -442],
      [-433, 426]
    ]
  },
  'streets-of-tarkov': {
    svgPath: `${SVG}/StreetsOfTarkov.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [323, -295],
      [-280, 532]
    ]
  },
  'ground-zero': {
    svgPath: `${SVG}/GroundZero.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [249, -124],
      [-99, 364]
    ]
  },
  terminal: {
    svgPath: `${SVG}/Terminal.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [463, -580],
      [-433, 475]
    ]
  }
}
/** Variantes qui partagent la carte d'une autre map */
const ALT_VIEWS: Record<string, string> = {
  'night-factory': 'factory',
  'infected-factory': 'factory',
  'ground-zero-21': 'ground-zero'
}
/** Maps sans intérêt pour un raid normal */
const HIDDEN = new Set(['ground-zero-tutorial'])

interface Pos {
  x: number
  z: number
}
interface RawMap {
  id: string
  name: string
  normalizedName: string
  wiki?: string | null
  raidDuration: number
  players: string
  extracts: { id: string; name: string; faction?: string; position: Pos }[]
  transits: { id: string; description: string; map: string | null; position: Pos }[]
  bosses: { mob: string; spawnChance: number; spawnLocations: { name: string }[] }[]
}
type Translations = Record<string, string>

const dataPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `maps-cache-v3-${mode}.json`)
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
    return JSON.parse(await readFile(dataPath(mode), 'utf-8')) as MapsData
  } catch {
    return null
  }
}

export async function getMaps(mode: GameMode, forceRefresh = false): Promise<MapsData> {
  const cached = await readCache(mode)
  if (cached && !forceRefresh && Date.now() - cached.fetchedAt < DATA_TTL_MS) {
    return { ...cached, fromCache: true }
  }
  try {
    const [raw, tr] = await Promise.all([
      getJson<{ data: { maps: Record<string, RawMap> } }>(`${mode}/maps`),
      getJson<{ data: Translations }>(`${mode}/maps_${LANG}`)
    ])
    const t = tr.data
    const names = new Map(
      Object.values(raw.data.maps).map((m) => [m.id, t[m.name] ?? m.normalizedName])
    )
    const maps: MapInfo[] = Object.values(raw.data.maps)
      .filter((m) => !HIDDEN.has(m.normalizedName) && m.extracts.length + m.transits.length > 0)
      .map((m) => ({
        id: m.id,
        normalizedName: m.normalizedName,
        name: names.get(m.id) ?? m.normalizedName,
        raidDuration: m.raidDuration,
        players: m.players,
        wiki: m.wiki ?? null,
        extracts: m.extracts
          // tarkov.dev donne le même id aux versions PMC et Scav d'un extract (Usine, Bois) :
          // on rend l'id unique, sinon React confond les deux dans la liste
          .map((e, i) => ({
            id: `${e.id}:${i}`,
            name: t[e.name] ?? e.name,
            faction: toFaction(e.faction),
            ...xz(e.position)
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
        transits: m.transits.map((tt) => ({
          id: tt.id,
          name: t[tt.description] ?? tt.description,
          target: tt.map ? (names.get(tt.map) ?? null) : null,
          ...xz(tt.position)
        })),
        bosses: toBosses(m.bosses, t),
        view: viewFor(m.normalizedName)
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))

    const data: MapsData = { mode, maps, fetchedAt: Date.now(), fromCache: false }
    await writeFile(dataPath(mode), JSON.stringify(data))
    return data
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    if (cached) return { ...cached, fromCache: true, error }
    return { mode, maps: [], fetchedAt: 0, fromCache: true, error }
  }
}

/** Seules les clés de VIEWS / ALT_VIEWS comptent : un nom venu du renderer ne peut pas viser autre chose. */
const viewFor = (name: string): MapView | null => {
  const key = Object.hasOwn(ALT_VIEWS, name) ? ALT_VIEWS[name] : name
  return Object.hasOwn(VIEWS, key) ? VIEWS[key] : null
}

const xz = (p: Pos): Pos => ({ x: p.x, z: p.z })

/**
 * Carte SVG en data URL, étages masqués et étirée sur ses coordonnées (preserveAspectRatio none),
 * pour que les marqueurs posés en pourcentage tombent au bon endroit.
 */
export async function getMapImage(normalizedName: string): Promise<string | null> {
  const view = viewFor(normalizedName)
  if (!view) return null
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
      await mkdir(svgDir(), { recursive: true })
      await writeFile(file, svg)
    } catch (e) {
      // Hors ligne : une vieille copie vaut mieux que rien
      svg = await readFile(file, 'utf-8').catch(() => {
        throw e
      })
    }
  }
  const layerStyle = `<style>svg > g:not(#${view.layer}) { display: none }</style>`
  const patched = svg.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => {
    const clean = attrs.replace(/\spreserveAspectRatio="[^"]*"/, '')
    return `<svg${clean} preserveAspectRatio="none">${layerStyle}`
  })
  return `data:image/svg+xml;base64,${Buffer.from(patched).toString('base64')}`
}
