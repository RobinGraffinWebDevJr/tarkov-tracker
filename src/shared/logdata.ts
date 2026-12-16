/**
 * Données tirées des logs du jeu, par mode : profil, raids, problèmes, gains de quêtes, ventes au
 * flea, réputation. Logique pure (testée sans Electron) : reduceLog applique des événements
 * parsés par gamelog.ts à un état, sans jamais garder de pseudo, d'identifiant en clair ni d'IP.
 */
import { raidStats, type RaidStats } from './raidstats.ts'
import {
  MAP_BY_NAME_ID,
  type EquipSlot,
  type LogEvent,
  type LogItem,
  type LogProfile
} from './gamelog.ts'

export interface ProfileInfo {
  level: number
  side: 'USEC' | 'BEAR' | null
  edition: string | null
  prestige: number
  unlocked: string[]
  savageLockTime: number | null
  /** Heure de lecture (horodatage du log) */
  at: string
}

export interface RaidNet {
  samples: number
  pingSum: number
  pingMax: number
  loseMax: number
  timeouts: number
}

export interface RaidRecord {
  start: string
  end: string | null
  map: string | null
  side: 'pmc' | 'scav' | null
  timeVariant: string | null
  matchingSec: number | null
  loadSec: number | null
  /** Arrivé par un transit depuis une autre map */
  fromTransit: boolean
  /** Parti par un transit */
  toTransit: boolean
  positionFixes: number
  net: RaidNet
  equipment: EquipSlot[]
}

export type IssueLevel = 'info' | 'warn' | 'error'

export interface Issue {
  time: string
  level: IssueLevel
  /** Regroupe les répétitions d'un même problème */
  key: string
  text: string
  count: number
  map: string | null
}

export interface QuestReward {
  questId: string
  time: string
  items: LogItem[]
}

export interface FleaSale {
  time: string
  tpl: string | null
  count: number
  items: LogItem[]
}

export interface LogData {
  version: 1
  /** Horodatage du dernier événement appliqué : les plus anciens sont ignorés (relecture) */
  lastTime: string
  /** Empreinte de son propre compte (aid), une fois reconnu */
  accountHash: string | null
  profile: ProfileInfo | null
  raids: RaidRecord[]
  issues: Issue[]
  rewards: QuestReward[]
  sales: FleaSale[]
  ratings: { time: string; rating: number }[]
  /** État de travail entre deux relectures */
  pending: {
    candidates: { profile: LogProfile; time: string }[]
    selfHashes: string[]
    side: 'pmc' | 'scav' | null
    timeVariant: string | null
    map: string | null
    matchingSec: number | null
    loadSec: number | null
    equipment: EquipSlot[]
    transit: boolean
    /** Index du raid en cours dans raids, -1 si aucun */
    open: number
  }
}

export const LIMITS = { raids: 200, issues: 300, rewards: 500, sales: 500, ratings: 500 }
/** Seuils au-delà desquels un temps d'attente est signalé */
export const SLOW = { loadSec: 60, matchingSec: 300 }

export const emptyLogData = (): LogData => ({
  version: 1,
  lastTime: '',
  accountHash: null,
  profile: null,
  raids: [],
  issues: [],
  rewards: [],
  sales: [],
  ratings: [],
  pending: emptyPending()
})

const emptyPending = (): LogData['pending'] => ({
  candidates: [],
  selfHashes: [],
  side: null,
  timeVariant: null,
  map: null,
  matchingSec: null,
  loadSec: null,
  equipment: [],
  transit: false,
  open: -1
})

const emptyNet = (): RaidNet => ({ samples: 0, pingSum: 0, pingMax: 0, loseMax: 0, timeouts: 0 })

/** Garde les n derniers éléments ; renvoie aussi combien ont été retirés au début */
function cap<T>(list: T[], n: number): { list: T[]; dropped: number } {
  return list.length > n
    ? { list: list.slice(list.length - n), dropped: list.length - n }
    : { list, dropped: 0 }
}

const MATCH_REASON: Record<string, string> = {
  aborted: 'Recherche de partie interrompue',
  cancelled: 'Recherche de partie annulée',
  failed: 'Recherche de partie échouée'
}

/** Applique des événements (triés par heure) ; renvoie un nouvel état */
export function reduceLog(prev: LogData, events: LogEvent[]): LogData {
  const s: LogData = {
    ...prev,
    raids: prev.raids.map((r) => ({ ...r, net: { ...r.net } })),
    issues: prev.issues.map((i) => ({ ...i })),
    rewards: [...prev.rewards],
    sales: [...prev.sales],
    ratings: [...prev.ratings],
    pending: {
      ...prev.pending,
      candidates: [...prev.pending.candidates],
      selfHashes: [...prev.pending.selfHashes]
    }
  }
  const p = s.pending
  const floor = prev.lastTime
  const open = (): RaidRecord | null => (p.open >= 0 ? (s.raids[p.open] ?? null) : null)

  const issue = (time: string, level: IssueLevel, key: string, text: string): void => {
    const map = open()?.map ?? p.map
    // Même problème dans les 50 derniers : on compte au lieu de répéter
    for (let i = s.issues.length - 1; i >= Math.max(0, s.issues.length - 50); i--) {
      const it = s.issues[i]
      if (it.key === key && it.time.slice(0, 10) === time.slice(0, 10)) {
        s.issues[i] = { ...it, count: it.count + 1, time }
        return
      }
    }
    s.issues.push({ time, level, key, text, count: 1, map })
  }

  const accept = (profile: LogProfile, time: string): void => {
    s.accountHash = profile.aidHash
    s.profile = {
      level: profile.level,
      side: profile.side,
      edition: profile.edition,
      prestige: profile.prestige,
      unlocked: profile.unlocked,
      savageLockTime: profile.savageLockTime,
      at: time
    }
    p.equipment = profile.equipment
    p.candidates = []
  }

  /** Ferme le raid en cours ; sans heure de fin, sa fin reste inconnue (pas de durée inventée) */
  const close = (time: string | null): void => {
    const r = open()
    if (r && time) r.end = time
    p.open = -1
  }

  for (const e of events) {
    if (floor && e.time <= floor) continue
    switch (e.kind) {
      case 'profile': {
        const pr = e.profile
        if (s.accountHash === pr.aidHash || p.selfHashes.includes(pr.profileHash))
          accept(pr, e.time)
        else if (!s.accountHash) {
          p.candidates = [
            ...p.candidates.filter((c) => c.profile.aidHash !== pr.aidHash),
            { profile: pr, time: e.time }
          ].slice(-8)
        }
        break
      }
      case 'self': {
        if (!p.selfHashes.includes(e.profileHash))
          p.selfHashes = [...p.selfHashes, e.profileHash].slice(-4)
        const c = p.candidates.find((x) => x.profile.profileHash === e.profileHash)
        if (c) accept(c.profile, c.time)
        break
      }
      case 'raid-settings':
        p.side = e.side
        p.timeVariant = e.timeVariant
        if (e.map) p.map = e.map
        break
      case 'matching':
        p.matchingSec = e.seconds
        if (e.seconds > SLOW.matchingSec)
          issue(
            e.time,
            'info',
            'slow-matching',
            `Recherche de partie longue : ${Math.round(e.seconds)} s`
          )
        break
      case 'scene':
      case 'raid-map':
        p.map = e.map
        break
      case 'location-loaded':
        p.loadSec = e.seconds
        if (e.seconds > SLOW.loadSec)
          issue(
            e.time,
            'warn',
            'slow-load',
            `Chargement de la carte long : ${Math.round(e.seconds)} s`
          )
        break
      case 'raid-start': {
        // Raid précédent jamais terminé dans les logs : on ne devine pas sa durée
        close(null)
        // Solo, compte pas encore reconnu : le seul profil vu avant le raid est le sien
        if (!s.accountHash && p.candidates.length === 1)
          accept(p.candidates[0].profile, p.candidates[0].time)
        s.raids.push({
          start: e.time,
          end: null,
          map: p.map,
          side: p.side,
          timeVariant: p.timeVariant,
          matchingSec: p.matchingSec,
          loadSec: p.loadSec,
          fromTransit: p.transit,
          toTransit: false,
          positionFixes: 0,
          net: emptyNet(),
          equipment: p.equipment
        })
        p.open = s.raids.length - 1
        p.candidates = []
        p.matchingSec = null
        p.loadSec = null
        p.transit = false
        p.equipment = []
        break
      }
      case 'transit': {
        const r = open()
        if (r) r.toTransit = true
        close(e.time)
        p.transit = true
        break
      }
      case 'raid-end':
        close(e.time)
        break
      case 'net-stats': {
        const r = open()
        if (r) {
          // Des mesures arrivent : la déconnexion était passagère
          r.end = null
          r.net.samples++
          r.net.pingSum += e.rtt
          r.net.pingMax = Math.max(r.net.pingMax, e.rtt)
          r.net.loseMax = Math.max(r.net.loseMax, e.lose)
        }
        break
      }
      case 'net-timeout': {
        const r = open()
        if (r) r.net.timeouts++
        issue(
          e.time,
          'error',
          'net-timeout',
          `Coupure réseau : aucune réponse du serveur pendant ${(e.ms / 1000).toFixed(1)} s`
        )
        break
      }
      case 'net-state': {
        const r = open()
        if (!r) break
        // Une déconnexion en plein raid ne le clôt pas pour de bon : la fin est provisoire (dernière
        // heure connue si le jeu ferme ensuite) et disparaît à la reconnexion ; raid-end la remplace.
        if (e.state === 'disconnected') {
          if (!r.end) r.end = e.time
        } else r.end = null
        break
      }
      case 'position-fix': {
        const r = open()
        if (r) r.positionFixes++
        break
      }
      case 'matching-failed':
        issue(
          e.time,
          e.reason === 'cancelled' ? 'info' : 'warn',
          `matching-${e.reason}-${e.code ?? ''}`,
          `${MATCH_REASON[e.reason]}${e.code !== null ? ` (code ${e.code})` : ''}`
        )
        break
      case 'reconnect-failed':
        issue(e.time, 'error', 'reconnect-failed', 'Reconnexion à la partie impossible')
        break
      case 'game-error':
        issue(
          e.time,
          'warn',
          `game-${e.component}-${e.text}`,
          `Erreur du jeu (${e.component}) : ${e.text}`
        )
        break
      case 'quest-reward':
        if (!s.rewards.some((r) => r.questId === e.questId && r.time === e.time))
          s.rewards.push({ questId: e.questId, time: e.time, items: e.items })
        break
      case 'flea-sale':
        s.sales.push({ time: e.time, tpl: e.tpl, count: e.count, items: e.items })
        break
      case 'flea-rating':
        s.ratings.push({ time: e.time, rating: e.rating })
        break
      default:
        break
    }
    if (e.time > s.lastTime) s.lastTime = e.time
  }

  const raids = cap(s.raids, LIMITS.raids)
  s.raids = raids.list
  if (p.open >= 0) p.open -= raids.dropped
  if (p.open < 0) p.open = -1
  s.issues = cap(s.issues, LIMITS.issues).list
  s.rewards = cap(s.rewards, LIMITS.rewards).list
  s.sales = cap(s.sales, LIMITS.sales).list
  s.ratings = cap(s.ratings, LIMITS.ratings).list
  return s
}

/** Nouvelle session du jeu : un raid resté ouvert (jeu fermé ou planté) ne l'est plus */
export function closeOpenRaid(d: LogData): LogData {
  return d.pending.open < 0 ? d : { ...d, pending: { ...d.pending, open: -1 } }
}

/** Ping moyen d'un raid, null sans mesure */
export const avgPing = (n: RaidNet): number | null =>
  n.samples ? Math.round(n.pingSum / n.samples) : null

/** Monnaies reconnues dans les récompenses (identifiants tarkov.dev) */
export const CURRENCIES: Record<string, string> = {
  '5449016a4bdc2d6f028b456f': '₽',
  '5696686a4bdc2da3298b456a': '$',
  '569668774bdc2da2298b4568': '€'
}

/** Somme des monnaies d'une liste d'objets, par symbole */
export function currencyTotals(items: LogItem[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const it of items) {
    const sym = CURRENCIES[it.tpl]
    if (sym) out[sym] = (out[sym] ?? 0) + it.count
  }
  return out
}

/** Nom affiché d'une map (nom normalisé tarkov.dev) */
export const MAP_LABELS: Record<string, string> = {
  customs: 'Customs',
  factory: 'Factory',
  'night-factory': 'Factory (nuit)',
  woods: 'Woods',
  shoreline: 'Shoreline',
  interchange: 'Interchange',
  reserve: 'Reserve',
  lighthouse: 'Lighthouse',
  'streets-of-tarkov': 'Streets of Tarkov',
  'the-lab': 'The Lab',
  'ground-zero': 'Ground Zero',
  'ground-zero-21': 'Ground Zero (21+)',
  terminal: 'Terminal',
  'the-labyrinth': 'Labyrinth',
  icebreaker: 'Icebreaker'
}
export const mapLabel = (m: string | null): string => (m ? (MAP_LABELS[m] ?? m) : 'map inconnue')

/** Objet résolu pour l'affichage */
export interface NamedItem {
  tpl: string
  name: string
  icon: string | null
  count: number
}

/** Ce que l'interface reçoit : l'état, objets et quêtes résolus, du plus récent au plus ancien */
export interface LogDataView {
  mode: 'regular' | 'pve'
  profile: ProfileInfo | null
  /** Maps débloquées, noms affichés */
  unlockedMaps: string[]
  raids: (Omit<RaidRecord, 'equipment'> & { equipment: (NamedItem & { slot: string })[] })[]
  issues: Issue[]
  rewards: { questId: string; questName: string; time: string; items: NamedItem[] }[]
  sales: { time: string; item: NamedItem | null; items: NamedItem[] }[]
  ratings: { time: string; rating: number }[]
  totals: { rewards: Record<string, number>; sales: Record<string, number> }
  /** Bilan de tous les raids gardés (pas seulement ceux listés) */
  stats: RaidStats
}

const CURRENCY_NAMES: Record<string, string> = { '₽': 'Roubles', $: 'Dollars', '€': 'Euros' }

/** Prépare l'état pour l'interface ; itemOf et questName viennent des données tarkov.dev */
export function buildView(
  mode: 'regular' | 'pve',
  d: LogData,
  itemOf: (tpl: string) => { name: string; icon: string | null } | null,
  questName: (id: string) => string | null,
  limit = 100
): LogDataView {
  const named = (it: LogItem): NamedItem => {
    const sym = CURRENCIES[it.tpl]
    const found = itemOf(it.tpl)
    return {
      tpl: it.tpl,
      name: found?.name ?? (sym ? CURRENCY_NAMES[sym] : 'objet inconnu'),
      icon: found?.icon ?? null,
      count: it.count
    }
  }
  const sum = (lists: LogItem[][]): Record<string, number> => currencyTotals(lists.flat())
  const recent = <T>(list: T[]): T[] => list.slice(-limit).reverse()
  const unlocked = new Set<string>()
  for (const id of d.profile?.unlocked ?? []) {
    const m = MAP_BY_NAME_ID[id.toLowerCase()]
    if (m) unlocked.add(mapLabel(m))
  }
  return {
    mode,
    profile: d.profile,
    unlockedMaps: [...unlocked],
    raids: recent(d.raids).map((r) => ({
      ...r,
      equipment: r.equipment.map((e) => ({ ...named({ tpl: e.tpl, count: 1 }), slot: e.slot }))
    })),
    issues: recent(d.issues),
    rewards: recent(d.rewards).map((r) => ({
      questId: r.questId,
      questName: questName(r.questId) ?? 'quête inconnue',
      time: r.time,
      items: r.items.map(named)
    })),
    sales: recent(d.sales).map((s) => ({
      time: s.time,
      item: s.tpl ? named({ tpl: s.tpl, count: s.count }) : null,
      items: s.items.map(named)
    })),
    ratings: d.ratings.slice(-limit),
    stats: raidStats(d.raids),
    totals: {
      rewards: sum(d.rewards.map((r) => r.items)),
      sales: sum(d.sales.map((s) => s.items))
    }
  }
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const objList = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isObj) : [])

/**
 * Recharge un état lu sur le disque (ou dans un fichier importé), en complétant ce qui manque :
 * les listes sont des tableaux d'objets, `pending.open` pointe un raid existant ou vaut -1.
 */
export function restoreLogData(raw: unknown): LogData {
  const base = emptyLogData()
  if (!isObj(raw) || raw.version !== 1) return base
  const rp = isObj(raw.pending) ? raw.pending : {}
  const raids = objList(raw.raids) as unknown as RaidRecord[]
  // Une entrée retirée décale les indices : l'index du raid ouvert n'est alors plus fiable
  const rawOpen = Array.isArray(raw.raids) && raw.raids.length === raids.length ? rp.open : -1
  const open = rawOpen
  const pending: LogData['pending'] = {
    ...base.pending,
    candidates: objList(rp.candidates).filter(
      (c) => isObj(c.profile) && typeof c.time === 'string'
    ) as unknown as LogData['pending']['candidates'],
    selfHashes: Array.isArray(rp.selfHashes)
      ? rp.selfHashes.filter((x): x is string => typeof x === 'string')
      : [],
    side: rp.side === 'pmc' || rp.side === 'scav' ? rp.side : null,
    timeVariant: typeof rp.timeVariant === 'string' ? rp.timeVariant : null,
    map: typeof rp.map === 'string' ? rp.map : null,
    matchingSec: typeof rp.matchingSec === 'number' ? rp.matchingSec : null,
    loadSec: typeof rp.loadSec === 'number' ? rp.loadSec : null,
    equipment: objList(rp.equipment) as unknown as EquipSlot[],
    transit: rp.transit === true,
    open:
      typeof open === 'number' && Number.isInteger(open) && open >= 0 && open < raids.length
        ? open
        : -1
  }
  return {
    ...base,
    version: 1,
    lastTime: typeof raw.lastTime === 'string' ? raw.lastTime : '',
    accountHash: typeof raw.accountHash === 'string' ? raw.accountHash : null,
    profile: isObj(raw.profile) ? (raw.profile as unknown as ProfileInfo) : null,
    raids,
    issues: objList(raw.issues) as unknown as Issue[],
    rewards: objList(raw.rewards) as unknown as QuestReward[],
    sales: objList(raw.sales) as unknown as FleaSale[],
    ratings: objList(raw.ratings) as unknown as LogData['ratings'],
    pending
  }
}

/**
 * Journal tel qu'il est exporté : ni empreinte du compte ni état de travail (candidats de profil,
 * empreintes d'identifiants). L'import les reconstruit en relisant les logs.
 */
export function exportLogData(d: LogData): Omit<LogData, 'accountHash' | 'pending'> {
  const { accountHash: _a, pending: _p, ...rest } = d
  void _a
  void _p
  return rest
}
