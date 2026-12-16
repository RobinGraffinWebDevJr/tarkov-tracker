import { app, BrowserWindow, ipcMain, nativeImage } from 'electron'
import { join } from 'path'
import { readFile, rm } from 'fs/promises'
import { writeFileAtomic } from './safejson'
import { bossIcons, isPortraitUrl, type BossIcon, type RawMob } from '../shared/bossicons'
import { NO_ITEMS, toFrench } from '../shared/questfr'

/**
 * Icône de l'appli au choix du joueur (fenêtre, barre des tâches) : le portrait d'un boss, mis en
 * forme par le renderer, est gardé dans userData/app-icon.png. L'icône de l'exe lui-même reste
 * le dessin original de build/ (fixé à la compilation). Sans choix : icône par défaut.
 */
const BASE = 'https://json.tarkov.dev'
const TTL_MS = 7 * 24 * 60 * 60 * 1000

const iconPath = (): string => join(app.getPath('userData'), 'app-icon.png')
const choicePath = (): string => join(app.getPath('userData'), 'app-icon.json')
const cachePath = (): string => join(app.getPath('userData'), 'bosses-cache.json')

let custom: Electron.NativeImage | null = null

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`${path} : HTTP ${res.status}`)
  return (await res.json()) as T
}

async function listBosses(): Promise<BossIcon[]> {
  const cached = await readFile(cachePath(), 'utf8')
    .then((t) => JSON.parse(t) as { at: number; bosses: BossIcon[] })
    .catch(() => null)
  if (cached && Date.now() - cached.at < TTL_MS) return cached.bosses
  try {
    const [maps, tr] = await Promise.all([
      getJson<{ data: { mobs: Record<string, RawMob> | RawMob[] } }>('regular/maps'),
      getJson<{ data: Record<string, string> }>('regular/maps_fr')
    ])
    const mobs = Object.values(maps.data.mobs ?? {})
    // Noms encore en anglais dans maps_fr (Infected Tagilla…) : même traduction que les maps
    const bosses = bossIcons(mobs, tr.data).map((b) => ({ ...b, name: toFrench(b.name, NO_ITEMS) }))
    await writeFileAtomic(cachePath(), JSON.stringify({ at: Date.now(), bosses })).catch(() => {})
    return bosses
  } catch (e) {
    if (cached) return cached.bosses
    throw e
  }
}

/** Portrait en data URL : le renderer peut le dessiner dans un canvas sans le « salir » */
async function portrait(url: string): Promise<string> {
  if (!isPortraitUrl(url)) throw new Error('image refusée')
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`portrait : HTTP ${res.status}`)
  // assets.tarkov.dev répond en application/octet-stream : le type vient de l'extension
  const ext = url.slice(url.lastIndexOf('.') + 1).toLowerCase()
  const type = ext === 'webp' ? 'image/webp' : ext === 'png' ? 'image/png' : 'image/jpeg'
  return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
}

function apply(win: BrowserWindow): void {
  if (custom) win.setIcon(custom)
  if (process.platform === 'darwin' && app.dock && custom) app.dock.setIcon(custom)
}

/** Nouvelle icône (PNG en data URL) ou retour à l'icône par défaut (null) */
async function setIcon(
  choice: { id: string; name: string } | null,
  png: string | null,
  fallback: string
): Promise<void> {
  if (!choice || !png) {
    custom = null
    await rm(iconPath(), { force: true })
    await rm(choicePath(), { force: true })
    const def = nativeImage.createFromPath(fallback)
    for (const w of BrowserWindow.getAllWindows()) w.setIcon(def)
    if (process.platform === 'darwin' && app.dock) app.dock.setIcon(def)
    return
  }
  if (!/^data:image\/png;base64,/.test(png)) throw new Error('icône : PNG attendu')
  const img = nativeImage.createFromDataURL(png)
  if (img.isEmpty()) throw new Error('icône illisible')
  custom = img
  await writeFileAtomic(iconPath(), img.toPNG())
  await writeFileAtomic(choicePath(), JSON.stringify(choice))
  for (const w of BrowserWindow.getAllWindows()) apply(w)
}

/** À appeler avant de créer la fenêtre : relit l'icône choisie */
export function initAppIcon(fallback: string): void {
  const img = nativeImage.createFromPath(iconPath())
  custom = img.isEmpty() ? null : img
  ipcMain.handle('icon:bosses', () => listBosses())
  ipcMain.handle('icon:portrait', (_e, url: string) => portrait(String(url)))
  // Choix courant (id et nom affiché), null pour l'icône par défaut
  ipcMain.handle('icon:get', async () =>
    readFile(choicePath(), 'utf8')
      .then((t) => {
        const c = JSON.parse(t) as { id?: unknown; name?: unknown }
        return typeof c.id === 'string'
          ? { id: c.id, name: typeof c.name === 'string' ? c.name : c.id }
          : null
      })
      .catch(() => null)
  )
  ipcMain.handle('icon:set', (_e, id: string | null, name: string | null, png: string | null) =>
    setIcon(
      id ? { id: String(id), name: String(name ?? id) } : null,
      png ? String(png) : null,
      fallback
    )
  )
}

/** Icône choisie appliquée à une nouvelle fenêtre */
export const applyAppIcon = (win: BrowserWindow): void => apply(win)
