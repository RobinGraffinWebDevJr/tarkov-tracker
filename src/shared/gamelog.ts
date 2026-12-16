/**
 * Suivi automatique : lecture des fichiers de logs que le jeu écrit lui-même sur le disque
 * (aucun accès au jeu, à sa mémoire ni à son trafic). Logique pure, testée sans Electron.
 *
 * Format d'une entrée : « 2026-12-06 21:14:03.512 +01:00|1.0.0.1.34567|Info|application|message »,
 * suivie éventuellement d'un bloc JSON sur plusieurs lignes qui commence par « { » et finit par
 * « } » en début de ligne.
 */
import { markDone, setActive } from './quests.ts'
import type { GameMode, Quest, QuestProgress } from './types.ts'

export interface LogEntry {
  /** Horodatage tel qu'écrit dans le fichier (tri chronologique) */
  time: string
  message: string
  json: string | null
}

/** Objet reçu (récompense de quête, vente au flea) : identifiant tarkov.dev et quantité */
export interface LogItem {
  tpl: string
  count: number
}

/** Objet porté au départ d'un raid, par emplacement */
export interface EquipSlot {
  slot: string
  tpl: string
}

/**
 * Profil lu dans une notification de groupe. Aucun champ d'identité en clair : seulement des
 * empreintes (profileHash, aidHash) pour reconnaître son propre profil.
 */
export interface LogProfile {
  profileHash: string
  aidHash: string
  level: number
  side: 'USEC' | 'BEAR' | null
  edition: string | null
  prestige: number
  unlocked: string[]
  /** Timestamp Unix (s) du prochain scav disponible */
  savageLockTime: number | null
  equipment: EquipSlot[]
}

export type LogEvent =
  | { kind: 'mode'; mode: GameMode; time: string }
  | { kind: 'raid-map'; map: string; online: boolean; time: string }
  | { kind: 'raid-start'; time: string }
  | { kind: 'raid-end'; map: string | null; time: string }
  | { kind: 'quest'; questId: string; status: 'started' | 'failed' | 'finished'; time: string }
  | { kind: 'quest-reward'; questId: string; items: LogItem[]; time: string }
  | { kind: 'profile'; profile: LogProfile; time: string }
  /** Son propre profil, d'après la création du raid */
  | { kind: 'self'; profileHash: string; time: string }
  | {
      kind: 'raid-settings'
      side: 'pmc' | 'scav'
      timeVariant: string | null
      map: string | null
      time: string
    }
  | { kind: 'scene'; map: string; time: string }
  | { kind: 'matching'; seconds: number; time: string }
  | { kind: 'location-loaded'; seconds: number; time: string }
  | { kind: 'transit'; from: string | null; time: string }
  | {
      kind: 'matching-failed'
      reason: 'aborted' | 'cancelled' | 'failed'
      code: number | null
      time: string
    }
  | { kind: 'reconnect-failed'; time: string }
  | { kind: 'position-fix'; reason: string; time: string }
  | { kind: 'net-stats'; rtt: number; lose: number; time: string }
  | { kind: 'net-state'; state: 'connecting' | 'connected' | 'disconnected'; time: string }
  | { kind: 'net-timeout'; ms: number; time: string }
  | { kind: 'game-error'; component: string; text: string; time: string }
  | { kind: 'flea-sale'; tpl: string | null; count: number; items: LogItem[]; time: string }
  | { kind: 'flea-rating'; rating: number; growing: boolean; time: string }

const HEADER = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3})(?: [+-]\d{2}:\d{2})?\|(.*)$/

/**
 * Découpe le texte en entrées. Renvoie aussi le reste à relire au prochain passage : la dernière
 * entrée tant qu'elle peut encore s'allonger (ligne pas finie, bloc JSON pas fermé ou attendu).
 */
export function splitEntries(text: string): { entries: LogEntry[]; rest: string } {
  const end = text.lastIndexOf('\n') + 1
  const tail = text.slice(end)
  const found: { time: string; message: string; body: string[]; start: number }[] = []
  let offset = 0
  for (const raw of text.slice(0, end).split('\n').slice(0, -1)) {
    const line = raw.replace(/\r$/, '')
    const m = HEADER.exec(line)
    if (m) found.push({ time: m[1], message: m[2].trim(), body: [], start: offset })
    else found[found.length - 1]?.body.push(line)
    offset += raw.length + 1
  }
  const last = found[found.length - 1]
  let rest = found.length ? '' : tail
  if (last) {
    const body = last.body.join('\n').trim()
    const jsonOpen = body.startsWith('{') && parseJson(body) === null
    const jsonAwaited = body === '' && last.message.includes('Got notification')
    if (tail !== '' || jsonOpen || jsonAwaited) {
      found.pop()
      rest = text.slice(last.start)
    }
  }
  const entries = found.map((f) => {
    const body = f.body.join('\n').trim()
    return { time: f.time, message: f.message, json: body.startsWith('{') ? body : null }
  })
  return { entries, rest }
}

/** Identifiant de map dans les logs (nameId) → nom normalisé de tarkov.dev */
export const MAP_BY_NAME_ID: Record<string, string> = {
  factory4_day: 'factory',
  factory4_night: 'night-factory',
  bigmap: 'customs',
  woods: 'woods',
  lighthouse: 'lighthouse',
  shoreline: 'shoreline',
  rezervbase: 'reserve',
  interchange: 'interchange',
  tarkovstreets: 'streets-of-tarkov',
  laboratory: 'the-lab',
  laboratory_event: 'the-lab',
  factory_event: 'factory',
  sandbox: 'ground-zero',
  sandbox_start: 'ground-zero',
  sandbox_high: 'ground-zero-21',
  terminal: 'terminal',
  labyrinth: 'the-labyrinth',
  icebreaker: 'icebreaker'
}

const mapOf = (nameId: string): string | null => MAP_BY_NAME_ID[nameId.trim().toLowerCase()] ?? null

const QUEST_STATUS: Record<number, 'started' | 'failed' | 'finished'> = {
  10: 'started',
  11: 'failed',
  12: 'finished'
}

function parseJson(s: string | null): Record<string, unknown> | null {
  if (!s) return null
  try {
    return JSON.parse(s) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * Empreinte courte non cryptographique (cyrb53) : sert à reconnaître un identifiant d'une session
 * à l'autre sans le garder en clair. Elle n'est PAS réversible à coup sûr (un identifiant connu
 * peut être retrouvé par essais), c'est pourquoi elle reste dans le dossier de l'appli et n'est
 * jamais exportée. Pure, utilisable sans Node.
 */
export function hashId(s: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null
const num = (v: unknown): number | null => (typeof v === 'number' && isFinite(v) ? v : null)
const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)

/** Objets de premier niveau d'une liste items.data[] (les pièces montées sont ignorées) */
export function topItems(data: unknown): LogItem[] {
  if (!Array.isArray(data)) return []
  const list = data.map(obj).filter((x): x is Obj => x !== null)
  const ids = new Set(list.map((x) => x._id).filter((x): x is string => typeof x === 'string'))
  const out: LogItem[] = []
  for (const it of list) {
    const tpl = str(it._tpl)
    if (!tpl || (typeof it.parentId === 'string' && ids.has(it.parentId))) continue
    const count = num(obj(it.upd)?.StackObjectsCount) ?? 1
    const same = out.find((o) => o.tpl === tpl)
    if (same) same.count += count
    else out.push({ tpl, count })
  }
  return out
}

/** Emplacements d'équipement retenus pour l'équipement de départ */
export const EQUIP_SLOTS = [
  'FirstPrimaryWeapon',
  'SecondPrimaryWeapon',
  'Holster',
  'Headwear',
  'ArmorVest',
  'TacticalVest',
  'Backpack'
]

function parseProfile(p: Obj): LogProfile | null {
  const info = obj(p.Info)
  const id = str(p._id)
  const aid = p.aid !== undefined && p.aid !== null ? String(p.aid) : null
  const level = num(info?.Level)
  if (!info || !id || !aid || level === null) return null
  const side = String(info.Side ?? '').toLowerCase()
  const equip = obj(obj(p.PlayerVisualRepresentation)?.Equipment)
  const rootId = str(equip?.Id)
  const equipment: EquipSlot[] = []
  if (rootId && Array.isArray(equip?.Items))
    for (const it of equip.Items.map(obj)) {
      const slot = str(it?.slotId)
      const tpl = str(it?._tpl)
      if (it?.parentId === rootId && slot && tpl && EQUIP_SLOTS.includes(slot))
        equipment.push({ slot, tpl })
    }
  return {
    profileHash: hashId(id),
    aidHash: hashId(aid),
    level,
    side: side === 'usec' ? 'USEC' : side === 'bear' ? 'BEAR' : null,
    edition: str(info.GameVersion),
    prestige: num(info.PrestigeLevel) ?? 0,
    unlocked: Array.isArray(info.unlockedLocations)
      ? info.unlockedLocations.filter((x): x is string => typeof x === 'string')
      : [],
    savageLockTime: num(info.SavageLockTime),
    equipment
  }
}

/** Notification « Got notification | … » : tout ce qu'elle apporte */
function parseNotification(j: Obj, time: string): LogEvent[] {
  const type = String(j.type ?? '')
  if (type === 'groupMatchRaidReady' || type === 'groupMatchInviteAccept') {
    const p = parseProfile(obj(j.extendedProfile) ?? j)
    return p ? [{ kind: 'profile', profile: p, time }] : []
  }
  if (type === 'userConfirmed') {
    const id = str(j.profileid)
    return id ? [{ kind: 'self', profileHash: hashId(id), time }] : []
  }
  if (type === 'groupMatchRaidSettings') {
    const s = obj(j.raidSettings)
    if (!s) return []
    const loc = str(s.location)
    return [
      {
        kind: 'raid-settings',
        side: String(s.side ?? '').toLowerCase() === 'savage' ? 'scav' : 'pmc',
        timeVariant: str(s.timeVariant),
        map: loc ? mapOf(loc) : null,
        time
      }
    ]
  }
  if (type === 'RagfairNewRating') {
    const rating = num(j.rating)
    return rating === null
      ? []
      : [{ kind: 'flea-rating', rating, growing: !!j.isRatingGrowing, time }]
  }
  if (type === 'new_message' || (type === '' && obj(j.message))) {
    const m = obj(j.message)
    if (!m) return []
    const items = topItems(obj(m.items)?.data)
    if (m.type === 4) {
      const sys = obj(m.systemData)
      return [
        {
          kind: 'flea-sale',
          tpl: str(sys?.soldItem),
          count: num(sys?.itemCount) ?? 1,
          items,
          time
        }
      ]
    }
    const status = typeof m.type === 'number' ? QUEST_STATUS[m.type] : undefined
    const questId = typeof m.templateId === 'string' ? m.templateId.split(' ')[0] : ''
    if (!status || !/^[0-9a-f]{24}$/.test(questId)) return []
    const out: LogEvent[] = [{ kind: 'quest', questId, status, time }]
    if (status === 'finished' && items.length)
      out.push({ kind: 'quest-reward', questId, items, time })
    return out
  }
  return []
}

/** Découpe « version|niveau|composant|texte » */
function fields(msg: string): { level: string; component: string; text: string } {
  const parts = msg.split('|')
  if (parts.length >= 4)
    return { level: parts[1], component: parts[2], text: parts.slice(3).join('|').trim() }
  // Forme courte « composant|texte » (sans version ni niveau)
  return parts.length >= 2
    ? { level: '', component: parts[0], text: parts.slice(1).join('|').trim() }
    : { level: '', component: '', text: msg }
}

/**
 * Erreurs que le jeu écrit à chaque raid sans conséquence pour le joueur (réglages des bots côté
 * serveur, etc.) : elles noieraient les vrais problèmes dans l'onglet Problèmes.
 */
export const GAME_ERROR_NOISE: RegExp[] = [/Wrong settings on backend/i, /VisibleAngle/i]

/** Retire d'un message d'erreur ce qui peut identifier le joueur (ids, IP, chemins) */
export function scrubText(s: string): string {
  return s
    .replace(/\b[0-9a-f]{24}\b/gi, '…')
    .replace(/\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b/g, '…')
    .replace(/[A-Za-z]:\\[^\s,;)'"]*/g, '…')
    .replace(/\s+/g, ' ')
    .slice(0, 160)
}

/** Événements utiles d'une entrée (souvent aucun, parfois plusieurs) */
export function parseEvents(e: LogEntry): LogEvent[] {
  const msg = e.message
  const time = e.time
  const mode = /Session mode: ([^\s|]+)/.exec(msg)
  if (mode) {
    const v = mode[1].toLowerCase()
    if (v === 'pve') return [{ kind: 'mode', mode: 'pve', time }]
    if (v === 'regular' || v === 'pvp') return [{ kind: 'mode', mode: 'regular', time }]
    return []
  }
  if (msg.includes('Got notification |')) {
    const j = parseJson(e.json)
    if (msg.includes('| UserMatchOver')) {
      const loc = typeof j?.location === 'string' ? mapOf(j.location) : null
      return [{ kind: 'raid-end', map: loc, time }]
    }
    return j ? parseNotification(j, time) : []
  }
  const { level, component, text } = fields(msg)
  const c = component.toLowerCase()
  if (c === 'application') {
    if (text.startsWith('TRACE-NetworkGameCreate profileStatus')) {
      const out: LogEvent[] = []
      const loc = /Location: ([^,]+)/.exec(text)
      const map = loc ? mapOf(loc[1]) : null
      if (map) out.push({ kind: 'raid-map', map, online: text.includes('RaidMode: Online'), time })
      const pid = /Profileid: ([^,\s']+)/i.exec(text)
      if (pid) out.push({ kind: 'self', profileHash: hashId(pid[1]), time })
      return out
    }
    if (/^GameStarted\b/.test(text)) return [{ kind: 'raid-start', time }]
    const scene = /scene preset path:\s*maps\/(.+?)_preset\.bundle/i.exec(text)
    if (scene) {
      const map = mapOf(scene[1])
      return map ? [{ kind: 'scene', map, time }] : []
    }
    const matched = /^MatchingCompleted:\s*([\d.]+)/.exec(text)
    if (matched) return [{ kind: 'matching', seconds: Number(matched[1]), time }]
    const loaded = /^LocationLoaded:\s*([\d.]+)/.exec(text)
    if (loaded) return [{ kind: 'location-loaded', seconds: Number(loaded[1]), time }]
    // « Count:0 » est écrit à chaque lancement de raid, sans transit réel (issue #8)
    if (
      text.startsWith('[Transit]') &&
      text.includes('Locations:') &&
      !/\bCount:\s*0\b/.test(text)
    ) {
      const from = /Locations:\s*([^\s,]+)\s*->/.exec(text)
      return [{ kind: 'transit', from: from ? mapOf(from[1]) : null, time }]
    }
    const failed =
      /Network game matching (aborted|cancelled|failed)\.?(?:.*ErrorCode:\s*(-?\d+))?/.exec(text)
    if (failed)
      return [
        {
          kind: 'matching-failed',
          reason: failed[1] as 'aborted' | 'cancelled' | 'failed',
          code: failed[2] !== undefined ? Number(failed[2]) : null,
          time
        }
      ]
    if (/^Reconnecting to the game failed/.test(text)) return [{ kind: 'reconnect-failed', time }]
    const fix = /^Reason:\s*(\w+),\s*Position:/.exec(text)
    if (fix) return [{ kind: 'position-fix', reason: fix[1], time }]
    return []
  }
  if (c === 'network-connection') {
    const st = /^Statistics \(.*?rtt:\s*([\d.]+),\s*lose:\s*([\d.]+)/.exec(text)
    if (st) return [{ kind: 'net-stats', rtt: Number(st[1]), lose: Number(st[2]), time }]
    const state = /^Enter to the '(Connecting|Connected|Disconnected)' state/.exec(text)
    if (state)
      return [
        {
          kind: 'net-state',
          state: state[1].toLowerCase() as 'connecting' | 'connected' | 'disconnected',
          time
        }
      ]
    const to = /^Timeout: .*?after not receiving any message for (\d+)\s*ms/.exec(text)
    if (to) return [{ kind: 'net-timeout', ms: Number(to[1]), time }]
    return []
  }
  if (
    (c === 'errors' || c === 'player') &&
    level.toLowerCase() === 'error' &&
    text &&
    !GAME_ERROR_NOISE.some((re) => re.test(text))
  )
    return [{ kind: 'game-error', component: c, text: scrubText(text), time }]
  return []
}

/** Premier événement d'une entrée (compatibilité), null s'il n'y en a pas */
export function parseEvent(e: LogEntry): LogEvent | null {
  return parseEvents(e)[0] ?? null
}

/**
 * Applique un événement de quête. Terminer une quête termine aussi ce qu'il fallait faire avant ;
 * une quête ratée compte comme faite (l'app ne les distingue pas) ; reprendre une quête ratée la
 * remet en cours.
 */
export function applyQuestEvent(
  p: QuestProgress,
  e: Extract<LogEvent, { kind: 'quest' }>,
  byId: Map<string, Quest>
): QuestProgress {
  const q = byId.get(e.questId)
  if (!q) return p
  if (e.status === 'started') {
    const cleared = { ...p, done: p.done.filter((id) => id !== q.id) }
    return p.active.includes(q.id) && cleared.done.length === p.done.length
      ? p
      : setActive(q, cleared, true)
  }
  if (p.done.includes(q.id) && !p.active.includes(q.id)) return p
  return markDone(q, p, byId)
}

/**
 * Fichiers lus dans un dossier de session : application, notifications, réseau et erreurs du jeu.
 * Le nom doit commencer par le composant (ou le suivre après un séparateur) : « aiErrors » et
 * « output » (copie de tout) sont exclus.
 */
export const WATCHED_LOG =
  /(^|[_ .-])(application|push-notifications|notifications|network-connection|errors|player)(_\d+)?\.log$/i

/** Clé de tri chronologique d'un dossier « log_2026.12.06_21-14-03… », null sinon */
export function logFolderKey(n: string): string | null {
  const m = /^log_(\d+)\.(\d+)\.(\d+)_(\d+)-(\d+)-(\d+)/i.exec(n)
  return m
    ? m
        .slice(1)
        .map((x) => x.padStart(4, '0'))
        .join('')
    : null
}

/** Dossier de logs le plus récent parmi des noms « log_2026.12.06_21-14-03 » */
export function latestLogFolder(names: string[]): string | null {
  return (
    names
      .filter((n) => logFolderKey(n) !== null)
      .sort((a, b) => logFolderKey(a)!.localeCompare(logFolderKey(b)!))
      .pop() ?? null
  )
}

/**
 * Ouverture automatique de la carte au lancement d'un raid. Un raid avec matching écrit
 * « NetworkGameCreate » (raid-map, avec le mode en ligne) ; un raid scav sans matching n'écrit
 * que « scene preset path » (issue #8). La carte s'ouvre au premier des deux, une seule fois par
 * lancement ; un raid hors ligne (entraînement) ne l'ouvre pas.
 */
export interface RaidOpenState {
  /** Carte déjà ouverte pour ce lancement */
  opened: string | null
  /** Ce lancement est hors ligne d'après NetworkGameCreate */
  offline: boolean
  /** Le raid a commencé depuis l'ouverture : la prochaine recherche est un nouveau lancement */
  started: boolean
}

export const emptyRaidOpen = (): RaidOpenState => ({ opened: null, offline: false, started: false })

export function raidOpen(
  s: RaidOpenState,
  e: LogEvent
): { state: RaidOpenState; open: string | null } {
  switch (e.kind) {
    case 'raid-map':
      if (!e.online) return { state: { ...s, offline: true }, open: null }
      return s.opened === e.map
        ? { state: s, open: null }
        : { state: { ...s, opened: e.map }, open: e.map }
    case 'scene':
      return s.offline || s.opened === e.map
        ? { state: s, open: null }
        : { state: { ...s, opened: e.map }, open: e.map }
    case 'raid-start':
      return { state: { ...s, started: true }, open: null }
    case 'matching':
      return { state: s.started ? emptyRaidOpen() : s, open: null }
    case 'raid-end':
    case 'transit':
      return { state: emptyRaidOpen(), open: null }
    default:
      return { state: s, open: null }
  }
}
