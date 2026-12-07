import { app } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import type {
  GameMode,
  Quest,
  QuestFaction,
  QuestObjective,
  QuestsData,
  Trader
} from '../shared/types'
import { keyNeeds, objectiveNeeds, type NeedsInput } from '../shared/questneeds'
import { toFrench, type FrContext } from '../shared/questfr'

const BASE = 'https://json.tarkov.dev'
const LANG = 'fr'
const DATA_TTL_MS = 6 * 60 * 60 * 1000

interface Pos {
  x: number
  y: number
  z: number
}
interface RawObjective extends NeedsInput {
  id: string
  description: string
  type: string
  optional?: boolean
  zones?: { map: string; position: Pos; outline?: Pos[] }[] | null
  possibleLocations?: { map: string; positions: Pos[] }[] | null
  items?: string[]
  markerItem?: string
  count?: number
  foundInRaid?: boolean
  maps?: string[]
}

/** Objectifs qui demandent d'avoir l'objet sur soi : à le remettre, le poser ou le marquer avec */
const ITEM_OBJECTIVES = new Set(['giveItem', 'plantItem', 'mark'])
interface RawTask {
  id: string
  name: string
  trader: string
  wikiLink?: string | null
  minPlayerLevel: number
  factionName: string
  kappaRequired?: boolean
  lightkeeperRequired?: boolean
  map?: string | null
  neededKeys?: { keys: string[] }[] | null
  taskRequirements: { task: string; status: string[] }[]
  objectives: RawObjective[]
}
interface RawTrader {
  id: string
  name: string
  imageLink?: string | null
}
type Translations = Record<string, string>

const dataPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `quests-cache-v4-${mode}.json`)

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`${path} : HTTP ${res.status}`)
  return (await res.json()) as T
}

const toFaction = (f: string): QuestFaction => (f === 'BEAR' || f === 'USEC' ? f : 'Any')

function toObjective(
  o: RawObjective,
  tr: Translations,
  nameOf: (id: string) => string,
  fr: FrContext
): QuestObjective {
  const needs = objectiveNeeds(o, nameOf)
  return {
    id: o.id,
    // tarkov.dev laisse encore une partie des objectifs en anglais : on traduit ce qui reste
    text: toFrench(tr[o.description] ?? o.description, fr),
    type: o.type,
    optional: !!o.optional,
    ...(needs.length ? { needs } : {}),
    zones: (o.zones ?? [])
      .filter((z) => z.outline && z.outline.length >= 3)
      .map((z) => ({
        map: z.map,
        outline: (z.outline ?? []).map((p) => ({ x: p.x, z: p.z })),
        x: z.position.x,
        y: z.position.y,
        z: z.position.z
      })),
    points: (o.possibleLocations ?? []).flatMap((l) =>
      l.positions.map((p) => ({ map: l.map, x: p.x, y: p.y, z: p.z }))
    ),
    ...(ITEM_OBJECTIVES.has(o.type)
      ? {
          items: o.type === 'mark' && o.markerItem ? [o.markerItem] : (o.items ?? []),
          count: o.count ?? 1,
          foundInRaid: !!o.foundInRaid,
          maps: o.maps ?? []
        }
      : {})
  }
}

async function readCache(mode: GameMode): Promise<QuestsData | null> {
  try {
    return JSON.parse(await readFile(dataPath(mode), 'utf-8')) as QuestsData
  } catch {
    return null
  }
}

export async function getQuests(mode: GameMode, forceRefresh = false): Promise<QuestsData> {
  const cached = await readCache(mode)
  if (cached && !forceRefresh && Date.now() - cached.fetchedAt < DATA_TTL_MS) {
    return { ...cached, fromCache: true }
  }
  try {
    const [tasks, tasksTr, traders, tradersTr, itemsTr, itemsEn] = await Promise.all([
      getJson<{ data: { tasks: Record<string, RawTask> } }>(`${mode}/tasks`),
      getJson<{ data: Translations }>(`${mode}/tasks_${LANG}`),
      getJson<{ data: Record<string, RawTrader> }>(`${mode}/traders`),
      getJson<{ data: Translations }>(`${mode}/traders_${LANG}`),
      getJson<{ data: Translations }>(`${mode}/items_${LANG}`),
      getJson<{ data: Translations }>(`${mode}/items_en`)
    ])
    // Nom anglais d'un objet → nom français, pour les objectifs restés en anglais
    const itemFr = new Map<string, string>()
    for (const [k, en] of Object.entries(itemsEn.data))
      if (k.endsWith(' Name') && itemsTr.data[k] && itemsTr.data[k] !== en)
        itemFr.set(en, itemsTr.data[k])
    const fr: FrContext = { item: (en) => itemFr.get(en) ?? null }
    const nameOf = (id: string): string => itemsTr.data[`${id} Name`] ?? ''
    const tr = tasksTr.data
    const quests: Quest[] = Object.values(tasks.data.tasks).map((t) => {
      const needs = (t.neededKeys ?? []).flatMap((k) => keyNeeds([k.keys], nameOf))
      const raw = tr[t.name] ?? t.name
      const name = toFrench(raw, fr)
      return {
        id: t.id,
        name,
        ...(name !== raw ? { nameEn: raw } : {}),
        traderId: t.trader,
        minLevel: t.minPlayerLevel,
        faction: toFaction(t.factionName),
        kappa: !!t.kappaRequired,
        lightkeeper: !!t.lightkeeperRequired,
        wiki: t.wikiLink ?? null,
        map: t.map ?? null,
        requires: t.taskRequirements.map((r) => ({ id: r.task, status: r.status })),
        ...(needs.length ? { needs } : {}),
        objectives: t.objectives.map((o) => toObjective(o, tr, nameOf, fr))
      }
    })
    // Ordre du jeu (celui du fichier), seulement les marchands qui donnent des quêtes
    const withQuests = new Set(quests.map((q) => q.traderId))
    const traderList: Trader[] = Object.values(traders.data)
      .filter((t) => withQuests.has(t.id))
      .map((t) => ({
        id: t.id,
        name: tradersTr.data[t.name] ?? t.name,
        imageLink: t.imageLink ?? null
      }))

    const data: QuestsData = {
      mode,
      quests,
      traders: traderList,
      fetchedAt: Date.now(),
      fromCache: false
    }
    await writeFile(dataPath(mode), JSON.stringify(data))
    return data
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    if (cached) return { ...cached, fromCache: true, error }
    return { mode, quests: [], traders: [], fetchedAt: 0, fromCache: true, error }
  }
}
