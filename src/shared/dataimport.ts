import { EXPORTED_LOCAL_KEYS } from './dataexport.ts'
import { restoreLogData, type LogData } from './logdata.ts'
import type { PriceAlert } from './pricealerts.ts'
import type { Sale } from './sales.ts'
import { normalizeStoryProgress, type StoryProgress } from './story/model.ts'
import { emptyProgress, type GameMode, type Progress, type QuestProgress } from './types.ts'

/**
 * Relecture d'un fichier écrit par « Exporter mes données » : lecture prudente (le fichier a pu être
 * modifié, tronqué ou venir d'ailleurs) et comparaison avec ce que l'appli a déjà. Une partie absente
 * ou illisible vaut « pas dans le fichier » : la progression en place n'est alors pas touchée.
 */
export const EXPORT_FORMAT = 1
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024

export interface ModeData {
  hideout?: Progress
  quests?: QuestProgress
  story?: StoryProgress
  gameLog?: LogData
  sales?: Sale[]
  priceAlerts?: PriceAlert[]
  /** Listes de l'interface propres au mode : quêtes prévues ou masquées, clés possédées */
  plannedQuests?: string[]
  ownedKeys?: string[]
  hiddenQuests?: string[]
}

export interface ImportData {
  exportedAt: string | null
  version: string | null
  pvp: ModeData
  pve: ModeData
  lists: Record<string, string[]>
  /** Parties présentes dans le fichier mais illisibles */
  ignored: string[]
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []
/** Plafond d'une quantité ou d'un niveau importé */
const MAX_COUNT = 1_000_000_000
const counts = (v: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries(isObj(v) ? v : {}).filter(
      (e): e is [string, number] =>
        typeof e[1] === 'number' && Number.isSafeInteger(e[1]) && e[1] >= 0 && e[1] <= MAX_COUNT
    )
  )

function hideoutOf(v: unknown): Progress | undefined {
  if (!isObj(v) || !isObj(v.stationLevels)) return undefined
  return {
    ...emptyProgress(),
    stationLevels: counts(v.stationLevels),
    inventory: counts(v.inventory)
  }
}

function questsOf(v: unknown): QuestProgress | undefined {
  if (!isObj(v) || !Array.isArray(v.done) || !Array.isArray(v.active)) return undefined
  const level = Number(v.level)
  const done = strings(v.done)
  return {
    level: Number.isInteger(level) && level >= 1 && level <= 79 ? level : 1,
    faction: v.faction === 'BEAR' ? 'BEAR' : 'USEC',
    done,
    active: strings(v.active).filter((id) => !done.includes(id))
  }
}

const storyOf = (v: unknown): StoryProgress | undefined =>
  isObj(v) && Array.isArray(v.done) ? normalizeStoryProgress(v) : undefined

function logOf(v: unknown): LogData | undefined {
  if (!isObj(v) || v.version !== 1 || !Array.isArray(v.raids)) return undefined
  // restoreLogData vérifie les listes et `pending.open` (une entrée abîmée ferait planter la page)
  // L'empreinte du compte et l'état de travail d'un fichier ne sont jamais repris : ils se reconstruisent
  const { accountHash: _a, pending: _p, ...rest } = restoreLogData(v)
  void _a
  void _p
  return restoreLogData(rest)
}

/** Ventes et alertes : on garde les entrées qui ont de quoi être affichées et surveillées */
function entriesOf<T>(v: unknown, numbers: string[], optional: string[] = []): T[] | undefined {
  if (!Array.isArray(v)) return undefined
  return v.filter(
    (e) =>
      isObj(e) &&
      typeof e.id === 'string' &&
      typeof e.itemId === 'string' &&
      typeof e.name === 'string' &&
      numbers.every((k) => typeof e[k] === 'number') &&
      optional.every((k) => e[k] === null || typeof e[k] === 'number')
  ) as T[]
}

const LIST_NAMES = ['plannedQuests', 'ownedKeys', 'hiddenQuests'] as const
const LIST_LABEL = {
  plannedQuests: 'quêtes prévues',
  ownedKeys: 'clés possédées',
  hiddenQuests: 'quêtes masquées sur la carte'
}

export function parseExport(text: string): ImportData {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Ce fichier n’est pas un JSON lisible (abîmé ou incomplet).')
  }
  if (!isObj(raw) || raw.app !== 'tarkov-tracker')
    throw new Error('Ce fichier ne vient pas de « Exporter mes données » de Tarkov Tracker.')
  if (typeof raw.format !== 'number' || raw.format > EXPORT_FORMAT)
    throw new Error('Ce fichier vient d’une version plus récente de l’appli : mets-la à jour.')

  const ignored: string[] = []
  const read = <T>(
    v: unknown,
    parse: (v: unknown) => T | undefined,
    name: string
  ): T | undefined => {
    if (v === undefined || v === null) return undefined
    const out = parse(v)
    if (out === undefined) ignored.push(name)
    return out
  }
  const sales = isObj(raw.sales) ? raw.sales : {}
  const alerts = isObj(raw.priceAlerts) ? raw.priceAlerts : {}
  const modeData = (key: 'pvp' | 'pve', mode: GameMode): ModeData => {
    const m = isObj(raw[key]) ? raw[key] : {}
    const label = key === 'pvp' ? 'PvP' : 'PvE'
    return {
      hideout: read(m.hideout, hideoutOf, `planque ${label}`),
      quests: read(m.quests, questsOf, `quêtes ${label}`),
      story: read(m.story, storyOf, `histoire ${label}`),
      gameLog: read(m.gameLog, logOf, `journal de jeu ${label}`),
      sales: read(
        sales[mode],
        (v) => entriesOf<Sale>(v, ['quantity', 'target']),
        `ventes ${label}`
      ),
      priceAlerts: read(
        alerts[mode],
        (v) => entriesOf<PriceAlert>(v, [], ['target', 'dropPercent']),
        `alertes ${label}`
      )
    }
  }
  const lists: Record<string, string[]> = {}
  if (isObj(raw.lists))
    for (const key of EXPORTED_LOCAL_KEYS)
      if (Array.isArray(raw.lists[key])) lists[key] = strings(raw.lists[key])

  const pvp = modeData('pvp', 'regular')
  const pve = modeData('pve', 'pve')
  for (const [m, suffix] of [
    [pvp, 'regular'],
    [pve, 'pve']
  ] as const)
    for (const name of LIST_NAMES) m[name] = lists[`${name}-${suffix}`]
  const data: ImportData = {
    exportedAt:
      typeof raw.exportedAt === 'string' && !Number.isNaN(Date.parse(raw.exportedAt))
        ? raw.exportedAt
        : null,
    version: typeof raw.version === 'string' ? raw.version : null,
    pvp,
    pve,
    lists,
    ignored
  }
  if (
    !Object.keys(lists).length &&
    ![...Object.values(data.pvp), ...Object.values(data.pve)].some((v) => v !== undefined)
  )
    throw new Error('Ce fichier ne contient aucune donnée exploitable.')
  return data
}

/** Listes à écrire pour les modes choisis (les favoris, communs, suivent l'un ou l'autre) */
export function listsFor(
  lists: Record<string, string[]>,
  modes: { pvp: boolean; pve: boolean }
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(lists).filter(([key]) =>
      key.endsWith('-regular')
        ? modes.pvp
        : key.endsWith('-pve')
          ? modes.pve
          : modes.pvp || modes.pve
    )
  )
}

export interface Change {
  gained: string[]
  lost: string[]
}

const change = (before: string[], after: string[]): Change => ({
  gained: after.filter((x) => !before.includes(x)),
  lost: before.filter((x) => !after.includes(x))
})

/** Résumé d'une progression, pour que le joueur la reconnaisse */
export interface Snapshot {
  level: number | null
  faction: string | null
  questsDone: number
  questsActive: number
  stations: number
  stationLevels: number
  items: number
  storySteps: number
  raids: number
  sales: number
  alerts: number
}

export function snapshot(d: ModeData): Snapshot {
  const levels = Object.values(d.hideout?.stationLevels ?? {}).filter((n) => n > 0)
  return {
    level: d.quests?.level ?? null,
    faction: d.quests?.faction ?? null,
    questsDone: d.quests?.done.length ?? 0,
    questsActive: d.quests?.active.length ?? 0,
    stations: levels.length,
    stationLevels: levels.reduce((a, b) => a + b, 0),
    items: Object.values(d.hideout?.inventory ?? {}).filter((n) => n > 0).length,
    storySteps: d.story?.done.length ?? 0,
    raids: d.gameLog?.raids.length ?? 0,
    sales: d.sales?.length ?? 0,
    alerts: d.priceAlerts?.length ?? 0
  }
}

export interface ModeDiff {
  quests: Change
  active: Change
  stations: { id: string; from: number; to: number }[]
  items: number
  story: Change
  /** Valeurs qui changent, hors listes ci-dessus : « niveau », « faction », « ventes »… */
  values: { label: string; from: string; to: string }[]
  identical: boolean
  /** L'import ferait disparaître quelque chose que l'appli a aujourd'hui */
  loses: boolean
}

/**
 * Ce que l'import changerait pour un mode : seules les parties présentes dans le fichier comptent,
 * les autres restent telles quelles.
 */
/** Ce que le joueur a saisi, sans l'état recalculé à chaque relevé des prix */
const saleKey = (s: Sale): string => `${s.itemId}:${s.quantity}:${s.target}`
const alertKey = (a: PriceAlert): string => `${a.itemId}:${a.target}:${a.dropPercent}`

export function diffMode(current: ModeData, file: ModeData): ModeDiff {
  const after: ModeData = { ...current }
  for (const [k, v] of Object.entries(file)) if (v !== undefined) Object.assign(after, { [k]: v })
  const a = snapshot(current)
  const b = snapshot(after)

  const quests = change(current.quests?.done ?? [], after.quests?.done ?? [])
  const active = change(current.quests?.active ?? [], after.quests?.active ?? [])
  const story = change(current.story?.done ?? [], after.story?.done ?? [])
  const from = current.hideout?.stationLevels ?? {}
  const to = after.hideout?.stationLevels ?? {}
  const stations = [...new Set([...Object.keys(from), ...Object.keys(to)])]
    .map((id) => ({ id, from: from[id] ?? 0, to: to[id] ?? 0 }))
    .filter((s) => s.from !== s.to)
  const had = current.hideout?.inventory ?? {}
  const has = after.hideout?.inventory ?? {}
  const itemIds = [...new Set([...Object.keys(had), ...Object.keys(has)])]
  const items = itemIds.filter((id) => (had[id] ?? 0) !== (has[id] ?? 0)).length

  const labels: [keyof Snapshot, string][] = [
    ['level', 'niveau'],
    ['faction', 'faction'],
    ['raids', 'raids du journal'],
    ['sales', 'ventes suivies'],
    ['alerts', 'alertes de prix']
  ]
  const values = labels
    .filter(([k]) => a[k] !== b[k])
    .map(([k, label]) => ({ label, from: String(a[k] ?? '—'), to: String(b[k] ?? '—') }))

  // Listes, choix d'histoire, ventes et alertes : un contenu différent à nombre égal compte aussi
  let listsLost = false
  for (const name of LIST_NAMES) {
    const c = change(current[name] ?? [], after[name] ?? [])
    if (!c.gained.length && !c.lost.length) continue
    listsLost ||= c.lost.length > 0
    values.push({
      label: LIST_LABEL[name],
      from: String(current[name]?.length ?? 0),
      to: String(after[name]?.length ?? 0)
    })
  }
  const choices = current.story?.choices ?? {}
  const nextChoices = after.story?.choices ?? {}
  const choicesLost = Object.entries(choices).some(([k, v]) => nextChoices[k] !== v)
  const same = (x: unknown, y: unknown): boolean => JSON.stringify(x) === JSON.stringify(y)
  const contents: [string, unknown, unknown][] = [
    ['choix d’histoire', choices, nextChoices],
    ['repères d’histoire', current.story?.pins ?? {}, after.story?.pins ?? {}],
    ['détail des ventes', current.sales?.map(saleKey) ?? [], after.sales?.map(saleKey) ?? []],
    [
      'détail des alertes',
      current.priceAlerts?.map(alertKey) ?? [],
      after.priceAlerts?.map(alertKey) ?? []
    ]
  ]
  for (const [label, x, y] of contents)
    if (!same(x, y)) values.push({ label, from: 'actuel', to: 'celui du fichier' })

  const loses =
    listsLost ||
    choicesLost ||
    quests.lost.length > 0 ||
    story.lost.length > 0 ||
    stations.some((s) => s.to < s.from) ||
    itemIds.some((id) => (has[id] ?? 0) < (had[id] ?? 0)) ||
    (a.level !== null && b.level !== null && b.level < a.level) ||
    b.raids < a.raids ||
    b.sales < a.sales ||
    b.alerts < a.alerts
  const identical =
    !values.length &&
    !stations.length &&
    !items &&
    [quests, active, story].every((c) => !c.gained.length && !c.lost.length)
  return { quests, active, stations, items, story, values, identical, loses }
}

/** Détail d'un mode tel que montré au joueur avant l'import (noms déjà résolus) */
export interface ModePreview {
  /** false : le fichier n'a rien pour ce mode */
  present: boolean
  file: Snapshot
  current: Snapshot
  diff: ModeDiff
  sample: { done: string[]; active: string[]; stations: string[] }
  names: { gained: string[]; lost: string[]; stations: string[] }
}

export interface ImportPreview {
  fileName: string
  exportedAt: string | null
  version: string | null
  pvp: ModePreview
  pve: ModePreview
  ignored: string[]
}

export interface ImportOutcome {
  backupPath: string
  lists: Record<string, string[]>
}
