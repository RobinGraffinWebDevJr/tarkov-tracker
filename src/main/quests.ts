import { swr } from './swr'
import { toRewards, type RawRewards } from '../shared/questrewards'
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
import { frItemContext, toFrench, type FrContext } from '../shared/questfr'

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
  experience?: number
  finishRewards?: RawRewards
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
  join(app.getPath('userData'), `quests-cache-v8-${mode}.json`)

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
  fr: FrContext,
  mobName: (id: string) => string
): QuestObjective {
  const needs = objectiveNeeds(o, nameOf, mobName)
  return {
    id: o.id,
    // tarkov.dev laisse encore une partie des objectifs en anglais : on traduit ce qui reste
    text: toFrench(tr[o.description] ?? o.description, fr),
    type: o.type,
    optional: !!o.optional,
    ...(needs.length ? { needs } : {}),
    ...(o.requiredKeys?.length ? { requiredKeys: o.requiredKeys } : {}),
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
    // Quantité (40 éliminations, 5 000 dollars…) et maps : le texte du jeu ne les contient pas
    ...(o.count && o.count > 1 ? { count: o.count } : {}),
    ...(o.maps?.length ? { maps: o.maps } : {}),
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

async function fetchQuests(mode: GameMode): Promise<QuestsData> {
  const [tasks, tasksTr, traders, tradersTr, itemsTr, itemsEn, mapsTr, hideout, hideoutTr] =
    await Promise.all([
      getJson<{ data: { tasks: Record<string, RawTask> } }>(`${mode}/tasks`),
      getJson<{ data: Translations }>(`${mode}/tasks_${LANG}`),
      getJson<{ data: Record<string, RawTrader> }>(`${mode}/traders`),
      getJson<{ data: Translations }>(`${mode}/traders_${LANG}`),
      getJson<{ data: Translations }>(`${mode}/items_${LANG}`),
      getJson<{ data: Translations }>(`${mode}/items_en`),
      // Noms français des cibles (boss, gardes, renégats…), indexés par leur identifiant
      getJson<{ data: Translations }>(`${mode}/maps_${LANG}`),
      // Zones de la planque : nom de la zone qui débloque une recette
      getJson<{ data: Record<string, { name: string }> }>(`${mode}/hideout`),
      getJson<{ data: Translations }>(`${mode}/hideout_${LANG}`)
    ])
  // Nom anglais d'un objet → nom français, pour les objectifs restés en anglais
  const fr = frItemContext(
    Object.entries(itemsEn.data)
      .filter(([k]) => k.endsWith(' Name'))
      .map(([k, en]): [string, string | undefined] => [en, itemsTr.data[k]])
  )
  const nameOf = (id: string): string => itemsTr.data[`${id} Name`] ?? ''
  const tr = tasksTr.data
  const traderName = (id: string): string => {
    const t = traders.data[id]
    return t ? (tradersTr.data[t.name] ?? t.name) : ''
  }
  const stationName = (id: string): string => {
    const s = hideout.data[id]
    return s ? (hideoutTr.data[s.name] ?? s.name) : ''
  }
  const mobName = (id: string): string => mapsTr.data[id] ?? ''
  const quests: Quest[] = Object.values(tasks.data.tasks).map((t) => {
    const needs = (t.neededKeys ?? []).flatMap((k) => keyNeeds([k.keys], nameOf))
    const raw = tr[t.name] ?? t.name
    const name = toFrench(raw, fr)
    const rewards = toRewards(t.finishRewards, t.experience, {
      item: nameOf,
      trader: traderName,
      station: stationName
    })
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
      objectives: t.objectives.map((o) => toObjective(o, tr, nameOf, fr, mobName)),
      ...(rewards ? { rewards } : {})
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
}

export const getQuests = (mode: GameMode, forceRefresh = false): Promise<QuestsData> =>
  swr({
    kind: 'quests',
    mode,
    force: forceRefresh,
    ttl: DATA_TTL_MS,
    read: () => readCache(mode),
    fetch: () => fetchQuests(mode),
    empty: (error) => ({ mode, quests: [], traders: [], fetchedAt: 0, fromCache: true, error })
  })
