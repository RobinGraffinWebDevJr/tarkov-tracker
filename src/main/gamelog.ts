import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { open, readdir, readFile, stat, writeFile } from 'fs/promises'
import { join } from 'path'
import { StringDecoder } from 'string_decoder'
import {
  applyQuestEvent,
  latestLogFolder,
  parseEvent,
  splitEntries,
  type LogEvent
} from '../shared/gamelog'
import type { GameLogSettings, GameLogStatus, GameMode, Quest } from '../shared/types'
import { getQuests } from './quests'
import { loadQuestProgress, saveQuestProgress } from './progress'

/**
 * Suivi automatique (désactivé par défaut) : lecture seule des fichiers de logs que le jeu écrit
 * sur le disque. Aucun accès au processus du jeu, à sa mémoire ni à son trafic réseau.
 */

const POLL_MS = 2000
const DEFAULTS: GameLogSettings = { enabled: false, logsPath: null, openMap: true }
/** Fichiers suivis : les quêtes sont dans les notifications, la map dans application */
const WATCHED = /(application|notifications)(_\d+)?\.log$/i

/** Uninstall keys of the launcher and of the Steam version (InstallLocation) */
const REGISTRY_KEYS = [
  'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EscapeFromTarkov',
  'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EscapeFromTarkov',
  'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EscapeFromTarkov',
  'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App 3932890',
  'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App 3932890'
]
const DEFAULT_INSTALLS = [
  'C:\\Battlestate Games\\Escape from Tarkov',
  'C:\\Battlestate Games\\EFT',
  'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Escape from Tarkov'
]

let settings: GameLogSettings = { ...DEFAULTS }
let status: GameLogStatus = {
  watching: false,
  logsPath: null,
  folder: null,
  mode: null,
  map: null,
  inRaid: false,
  lastEvent: null,
  questsUpdated: 0,
  message: ''
}
let timer: NodeJS.Timeout | null = null
/** Position lue et reste à relire, par fichier */
const files = new Map<string, { pos: number; rest: string; decoder: StringDecoder }>()
let folder: string | null = null
/** Premier passage après l'activation : on rattrape l'état sans ouvrir de map */
let initial = true

const settingsPath = (): string => join(app.getPath('userData'), 'gamelog-settings.json')

function emit(patch: Partial<GameLogStatus>): void {
  status = { ...status, ...patch }
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('gamelog:status', status)
}
function broadcast(channel: string, payload: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send(channel, payload)
}

function regInstall(key: string): Promise<string | null> {
  return new Promise((resolve) => {
    execFile('reg', ['query', key, '/v', 'InstallLocation'], { windowsHide: true }, (err, out) => {
      const m = err ? null : /InstallLocation\s+REG_\w+\s+(.+)/.exec(out)
      resolve(m ? m[1].trim() : null)
    })
  })
}

/** Dossier Logs du jeu : réglage manuel, sinon registre, sinon emplacements habituels */
async function findLogsPath(): Promise<string | null> {
  if (settings.logsPath) return existsSync(settings.logsPath) ? settings.logsPath : null
  const installs: string[] = []
  if (process.platform === 'win32')
    for (const k of REGISTRY_KEYS) {
      const p = await regInstall(k)
      if (p) installs.push(p)
    }
  installs.push(...DEFAULT_INSTALLS)
  for (const i of installs)
    for (const sub of [['Logs'], ['build', 'Logs']]) {
      const p = join(i, ...sub)
      if (existsSync(p)) return p
    }
  return null
}

/** Fichiers suivis d'un dossier de session (et de ses sous-dossiers) */
async function logFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...(await logFiles(p)))
    else if (WATCHED.test(e.name)) out.push(p)
  }
  return out
}

let questsCache: { mode: GameMode; byId: Map<string, Quest> } | null = null
async function questsById(mode: GameMode): Promise<Map<string, Quest>> {
  if (questsCache?.mode !== mode) {
    const data = await getQuests(mode)
    questsCache = { mode, byId: new Map(data.quests.map((q) => [q.id, q])) }
  }
  return questsCache.byId
}

/** Applique les événements de quête au fichier de progression du mode, en une écriture */
async function applyQuests(mode: GameMode, events: LogEvent[]): Promise<number> {
  const quests = events.filter((e): e is Extract<LogEvent, { kind: 'quest' }> => e.kind === 'quest')
  if (!quests.length) return 0
  const byId = await questsById(mode)
  const before = await loadQuestProgress(mode)
  let p = before
  for (const e of quests) p = applyQuestEvent(p, e, byId)
  if (p === before) return 0
  await saveQuestProgress(mode, p)
  broadcast('quests:progress:changed', mode)
  return quests.length
}

async function handle(events: LogEvent[]): Promise<void> {
  let mode = status.mode
  const pending: LogEvent[] = []
  const flush = async (): Promise<void> => {
    // Sans « Session mode » lu, on ne sait pas quel fichier mettre à jour : on attend
    if (pending.length && mode) {
      const n = await applyQuests(mode, pending.splice(0))
      if (n) emit({ questsUpdated: status.questsUpdated + n })
    }
  }
  for (const e of events) {
    if (e.kind === 'mode') {
      await flush()
      mode = e.mode
      emit({ mode })
    } else if (e.kind === 'quest') pending.push(e)
    else if (e.kind === 'raid-map') {
      emit({ map: e.map, inRaid: false })
      if (settings.openMap && e.online && !initial) broadcast('gamelog:raid', { map: e.map, mode })
    } else if (e.kind === 'raid-start') emit({ inRaid: true })
    else if (e.kind === 'raid-end') emit({ inRaid: false })
    emit({ lastEvent: describe(e) })
  }
  await flush()
}

function describe(e: LogEvent): string {
  const at = e.time.slice(11, 19)
  switch (e.kind) {
    case 'mode':
      return `${at} · mode ${e.mode === 'pve' ? 'PvE' : 'PvP'}`
    case 'raid-map':
      return `${at} · raid trouvé : ${e.map}`
    case 'raid-start':
      return `${at} · début du raid`
    case 'raid-end':
      return `${at} · fin du raid`
    case 'quest':
      return `${at} · quête ${e.status === 'started' ? 'commencée' : e.status === 'finished' ? 'terminée' : 'ratée'}`
  }
}

/** Lit ce qui a été ajouté à un fichier depuis le dernier passage */
async function readNew(path: string, fromStart: boolean): Promise<LogEvent[]> {
  let f = files.get(path)
  const size = (await stat(path)).size
  if (!f) {
    f = { pos: fromStart ? 0 : size, rest: '', decoder: new StringDecoder('utf8') }
    files.set(path, f)
  }
  if (size < f.pos) f.pos = 0 // fichier recréé
  if (size === f.pos) return []
  const fh = await open(path, 'r')
  try {
    const buf = Buffer.alloc(size - f.pos)
    const { bytesRead } = await fh.read(buf, 0, buf.length, f.pos)
    f.pos += bytesRead
    const { entries, rest } = splitEntries(f.rest + f.decoder.write(buf.subarray(0, bytesRead)))
    f.rest = rest
    return entries.map(parseEvent).filter((e): e is LogEvent => e !== null)
  } finally {
    await fh.close()
  }
}

async function poll(): Promise<void> {
  if (!settings.enabled) return
  try {
    const logs = await findLogsPath()
    if (!logs) {
      emit({
        logsPath: null,
        folder: null,
        message: 'Dossier des logs du jeu introuvable : choisis-le à la main.'
      })
    } else {
      const latest = latestLogFolder(await readdir(logs))
      if (!latest)
        emit({ logsPath: logs, folder: null, message: 'Aucune session de jeu dans ce dossier.' })
      else {
        // Nouvelle session du jeu : ses fichiers sont lus depuis le début (le mode est en tête)
        const fresh = folder !== null && latest !== folder
        if (latest !== folder) {
          files.clear()
          folder = latest
        }
        const events: LogEvent[] = []
        for (const p of await logFiles(join(logs, latest))) {
          const isNew = !files.has(p)
          events.push(...(await readNew(p, fresh || (isNew && /application/i.test(p)))))
        }
        // Les fichiers sont lus l'un après l'autre : on remet les événements dans l'ordre
        events.sort((a, b) => a.time.localeCompare(b.time))
        await handle(events)
        initial = false
        emit({ logsPath: logs, folder: latest, message: '' })
      }
    }
  } catch (e) {
    emit({ message: e instanceof Error ? e.message : String(e) })
  }
  if (settings.enabled) timer = setTimeout(() => void poll(), POLL_MS)
}

function start(): void {
  stop()
  files.clear()
  folder = null
  initial = true
  emit({ watching: true, message: 'Recherche des logs du jeu…' })
  void poll()
}

function stop(): void {
  if (timer) clearTimeout(timer)
  timer = null
  emit({ watching: false, inRaid: false })
}

/**
 * Rattrapage : relit les notifications de toutes les sessions enregistrées, dans l'ordre, pour
 * remettre à jour les quêtes commencées et terminées avant l'activation du suivi.
 */
async function importHistory(): Promise<{ events: number; sessions: number }> {
  const logs = await findLogsPath()
  if (!logs) throw new Error('Dossier des logs du jeu introuvable.')
  const sessions = (await readdir(logs)).filter((n) => /^log_/.test(n))
  const events: LogEvent[] = []
  for (const s of sessions)
    for (const p of await logFiles(join(logs, s))) {
      const { entries } = splitEntries((await readFile(p, 'utf8')) + '\n')
      events.push(...entries.map(parseEvent).filter((e): e is LogEvent => e !== null))
    }
  events.sort((a, b) => a.time.localeCompare(b.time))
  // Chaque session commence par son mode : on regroupe les quêtes par mode
  const byMode: Record<GameMode, LogEvent[]> = { regular: [], pve: [] }
  let mode: GameMode | null = null
  for (const e of events) {
    if (e.kind === 'mode') mode = e.mode
    else if (e.kind === 'quest' && mode) byMode[mode].push(e)
  }
  const n = (await applyQuests('regular', byMode.regular)) + (await applyQuests('pve', byMode.pve))
  emit({ questsUpdated: status.questsUpdated + n })
  return { events: n, sessions: sessions.length }
}

async function saveSettings(patch: Partial<GameLogSettings>): Promise<GameLogSettings> {
  settings = {
    enabled: patch.enabled ?? settings.enabled,
    openMap: patch.openMap ?? settings.openMap,
    logsPath: patch.logsPath === undefined ? settings.logsPath : patch.logsPath || null
  }
  await writeFile(settingsPath(), JSON.stringify(settings)).catch(() => {})
  if (settings.enabled) start()
  else stop()
  return settings
}

export async function initGameLog(): Promise<void> {
  try {
    settings = { ...DEFAULTS, ...JSON.parse(await readFile(settingsPath(), 'utf-8')) }
  } catch {
    settings = { ...DEFAULTS }
  }
  ipcMain.handle('gamelog:get', () => ({ settings, status }))
  ipcMain.handle('gamelog:save', (_e, patch: Partial<GameLogSettings>) => saveSettings(patch ?? {}))
  ipcMain.handle('gamelog:import', () => importHistory())
  ipcMain.handle('gamelog:pick', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const opts = { title: 'Dossier Logs de Tarkov', properties: ['openDirectory' as const] }
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    return r.canceled || !r.filePaths[0] ? settings : saveSettings({ logsPath: r.filePaths[0] })
  })
  if (settings.enabled) start()
}
