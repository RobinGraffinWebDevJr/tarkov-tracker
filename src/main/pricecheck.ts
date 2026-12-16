import {
  app,
  BrowserWindow,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  shell,
  systemPreferences,
  type NativeImage
} from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { mkdir, readdir, readFile, rm, writeFile } from 'fs/promises'
import { writeFileAtomic } from './safejson'
import { is } from '@electron-toolkit/utils'
import { createWorker, OEM, type Worker } from 'tesseract.js'
import { matchItem, priceSummary } from '../shared/pricecheck'
import { keepReasonsFor, type KeepReason } from '../shared/keep'
import type { GameMode, PriceCheckResult, PriceCheckSettings } from '../shared/types'
import { getPriceIndex } from './prices'
import { isInternalNavigation } from './openext'
import { getKeepList } from './keep'
import { capturesToDelete, mergeSettings } from './pricecheckutil'

/**
 * Raccourci prix : la touche capture l'écran autour de la souris (lecture d'écran passive, rien
 * n'est injecté dans le jeu), lit le nom de l'objet survolé dans l'infobulle et affiche ses prix
 * dans une petite fenêtre transparente par-dessus le jeu (fenêtré sans bordure).
 */

const DEFAULTS: PriceCheckSettings = { enabled: false, accelerator: 'F7', mode: 'regular' }
/**
 * Zone lue autour du curseur, en pixels d'écran à 1080p (mise à l'échelle selon la hauteur de
 * l'écran). À recaler sur de vraies captures : l'infobulle s'ouvre à droite et sous le curseur.
 */
const ZONE_1080 = { left: 60, right: 640, up: 80, down: 160 }
const OVERLAY = { width: 360, height: 260, hideAfterMs: 7000 }
/** Captures gardées pour recaler la zone et la lecture */
const KEEP_CAPTURES = 20

let settings: PriceCheckSettings = { ...DEFAULTS }
/** Dossier des données de langue livrées avec l'appli (resources/tessdata), s'il est là */
function tessdataDir(): string | null {
  const dir = is.dev
    ? join(app.getAppPath(), 'resources', 'tessdata')
    : join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'tessdata')
  return existsSync(join(dir, 'fra.traineddata')) ? dir : null
}

let worker: Promise<Worker> | null = null
let overlay: BrowserWindow | null = null
let hideTimer: NodeJS.Timeout | null = null
let busy = false
/** Touche actuellement enregistrée auprès du système */
let registered: string | null = null
let last: PriceCheckResult | null = null

const settingsPath = (): string => join(app.getPath('userData'), 'pricecheck-settings.json')
const capturesDir = (): string => join(app.getPath('documents'), 'Tarkov Tracker', 'prix')

function ocr(): Promise<Worker> {
  if (!worker) {
    const cachePath = join(app.getPath('userData'), 'ocr')
    worker = mkdir(cachePath, { recursive: true })
      .then(() => {
        // Données de langue embarquées : la lecture marche hors ligne dès le premier usage. Sans
        // elles (build incomplet), Tesseract les télécharge une fois et les garde dans cachePath.
        const local = tessdataDir()
        return createWorker(
          'fra',
          OEM.LSTM_ONLY,
          local ? { langPath: local, gzip: false, cachePath, cacheMethod: 'none' } : { cachePath }
        )
      })
      .catch((e) => {
        worker = null
        throw e
      })
  }
  return worker
}

/**
 * Texte clair sur fond sombre → texte sombre sur fond clair, agrandi ×2 : ce que Tesseract lit
 * le mieux. On garde le canal le plus fort, ce qui marche quel que soit l'ordre des canaux.
 */
function prepare(img: NativeImage): Buffer {
  const big = img.resize({ width: img.getSize().width * 2, quality: 'best' })
  const { width, height } = big.getSize()
  const px = big.toBitmap()
  for (let i = 0; i < px.length; i += 4) {
    const v = 255 - Math.max(px[i], px[i + 1], px[i + 2])
    px[i] = px[i + 1] = px[i + 2] = v
    px[i + 3] = 255
  }
  return nativeImage.createFromBitmap(px, { width, height }).toPNG()
}

/** Écran sous la souris, en résolution native, et position du curseur dans cette image */
async function captureAroundCursor(): Promise<{
  crop: NativeImage
  cursor: { x: number; y: number }
}> {
  const point = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(point)
  const scale = display.scaleFactor
  const size = {
    width: Math.round(display.size.width * scale),
    height: Math.round(display.size.height * scale)
  }
  // macOS demande l'autorisation « Enregistrement de l'écran » ; Windows n'en demande aucune.
  // Une fois accordée, macOS propose de relancer l'appli : c'est le système qui la ferme.
  if (
    process.platform === 'darwin' &&
    systemPreferences.getMediaAccessStatus('screen') === 'denied'
  ) {
    void shell.openExternal(
      'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture'
    )
    throw new Error(
      "Enregistrement de l'écran refusé. Autorise Tarkov Tracker dans Réglages Système > Confidentialité et sécurité > Enregistrement de l'écran, puis relance l'appli."
    )
  }
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size })
  const src = sources.find((s) => s.display_id === String(display.id)) ?? sources[0]
  if (!src) throw new Error('Capture d’écran impossible')
  const full = src.thumbnail
  const { width, height } = full.getSize()
  const cx = Math.round((point.x - display.bounds.x) * (width / display.bounds.width))
  const cy = Math.round((point.y - display.bounds.y) * (height / display.bounds.height))
  return { crop: cropAround(full, cx, cy), cursor: { x: cx, y: cy } }
}

/** Zone de lecture autour du curseur (cx, cy), en pixels de l'image */
function cropAround(img: NativeImage, cx: number, cy: number): NativeImage {
  const { width, height } = img.getSize()
  const k = height / 1080
  const x = Math.max(0, cx - Math.round(ZONE_1080.left * k))
  const y = Math.max(0, cy - Math.round(ZONE_1080.up * k))
  return img.crop({
    x,
    y,
    width: Math.min(width, cx + Math.round(ZONE_1080.right * k)) - x,
    height: Math.min(height, cy + Math.round(ZONE_1080.down * k)) - y
  })
}

/** Pourquoi garder l'objet : quêtes en cours, planque jusqu'au bout, chapitres commencés */
async function keepReasons(mode: GameMode, itemId: string): Promise<KeepReason[]> {
  try {
    const list = await getKeepList(mode, {
      quests: 'active',
      hideout: 'all',
      story: 'started',
      map: null
    })
    return keepReasonsFor(list, itemId)
  } catch {
    return []
  }
}

/** Seule la zone lue autour du curseur est gardée (jamais l'écran entier). */
async function saveCapture(
  crop: NativeImage,
  result: PriceCheckResult,
  cursor: { x: number; y: number }
): Promise<void> {
  const dir = capturesDir()
  await mkdir(dir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  await Promise.all([
    writeFile(join(dir, `${stamp}-zone.png`), crop.toPNG()),
    writeFile(
      join(dir, `${stamp}.json`),
      JSON.stringify({ cursor, zone1080: ZONE_1080, ...result }, null, 2)
    )
  ])
  await pruneCaptures()
}

/** Supprime les anciennes captures d'écran entier et les séries au-delà de la limite */
async function pruneCaptures(): Promise<void> {
  const dir = capturesDir()
  const names = await readdir(dir).catch(() => [] as string[])
  for (const f of capturesToDelete(names, KEEP_CAPTURES)) await rm(join(dir, f), { force: true })
}

/** Lecture + correspondance + prix, à partir d'une image déjà découpée */
export async function checkImage(crop: NativeImage, mode: GameMode): Promise<PriceCheckResult> {
  const t0 = Date.now()
  const [w, prices] = await Promise.all([ocr(), getPriceIndex(mode)])
  const { data } = await w.recognize(prepare(crop))
  const text = data.text.trim()
  const m = matchItem(text, prices.index)
  if (!m) return { status: 'notfound', text, ms: Date.now() - t0, pricesAt: prices.fetchedAt }
  return {
    status: 'ok',
    text,
    ms: Date.now() - t0,
    pricesAt: prices.fetchedAt,
    item: m.item,
    score: m.score,
    variants: m.variants.length,
    summary: priceSummary(m.item),
    keep: await keepReasons(mode, m.item.id)
  }
}

function getOverlay(): BrowserWindow {
  if (overlay && !overlay.isDestroyed()) return overlay
  overlay = new BrowserWindow({
    width: OVERLAY.width,
    height: OVERLAY.height,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    }
  })
  // L'infobulle n'ouvre ni fenêtre ni autre page
  overlay.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  overlay.webContents.on('will-navigate', (e, url) => {
    if (!isInternalNavigation(url, overlay?.webContents.getURL() ?? '')) e.preventDefault()
  })
  overlay.setAlwaysOnTop(true, 'screen-saver')
  overlay.setIgnoreMouseEvents(true)
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  if (is.dev && process.env['ELECTRON_RENDERER_URL'])
    void overlay.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#overlay`)
  else void overlay.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'overlay' })
  return overlay
}

function showOverlay(result: PriceCheckResult): void {
  const win = getOverlay()
  const point = screen.getCursorScreenPoint()
  const area = screen.getDisplayNearestPoint(point).workArea
  // À gauche du curseur : l'infobulle du jeu s'ouvre à droite, on ne la cache pas
  let x = point.x - OVERLAY.width - 24
  if (x < area.x) x = point.x + 24
  const y = Math.min(Math.max(area.y, point.y - 40), area.y + area.height - OVERLAY.height)
  win.setBounds({ x, y, width: OVERLAY.width, height: OVERLAY.height })
  const send = (): void => win.webContents.send('price:result', result)
  if (win.webContents.isLoading()) win.webContents.once('did-finish-load', send)
  else send()
  win.showInactive()
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => win.hide(), OVERLAY.hideAfterMs)
}

async function onHotkey(): Promise<void> {
  if (busy) return
  busy = true
  try {
    const { crop, cursor } = await captureAroundCursor()
    showOverlay({ status: 'reading', text: '', ms: 0, pricesAt: 0 })
    const result = await checkImage(crop, settings.mode)
    last = result
    showOverlay(result)
    for (const w of BrowserWindow.getAllWindows())
      if (w !== overlay) w.webContents.send('price:result', result)
    await saveCapture(crop, result, cursor).catch(() => {})
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const result: PriceCheckResult = {
      status: 'error',
      text: /failed to get sources/i.test(msg)
        ? "Capture d'écran refusée par le système (sur macOS : autoriser l'enregistrement de l'écran)."
        : msg,
      ms: 0,
      pricesAt: 0
    }
    last = result
    showOverlay(result)
    for (const w of BrowserWindow.getAllWindows())
      if (w !== overlay) w.webContents.send('price:result', result)
  } finally {
    busy = false
  }
}

/** (Ré)enregistre la touche ; renvoie un message d'erreur si elle est refusée */
function applyHotkey(): string | null {
  // Ne retire que notre propre touche (pas celles d'éventuels autres raccourcis de l'appli)
  if (registered) {
    try {
      globalShortcut.unregister(registered)
    } catch {
      /* déjà libérée */
    }
    registered = null
  }
  if (!settings.enabled) return null
  try {
    const ok = globalShortcut.register(settings.accelerator, () => void onHotkey())
    if (ok) registered = settings.accelerator
    return ok ? null : `La touche ${settings.accelerator} est déjà prise par une autre application.`
  } catch {
    return `Touche invalide : ${settings.accelerator}`
  }
}

async function saveSettings(patch: Partial<PriceCheckSettings>): Promise<string | null> {
  const merged = mergeSettings(settings, patch)
  settings = merged.settings
  await writeFileAtomic(settingsPath(), JSON.stringify(settings)).catch(() => {})
  const hotkeyError = applyHotkey()
  return merged.error ?? hotkeyError
}

/** La fenêtre cachée compte comme ouverte : sans ça l'appli ne quitterait pas sous Windows */
export function closeOverlay(): void {
  if (overlay && !overlay.isDestroyed()) overlay.destroy()
  overlay = null
}

export async function initPriceCheck(): Promise<void> {
  try {
    const saved = JSON.parse(await readFile(settingsPath(), 'utf-8')) as Partial<PriceCheckSettings>
    settings = mergeSettings({ ...DEFAULTS }, saved).settings
  } catch {
    settings = { ...DEFAULTS }
  }
  // Les anciennes captures d'écran entier (version précédente) sont supprimées
  void pruneCaptures()
  let error = applyHotkey()
  ipcMain.handle('price:settings', () => ({ settings, error }))
  ipcMain.handle('price:settings:save', async (_e, patch: Partial<PriceCheckSettings>) => {
    error = await saveSettings(patch ?? {})
    return { settings, error }
  })
  ipcMain.handle('price:last', () => last)
  ipcMain.handle('price:test', () => onHotkey())
  ipcMain.handle('price:open-dir', async () => {
    await mkdir(capturesDir(), { recursive: true })
    await shell.openPath(capturesDir())
  })
  // Préchargement : la première pression ne doit pas attendre le téléchargement des prix
  void getPriceIndex(settings.mode).catch(() => {})
  app.on('will-quit', () => {
    if (registered) globalShortcut.unregister(registered)
    void worker?.then((w) => w.terminate())
  })
}
