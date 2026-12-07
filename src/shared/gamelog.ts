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

export type LogEvent =
  | { kind: 'mode'; mode: GameMode; time: string }
  | { kind: 'raid-map'; map: string; online: boolean; time: string }
  | { kind: 'raid-start'; time: string }
  | { kind: 'raid-end'; map: string | null; time: string }
  | { kind: 'quest'; questId: string; status: 'started' | 'failed' | 'finished'; time: string }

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
  sandbox: 'ground-zero',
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

/** Événement utile d'une entrée, null pour tout le reste */
export function parseEvent(e: LogEntry): LogEvent | null {
  const msg = e.message
  const time = e.time
  const mode = /Session mode: ([^\s|]+)/.exec(msg)
  if (mode) {
    const v = mode[1].toLowerCase()
    if (v === 'pve') return { kind: 'mode', mode: 'pve', time }
    if (v === 'regular' || v === 'pvp') return { kind: 'mode', mode: 'regular', time }
    return null
  }
  if (msg.includes('application|TRACE-NetworkGameCreate profileStatus')) {
    const loc = /Location: ([^,]+)/.exec(msg)
    const map = loc ? mapOf(loc[1]) : null
    return map ? { kind: 'raid-map', map, online: msg.includes('RaidMode: Online'), time } : null
  }
  if (msg.includes('application|GameStarted')) return { kind: 'raid-start', time }
  if (msg.includes('Got notification | UserMatchOver')) {
    const j = parseJson(e.json)
    const loc = typeof j?.location === 'string' ? mapOf(j.location) : null
    return { kind: 'raid-end', map: loc, time }
  }
  if (msg.includes('Got notification | ChatMessageReceived')) {
    const m = parseJson(e.json)?.message as { type?: unknown; templateId?: unknown } | undefined
    const status = typeof m?.type === 'number' ? QUEST_STATUS[m.type] : undefined
    const questId = typeof m?.templateId === 'string' ? m.templateId.split(' ')[0] : ''
    return status && /^[0-9a-f]{24}$/.test(questId)
      ? { kind: 'quest', questId, status, time }
      : null
  }
  return null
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

/** Dossier de logs le plus récent parmi des noms « log_2026.12.06_21-14-03 » */
export function latestLogFolder(names: string[]): string | null {
  const key = (n: string): string | null => {
    const m = /^log_(\d+)\.(\d+)\.(\d+)_(\d+)-(\d+)-(\d+)/.exec(n)
    return m
      ? m
          .slice(1)
          .map((x) => x.padStart(4, '0'))
          .join('')
      : null
  }
  return (
    names
      .filter((n) => key(n) !== null)
      .sort((a, b) => key(a)!.localeCompare(key(b)!))
      .pop() ?? null
  )
}
