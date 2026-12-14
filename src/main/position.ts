import { app, dialog, ipcMain, BrowserWindow } from 'electron'
import { existsSync, watch, type FSWatcher } from 'fs'
import { readFile, stat, writeFile } from 'fs/promises'
import { join } from 'path'
import { parseScreenshotName, type PlayerPosition, type PositionState } from '../shared/screenshot'

/**
 * Position en raid d'après les captures d'écran du jeu (option désactivée par défaut). Seul le nom
 * des **nouveaux** fichiers du dossier choisi est lu : aucune image n'est ouverte, rien n'est modifié.
 */
interface Settings {
  enabled: boolean
  dir: string | null
}

/** Un fichier plus vieux n'est pas la capture qui vient d'être prise (copie, renommage) */
const FRESH_MS = 60_000
/** Sans suivi des logs pour signaler la fin du raid, une position finit par être oubliée */
const KEEP_MS = 60 * 60_000

const settingsPath = (): string => join(app.getPath('userData'), 'position-settings.json')
let settings: Settings = { enabled: false, dir: null }
let watcher: FSWatcher | null = null
let last: PlayerPosition | null = null
let lastName = ''
let error: string | null = null

function broadcast(): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('position:changed', last)
}

const state = (): PositionState => ({
  ...settings,
  last: last && Date.now() - last.at < KEEP_MS ? last : null,
  error
})

/** Nouveau raid ou fin de raid : l'ancienne position ne vaut plus */
export function clearPosition(): void {
  if (!last) return
  last = null
  broadcast()
}

async function onFile(dir: string, name: string): Promise<void> {
  if (name === lastName || !parseScreenshotName(name, 0)) return
  const info = await stat(join(dir, name)).catch(() => null)
  if (!info || Date.now() - info.mtimeMs > FRESH_MS) return
  lastName = name
  last = parseScreenshotName(name, Date.now())
  broadcast()
}

function start(): void {
  watcher?.close()
  watcher = null
  error = null
  const { enabled, dir } = settings
  if (!enabled || !dir) return
  if (!existsSync(dir)) {
    error = 'Le dossier des captures est introuvable.'
    return
  }
  try {
    watcher = watch(dir, (_event, name) => {
      if (name) void onFile(dir, String(name))
    })
    watcher.on('error', () => {
      error = 'Le dossier des captures n’est plus surveillé.'
    })
  } catch (e) {
    error = `Surveillance impossible : ${e instanceof Error ? e.message : String(e)}`
  }
}

async function apply(next: Settings): Promise<PositionState> {
  settings = next
  if (!next.enabled) clearPosition()
  start()
  await writeFile(settingsPath(), JSON.stringify(settings)).catch(() => {})
  return state()
}

async function pickFolder(win: BrowserWindow | null): Promise<string | null> {
  const usual = join(app.getPath('documents'), 'Escape From Tarkov', 'Screenshots')
  const options = {
    title: 'Dossier des captures d’écran du jeu',
    defaultPath: settings.dir ?? (existsSync(usual) ? usual : app.getPath('documents')),
    properties: ['openDirectory' as const]
  }
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return r.canceled ? null : (r.filePaths[0] ?? null)
}

export async function initPosition(): Promise<void> {
  const loaded = readFile(settingsPath(), 'utf-8')
    .then((t) => {
      const s = JSON.parse(t) as Partial<Settings>
      settings = { enabled: s.enabled === true, dir: typeof s.dir === 'string' ? s.dir : null }
      start()
    })
    .catch(() => {})
  ipcMain.handle('position:get', async () => {
    await loaded
    return state()
  })
  // Activer demande le dossier la première fois ; annuler le choix laisse l'option désactivée
  ipcMain.handle('position:enable', async (e, on: unknown) => {
    await loaded
    if (on !== true) return apply({ ...settings, enabled: false })
    const dir = settings.dir ?? (await pickFolder(BrowserWindow.fromWebContents(e.sender)))
    return dir ? apply({ enabled: true, dir }) : state()
  })
  ipcMain.handle('position:folder', async (e) => {
    await loaded
    const dir = await pickFolder(BrowserWindow.fromWebContents(e.sender))
    return dir ? apply({ ...settings, dir }) : state()
  })
}
