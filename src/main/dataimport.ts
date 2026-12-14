import { app, dialog, BrowserWindow } from 'electron'
import { basename, join } from 'path'
import { mkdir, readFile, stat, writeFile } from 'fs/promises'
import { buildExport } from './dataexport'
import { replaceLogData } from './gamelog'
import { getHideout } from './tarkov'
import { getQuests } from './quests'
import { replaceAlerts } from './pricealerts'
import { replaceSales } from './sales'
import { saveProgress, saveQuestProgress, saveStoryProgress } from './progress'
import {
  MAX_IMPORT_BYTES,
  diffMode,
  listsFor,
  parseExport,
  snapshot,
  type ImportData,
  type ImportOutcome,
  type ImportPreview,
  type ModeData,
  type ModePreview
} from '../shared/dataimport'
import type { GameMode } from '../shared/types'

/** Fichier lu et montré au joueur, en attente de sa confirmation : c'est lui qui sera appliqué */
let pending: ImportData | null = null

const SAMPLE = 6

async function preview(mode: GameMode, current: ModeData, file: ModeData): Promise<ModePreview> {
  const diff = diffMode(current, file)
  // Les noms aident à reconnaître sa partie ; sans réseau ni cache, on s'en passe
  const quests = await getQuests(mode)
    .then((d) => new Map(d.quests.map((q) => [q.id, q.name])))
    .catch(() => new Map<string, string>())
  const stations = await getHideout(mode)
    .then((d) => new Map(d.stations.map((s) => [s.id, s.name])))
    .catch(() => new Map<string, string>())
  const names = (ids: string[], by: Map<string, string>): string[] =>
    ids.flatMap((id) => by.get(id) ?? []).slice(0, SAMPLE)
  const station = (id: string, level: string): string[] => {
    const name = stations.get(id)
    return name ? [`${name} ${level}`] : []
  }
  return {
    present: Object.values(file).some((v) => v !== undefined),
    file: snapshot(file),
    current: snapshot(current),
    diff,
    sample: {
      done: names([...(file.quests?.done ?? [])].reverse(), quests),
      active: names(file.quests?.active ?? [], quests),
      stations: Object.entries(file.hideout?.stationLevels ?? {})
        .filter(([, n]) => n > 0)
        .flatMap(([id, n]) => station(id, String(n)))
        .slice(0, SAMPLE)
    },
    names: {
      gained: names(diff.quests.gained, quests),
      lost: names(diff.quests.lost, quests),
      stations: diff.stations.flatMap((s) => station(s.id, `${s.from} → ${s.to}`)).slice(0, 12)
    }
  }
}

export async function openImport(
  local: unknown,
  win: BrowserWindow | null
): Promise<ImportPreview | null> {
  pending = null
  const options = {
    properties: ['openFile' as const],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  }
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (r.canceled || !r.filePaths[0]) return null
  const path = r.filePaths[0]
  if ((await stat(path)).size > MAX_IMPORT_BYTES)
    throw new Error('Ce fichier est bien trop gros pour être un export de l’appli.')
  const file = parseExport(await readFile(path, 'utf-8'))
  // L'état présent passe par la même lecture que le fichier : la comparaison porte sur les mêmes formes
  const current = parseExport(JSON.stringify(await buildExport(local)))
  const result: ImportPreview = {
    fileName: basename(path),
    exportedAt: file.exportedAt,
    version: file.version,
    pvp: await preview('regular', current.pvp, file.pvp),
    pve: await preview('pve', current.pve, file.pve),
    ignored: file.ignored
  }
  pending = file
  return result
}

export function cancelImport(): void {
  pending = null
}

/** Copie de l'état présent : réimporter ce fichier annule l'import */
async function backup(local: unknown): Promise<string> {
  const now = new Date()
  const dir = join(app.getPath('userData'), 'backups')
  await mkdir(dir, { recursive: true })
  const path = join(dir, `avant-import-${now.toISOString().replace(/[:.]/g, '-')}.json`)
  await writeFile(path, JSON.stringify(await buildExport(local, now)))
  return path
}

export async function applyImport(rawModes: unknown, local: unknown): Promise<ImportOutcome> {
  const data = pending
  if (!data) throw new Error('Aucun fichier en attente : choisis-le à nouveau.')
  const m = (rawModes ?? {}) as { pvp?: unknown; pve?: unknown }
  const modes = { pvp: m.pvp === true, pve: m.pve === true }
  if (!modes.pvp && !modes.pve) throw new Error('Choisis au moins un mode à importer.')
  // Sans sauvegarde, on ne remplace rien
  const backupPath = await backup(local)
  pending = null
  try {
    for (const [mode, on, d] of [
      ['regular', modes.pvp, data.pvp],
      ['pve', modes.pve, data.pve]
    ] as const) {
      if (!on) continue
      if (d.quests) await saveQuestProgress(mode, d.quests)
      if (d.hideout) await saveProgress(mode, d.hideout)
      if (d.story) await saveStoryProgress(mode, d.story)
      if (d.gameLog) await replaceLogData(mode, d.gameLog)
      if (d.sales) await replaceSales(mode, d.sales)
      if (d.priceAlerts) await replaceAlerts(mode, d.priceAlerts)
    }
  } catch (e) {
    throw new Error(
      `Import interrompu (${e instanceof Error ? e.message : String(e)}). Ta progression d’avant est dans ${backupPath}.`,
      { cause: e }
    )
  }
  return { backupPath, lists: listsFor(data.lists, modes) }
}
