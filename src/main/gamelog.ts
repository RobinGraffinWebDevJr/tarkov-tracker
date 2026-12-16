import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { existsSync } from 'fs'
import { open, readdir, readFile, stat } from 'fs/promises'
import { basename, dirname, join } from 'path'
import {
  applyQuestEvent,
  emptyRaidOpen,
  latestLogFolder,
  logFolderKey,
  parseEvents,
  raidOpen,
  splitEntries,
  WATCHED_LOG,
  type LogEvent,
  type RaidOpenState
} from '../shared/gamelog'
import {
  buildView,
  closeOpenRaid,
  emptyLogData,
  reduceLog,
  restoreLogData,
  type LogData,
  type LogDataView
} from '../shared/logdata'
import type { GameLogSettings, GameLogStatus, GameMode, Quest } from '../shared/types'
import { getQuests } from './quests'
import { getPriceIndex } from './prices'
import { loadQuestProgress, saveQuestProgress } from './progress'
import { clearPosition } from './position'
import { readJson, writeJson } from './safejson'
import { addWarning } from './warnings'
import { newTail, rewindIfTruncated, type TailState } from './logtail'
import { noRaid, trackRaid, type RaidTracking } from '../shared/timers.ts'

/**
 * Suivi automatique (désactivé par défaut) : lecture seule des fichiers de logs que le jeu écrit
 * sur le disque. Aucun accès au processus du jeu, à sa mémoire ni à son trafic réseau.
 * Les données tirées des logs (profil, raids, problèmes, gains, ventes) sont gardées par mode dans
 * userData/logdata-<mode>.json, sans pseudo, identifiant en clair ni IP (voir shared/logdata.ts).
 */

const POLL_MS = 2000
const SAVE_MS = 5000
const DEFAULTS: GameLogSettings = { enabled: false, logsPath: null, openMap: true }
const NO_LIVE: GameLogStatus['live'] = { ping: null, lose: null, connected: false, at: null }

let settings: GameLogSettings = { ...DEFAULTS }
let status: GameLogStatus = {
  watching: false,
  logsPath: null,
  folder: null,
  mode: null,
  map: null,
  inRaid: false,
  raid: null,
  lastEvent: null,
  questsUpdated: 0,
  message: '',
  live: NO_LIVE
}
let timer: NodeJS.Timeout | null = null
/** Change à chaque démarrage/arrêt : un passage d'une ancienne génération s'arrête sans rien écrire */
let generation = 0
/** Passage en cours : jamais deux en parallèle */
let inFlight: Promise<void> | null = null
/** Position lue et reste à relire, par fichier */
const files = new Map<string, TailState>()
let folder: string | null = null
let raidOpenState: RaidOpenState = emptyRaidOpen()
let tracking: RaidTracking = noRaid()
/** Premier passage après l'activation : on rattrape l'état sans ouvrir de map */
let initial = true

const settingsPath = (): string => join(app.getPath('userData'), 'gamelog-settings.json')
const dataPath = (mode: GameMode): string => join(app.getPath('userData'), `logdata-${mode}.json`)

function emit(patch: Partial<GameLogStatus>): void {
  status = { ...status, ...patch }
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('gamelog:status', status)
}
function broadcast(channel: string, payload: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send(channel, payload)
}

// ---------------------------------------------------------------- données par mode

const data = new Map<GameMode, LogData>()
const dirty = new Set<GameMode>()
let saveTimer: NodeJS.Timeout | null = null

/** Import d'un fichier de données : remplace le journal du mode, écrit tout de suite */
export async function replaceLogData(mode: GameMode, d: LogData): Promise<void> {
  setData(mode, d)
  await flushData()
}

async function getData(mode: GameMode): Promise<LogData> {
  let d = data.get(mode)
  if (!d) {
    const r = await readJson<unknown>(dataPath(mode)) // erreur d'E/S : propagée, rien n'est mis en cache
    if (r.kind === 'ok') d = restoreLogData(r.value)
    else if (r.kind === 'missing') d = emptyLogData()
    else {
      const kept = r.corruptCopy ? ` Le fichier abîmé est conservé : ${r.corruptCopy}.` : ''
      if (r.kind === 'recovered') {
        addWarning(`Journal de jeu : fichier illisible, dernière sauvegarde restaurée.${kept}`)
        d = restoreLogData(r.value)
      } else {
        addWarning(`Journal de jeu : fichier illisible et aucune sauvegarde, journal vide.${kept}`)
        d = emptyLogData()
      }
    }
    data.set(mode, d)
  }
  return d
}

let flushing: Promise<void> = Promise.resolve()

/** Écrit les journaux modifiés. Un mode n'est retiré de `dirty` qu'une fois l'écriture réussie. */
export function flushData(): Promise<void> {
  flushing = flushing.then(doFlush, doFlush)
  return flushing
}

async function doFlush(): Promise<void> {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = null
  let failed = false
  for (const mode of [...dirty]) {
    const d = data.get(mode)
    if (!d) {
      dirty.delete(mode)
      continue
    }
    try {
      await writeJson(dataPath(mode), d)
      // Modifié pendant l'écriture : reste à écrire
      if (data.get(mode) === d) dirty.delete(mode)
      else failed = true
    } catch (e) {
      failed = true
      addWarning(
        `Journal de jeu : sauvegarde impossible (${e instanceof Error ? e.message : String(e)}).`
      )
    }
    broadcast('gamelog:data:changed', mode)
  }
  // Nouvel essai plus tard pour ce qui n'a pas pu être écrit
  if (failed && dirty.size && !saveTimer) saveTimer = setTimeout(() => void flushData(), SAVE_MS)
}

function setData(mode: GameMode, d: LogData): void {
  data.set(mode, d)
  dirty.add(mode)
  // Écriture et rafraîchissement de l'interface groupés : en raid, les mesures réseau arrivent sans arrêt
  if (!saveTimer) saveTimer = setTimeout(() => void flushData(), SAVE_MS)
}

/** Le profil lu dans les logs met à jour le niveau et la faction de l'onglet Quêtes */
async function applyProfile(mode: GameMode, before: LogData, after: LogData): Promise<void> {
  const pr = after.profile
  if (!pr || pr.at === before.profile?.at) return
  const p = await loadQuestProgress(mode)
  const faction = pr.side ?? p.faction
  if (p.level === pr.level && p.faction === faction) return
  await saveQuestProgress(mode, { ...p, level: pr.level, faction })
  broadcast('quests:progress:changed', mode)
}

async function questName(mode: GameMode): Promise<(id: string) => string | null> {
  const byId = await questsById(mode).catch(() => new Map<string, Quest>())
  return (id) => byId.get(id)?.name ?? null
}

async function getView(mode: GameMode): Promise<LogDataView> {
  const d = await getData(mode)
  const index = await getPriceIndex(mode).catch(() => null)
  const items = new Map((index?.index.items ?? []).map((i) => [i.id, i]))
  return buildView(
    mode,
    d,
    (tpl) => {
      const it = items.get(tpl)
      return it ? { name: it.name, icon: it.iconLink } : null
    },
    await questName(mode)
  )
}

// ---------------------------------------------------------------- dossiers

/**
 * Dossier Logs du jeu : uniquement celui que le joueur a choisi (le jeu n'est ni cherché dans le
 * registre ni sur le disque). Accepte le dossier d'installation, le dossier Logs, un dossier de
 * session log_… (on remonte) ou le dossier qui contient l'installation.
 */
async function resolveLogs(dir: string): Promise<{ path: string | null; detail: string }> {
  const candidates = [join(dir, 'Logs'), join(dir, 'build', 'Logs'), dir]
  if (/^log_/i.test(basename(dir))) candidates.unshift(dirname(dir))
  const subs = await readdir(dir, { withFileTypes: true }).catch(() => [])
  for (const s of subs) if (s.isDirectory()) candidates.push(join(dir, s.name, 'Logs'))
  let first: { path: string; names: string[] } | null = null
  for (const c of candidates) {
    if (!existsSync(c)) continue
    const names = await readdir(c).catch(() => null)
    if (!names) continue
    if (latestLogFolder(names)) return { path: c, detail: '' }
    first ??= { path: c, names }
  }
  if (!first) return { path: null, detail: `dossier introuvable : ${dir}` }
  const sample = first.names.slice(0, 3).join(', ')
  return {
    path: first.path,
    detail: `${first.names.length} élément(s) dans ${first.path}, aucun dossier « log_AAAA.MM.JJ_… »${
      sample ? ` (ex. ${sample})` : ''
    }`
  }
}

async function findLogsPath(): Promise<{ path: string | null; detail: string }> {
  return settings.logsPath
    ? resolveLogs(settings.logsPath)
    : { path: null, detail: 'aucun dossier choisi' }
}

/** Fichiers suivis d'un dossier de session (et de ses sous-dossiers) */
async function logFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...(await logFiles(p)))
    else if (WATCHED_LOG.test(e.name)) out.push(p)
  }
  return out
}

let questsCache: { mode: GameMode; byId: Map<string, Quest> } | null = null
async function questsById(mode: GameMode): Promise<Map<string, Quest>> {
  if (questsCache?.mode !== mode) {
    const d = await getQuests(mode)
    questsCache = { mode, byId: new Map(d.quests.map((q) => [q.id, q])) }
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

/** Événements d'un mode → quêtes, données du journal, profil */
async function applyMode(mode: GameMode, events: LogEvent[], quests: boolean): Promise<number> {
  if (!events.length) return 0
  const n = quests ? await applyQuests(mode, events) : 0
  const before = await getData(mode)
  const after = reduceLog(before, events)
  if (after.lastTime !== before.lastTime) {
    setData(mode, after)
    await applyProfile(mode, before, after)
  }
  return n
}

function live(e: LogEvent): void {
  if (e.kind === 'net-stats')
    emit({ live: { ping: e.rtt, lose: e.lose, connected: true, at: e.time } })
  else if (e.kind === 'net-state')
    emit({
      live:
        e.state === 'disconnected'
          ? NO_LIVE
          : { ...status.live, connected: e.state === 'connected', at: e.time }
    })
  else if (e.kind === 'raid-end') emit({ live: NO_LIVE })
}

async function handle(events: LogEvent[]): Promise<void> {
  let mode = status.mode
  const pending: LogEvent[] = []
  const flush = async (): Promise<void> => {
    // Sans « Session mode » lu, on ne sait pas quel fichier mettre à jour : on attend
    if (pending.length && mode) {
      // Au premier passage, les quêtes déjà passées de la session ne sont pas rejouées
      const n = await applyMode(mode, pending.splice(0), !initial)
      if (n) emit({ questsUpdated: status.questsUpdated + n })
    }
  }
  for (const e of events) {
    if (e.kind === 'mode') {
      await flush()
      mode = e.mode
      emit({ mode })
    } else pending.push(e)
    // Carte ouverte au premier signal du lancement (NetworkGameCreate ou, raid scav, scène chargée)
    const opening = raidOpen(raidOpenState, e)
    raidOpenState = opening.state
    if (opening.open && !initial) clearPosition()
    if (opening.open && settings.openMap && !initial)
      broadcast('gamelog:raid', { map: opening.open, mode })
    if (e.kind === 'raid-map' || e.kind === 'scene') {
      emit({ map: e.map, inRaid: false })
    } else if (e.kind === 'raid-start') emit({ inRaid: true })
    else if (e.kind === 'raid-end') {
      emit({ inRaid: false })
      if (!initial) {
        clearPosition()
        broadcast('gamelog:raid-end', null)
      }
    }
    const next = trackRaid(tracking, e, status.map)
    if (next.raid !== tracking.raid) emit({ raid: next.raid })
    tracking = next
    live(e)
    const d = describe(e)
    if (d) emit({ lastEvent: d })
  }
  await flush()
}

function describe(e: LogEvent): string | null {
  const at = e.time.slice(11, 19)
  switch (e.kind) {
    case 'mode':
      return `${at} · mode ${e.mode === 'pve' ? 'PvE' : 'PvP'}`
    case 'raid-map':
      return `${at} · raid trouvé : ${e.map}`
    case 'scene':
      return `${at} · map chargée : ${e.map}`
    case 'raid-start':
      return `${at} · début du raid`
    case 'raid-end':
      return `${at} · fin du raid`
    case 'quest':
      return `${at} · quête ${e.status === 'started' ? 'commencée' : e.status === 'finished' ? 'terminée' : 'ratée'}`
    case 'profile':
      return `${at} · profil lu (niveau ${e.profile.level})`
    case 'flea-sale':
      return `${at} · vente au marché aux puces`
    case 'matching-failed':
      return `${at} · recherche de partie ${e.reason === 'cancelled' ? 'annulée' : 'interrompue'}`
    case 'net-timeout':
      return `${at} · coupure réseau`
    default:
      return null
  }
}

const parseText = (text: string): LogEvent[] => splitEntries(text).entries.flatMap(parseEvents)

/** Lit ce qui a été ajouté à un fichier depuis le dernier passage */
async function readNew(path: string, fromStart: boolean): Promise<LogEvent[]> {
  let f = files.get(path)
  const size = (await stat(path)).size
  if (!f) {
    f = newTail(fromStart ? 0 : size)
    files.set(path, f)
  }
  rewindIfTruncated(f, size) // fichier recréé ou tronqué
  if (size === f.pos) return []
  const fh = await open(path, 'r')
  try {
    const buf = Buffer.alloc(size - f.pos)
    const { bytesRead } = await fh.read(buf, 0, buf.length, f.pos)
    f.pos += bytesRead
    const { entries, rest } = splitEntries(f.rest + f.decoder.write(buf.subarray(0, bytesRead)))
    f.rest = rest
    return entries.flatMap(parseEvents)
  } finally {
    await fh.close()
  }
}

async function pollOnce(g: number): Promise<void> {
  try {
    const { path: logs, detail } = await findLogsPath()
    if (!logs) {
      emit({
        logsPath: null,
        folder: null,
        message: `Choisis le dossier d'installation du jeu (ou son dossier Logs) pour démarrer le suivi (${detail}).`
      })
    } else {
      const latest = latestLogFolder(await readdir(logs))
      if (!latest)
        emit({
          logsPath: logs,
          folder: null,
          message: `Aucune session de jeu dans ce dossier : ${detail}`
        })
      else {
        // Nouvelle session du jeu : ses fichiers sont lus depuis le début (le mode est en tête)
        const fresh = folder !== null && latest !== folder
        if (latest !== folder) {
          // Jeu relancé : un raid resté ouvert dans l'ancienne session n'existe plus
          if (fresh) {
            tracking = noRaid()
            emit({ inRaid: false, raid: null })
          }
          files.clear()
          folder = latest
          if (fresh)
            for (const m of ['regular', 'pve'] as const) {
              const d = await getData(m)
              const c = closeOpenRaid(d)
              if (c !== d) setData(m, c)
            }
        }
        const events: LogEvent[] = []
        for (const p of await logFiles(join(logs, latest))) {
          // Session en cours à l'activation : tout est relu (le journal ignore ce qu'il a déjà vu)
          events.push(...(await readNew(p, fresh || !files.has(p))))
        }
        // Les fichiers sont lus l'un après l'autre : on remet les événements dans l'ordre
        events.sort((a, b) => a.time.localeCompare(b.time))
        if (g !== generation) return // arrêté ou redémarré pendant la lecture
        await handle(events)
        initial = false
        emit({ logsPath: logs, folder: latest, message: '' })
      }
    }
  } catch (e) {
    if (g === generation) emit({ message: e instanceof Error ? e.message : String(e) })
  }
}

/** Un passage, puis le suivant dans POLL_MS ; abandonné si une nouvelle génération a démarré. */
async function poll(g: number): Promise<void> {
  if (g !== generation || !settings.enabled) return
  const run = pollOnce(g)
  inFlight = run
  await run
  if (inFlight === run) inFlight = null
  if (g === generation && settings.enabled) timer = setTimeout(() => void poll(g), POLL_MS)
}

function start(): void {
  stop()
  const g = generation
  emit({ watching: true, message: 'Recherche des logs du jeu…' })
  // On attend la fin d'un éventuel passage de l'ancienne génération avant de repartir de zéro
  void (inFlight ?? Promise.resolve()).then(() => {
    if (g !== generation) return
    files.clear()
    folder = null
    initial = true
    raidOpenState = emptyRaidOpen()
    tracking = noRaid()
    return poll(g)
  })
}

function stop(): void {
  generation++
  if (timer) clearTimeout(timer)
  timer = null
  emit({ watching: false, inRaid: false, raid: null, live: NO_LIVE })
  void flushData()
}

/**
 * Rattrapage : relit toutes les sessions enregistrées, dans l'ordre, pour remettre à jour les
 * quêtes et reconstruire le journal (profil, raids, problèmes, gains, ventes) de zéro.
 */
async function importHistory(): Promise<{ events: number; sessions: number }> {
  const { path: logs, detail } = await findLogsPath()
  if (!logs) throw new Error(`Choisis d'abord le dossier du jeu (${detail}).`)
  const sessions = (await readdir(logs))
    .filter((n) => logFolderKey(n) !== null)
    .sort((a, b) => logFolderKey(a)!.localeCompare(logFolderKey(b)!))
  const byMode: Record<GameMode, LogEvent[]> = { regular: [], pve: [] }
  const rebuilt: Record<GameMode, LogData> = { regular: emptyLogData(), pve: emptyLogData() }
  for (const s of sessions) {
    const events: LogEvent[] = []
    for (const p of await logFiles(join(logs, s)))
      events.push(...parseText((await readFile(p, 'utf8')) + '\n'))
    events.sort((a, b) => a.time.localeCompare(b.time))
    // Chaque session commence par son mode
    const session: Record<GameMode, LogEvent[]> = { regular: [], pve: [] }
    let mode: GameMode | null = null
    for (const e of events) {
      if (e.kind === 'mode') mode = e.mode
      else if (mode) session[mode].push(e)
    }
    for (const m of ['regular', 'pve'] as const) {
      byMode[m].push(...session[m].filter((e) => e.kind === 'quest'))
      // Un raid ne se prolonge pas d'une session à l'autre
      const d = reduceLog(rebuilt[m], session[m])
      rebuilt[m] = closeOpenRaid({ ...d, pending: { ...d.pending, candidates: [] } })
    }
  }
  const n = (await applyQuests('regular', byMode.regular)) + (await applyQuests('pve', byMode.pve))
  for (const m of ['regular', 'pve'] as const) {
    const before = await getData(m)
    // Le journal reconstruit remplace l'ancien, sauf si l'historique est vide pour ce mode
    if (rebuilt[m].lastTime) {
      setData(m, rebuilt[m])
      await applyProfile(m, before, rebuilt[m])
    }
  }
  await flushData()
  emit({ questsUpdated: status.questsUpdated + n })
  return { events: n, sessions: sessions.length }
}

async function saveSettings(patch: Partial<GameLogSettings>): Promise<GameLogSettings> {
  settings = {
    enabled: patch.enabled ?? settings.enabled,
    openMap: patch.openMap ?? settings.openMap,
    logsPath: patch.logsPath === undefined ? settings.logsPath : patch.logsPath || null
  }
  await writeJson(settingsPath(), settings).catch(() => {})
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
  ipcMain.handle('gamelog:data', (_e, mode: GameMode) =>
    getView(mode === 'pve' ? 'pve' : 'regular')
  )
  ipcMain.handle('gamelog:pick', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const opts = {
      title: "Dossier d'installation de Tarkov (ou son dossier Logs)",
      properties: ['openDirectory' as const]
    }
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    return r.canceled || !r.filePaths[0] ? settings : saveSettings({ logsPath: r.filePaths[0] })
  })
  // Fermeture : on attend que le journal soit écrit avant de quitter vraiment
  let flushedForQuit = false
  app.on('before-quit', (e) => {
    if (flushedForQuit) return
    e.preventDefault()
    flushedForQuit = true
    stop()
    // Délai maximal : une écriture bloquée (antivirus) ne doit pas empêcher de fermer
    void Promise.race([flushData(), new Promise((r) => setTimeout(r, 5000))]).finally(() =>
      app.quit()
    )
  })
  if (settings.enabled) start()
}
