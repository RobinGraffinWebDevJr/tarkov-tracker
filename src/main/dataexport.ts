import { app, dialog, BrowserWindow } from 'electron'
import { join } from 'path'
import { writeFile } from 'fs/promises'
import { loadProgress, loadQuestProgress, loadStoryProgress } from './progress'
import { flushData } from './gamelog'
import { readJson } from './safejson'
import { EXPORTED_LOCAL_KEYS, exportFileName, pickLocal } from '../shared/dataexport'
import { exportLogData, restoreLogData } from '../shared/logdata'
import { EXPORT_FORMAT } from '../shared/dataimport'
import type { GameMode } from '../shared/types'

/** Fichier du dossier de l'appli ; null s'il n'existe pas ou n'est pas lisible */
async function stored(name: string): Promise<unknown> {
  const r = await readJson<unknown>(join(app.getPath('userData'), name))
  return r.kind === 'ok' || r.kind === 'recovered' ? r.value : null
}

const modeData = async (mode: GameMode): Promise<object> => ({
  hideout: await loadProgress(mode),
  quests: await loadQuestProgress(mode),
  story: await loadStoryProgress(mode),
  // Sans empreinte du compte ni état de travail : ils ne servent qu'à cette installation
  gameLog: exportLogData(restoreLogData(await stored(`logdata-${mode}.json`)))
})

const NONE = { regular: [], pve: [] }

/**
 * Tout ce que l'export contient, à l'instant présent. Une partie encore vide est écrite vide et non
 * omise : réimporter ce fichier remet exactement cet état (annulation d'un import comprise).
 */
export async function buildExport(local: unknown, now = new Date()): Promise<object> {
  await flushData()
  const lists = pickLocal(local)
  return {
    app: 'tarkov-tracker',
    format: EXPORT_FORMAT,
    version: app.getVersion(),
    exportedAt: now.toISOString(),
    pvp: await modeData('regular'),
    pve: await modeData('pve'),
    lists: Object.fromEntries(EXPORTED_LOCAL_KEYS.map((k) => [k, lists[k] ?? []])),
    sales: (await stored('sales.json')) ?? NONE,
    priceAlerts: (await stored('price-alerts.json')) ?? NONE
  }
}

/** Demande où enregistrer puis écrit le fichier. Renvoie son chemin, ou null si annulé. */
export async function exportData(
  local: unknown,
  win: BrowserWindow | null
): Promise<string | null> {
  const now = new Date()
  const options = {
    defaultPath: join(app.getPath('documents'), exportFileName(now)),
    filters: [{ name: 'JSON', extensions: ['json'] }]
  }
  const r = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options)
  if (r.canceled || !r.filePath) return null
  await writeFile(r.filePath, JSON.stringify(await buildExport(local, now), null, 2))
  return r.filePath
}
