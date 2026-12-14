import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import { randomUUID } from 'crypto'
import { normalizeName } from '../shared/pricecheck'
import { currentPrice, evaluateAlerts, isValidAlert, type PriceAlert } from '../shared/pricealerts'
import type { GameMode, PriceAlertView, PriceSearchItem } from '../shared/types'
import { getPriceIndex } from './prices'

/**
 * Alertes de prix du marché aux puces. Les prix viennent du même fichier public que le raccourci
 * prix (tarkov.dev). Rien ne tourne tant qu'il n'y a pas d'alerte : la vérification démarre avec
 * la première alerte et s'arrête avec la dernière.
 */
const EVERY_MS = 5 * 60 * 1000

type Stored = Record<GameMode, PriceAlert[]>
let stored: Stored = { regular: [], pve: [] }
let timer: NodeJS.Timeout | null = null

const filePath = (): string => join(app.getPath('userData'), 'price-alerts.json')
const modes: GameMode[] = ['regular', 'pve']

async function save(): Promise<void> {
  await writeFile(filePath(), JSON.stringify(stored)).catch(() => {})
}

function broadcast(): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('pricealerts:changed')
}

function rearm(): void {
  const any = modes.some((m) => stored[m].length > 0)
  if (any && !timer) timer = setInterval(() => void check(), EVERY_MS)
  if (!any && timer) {
    clearInterval(timer)
    timer = null
  }
}

/** Relit les prix, évalue les alertes et notifie celles qui se déclenchent */
async function check(): Promise<void> {
  let changed = false
  for (const mode of modes) {
    if (!stored[mode].length) continue
    try {
      const { index } = await getPriceIndex(mode)
      const byId = new Map(index.items.map((i) => [i.id, i]))
      const r = evaluateAlerts(
        stored[mode],
        (id) => {
          const it = byId.get(id)
          return it ? currentPrice(it) : null
        },
        Date.now()
      )
      stored[mode] = r.alerts
      changed = true
      for (const hit of r.hits)
        if (Notification.isSupported())
          new Notification({ title: 'Alerte de prix', body: hit.message }).show()
    } catch {
      /* prix injoignables : on réessaie au prochain passage */
    }
  }
  if (changed) {
    await save()
    broadcast()
  }
}

async function view(mode: GameMode): Promise<PriceAlertView[]> {
  const alerts = stored[mode]
  if (!alerts.length) return []
  const byId = await getPriceIndex(mode)
    .then((r) => new Map(r.index.items.map((i) => [i.id, i])))
    .catch(() => new Map<string, never>())
  return alerts.map((a) => {
    const it = byId.get(a.itemId)
    return {
      id: a.id,
      itemId: a.itemId,
      name: a.name,
      iconLink: it?.iconLink ?? null,
      target: a.target,
      dropPercent: a.dropPercent,
      price: it ? currentPrice(it) : a.lastPrice,
      fired: a.fired,
      firedAt: a.firedAt
    }
  })
}

async function search(mode: GameMode, text: string): Promise<PriceSearchItem[]> {
  const q = normalizeName(String(text ?? ''))
  if (q.length < 2) return []
  const { index } = await getPriceIndex(mode)
  const out: PriceSearchItem[] = []
  for (let i = 0; i < index.items.length && out.length < 40; i++) {
    const k = index.keys[i]
    // Seuls les objets vendus au marché ont un prix à surveiller
    if (index.items[i].noFlea || currentPrice(index.items[i]) == null) continue
    if (k.name.includes(q) || (k.short && k.short.includes(q)))
      out.push({
        id: index.items[i].id,
        name: index.items[i].name,
        iconLink: index.items[i].iconLink,
        price: currentPrice(index.items[i])
      })
  }
  return out.sort((a, b) => a.name.length - b.name.length).slice(0, 8)
}

export async function initPriceAlerts(): Promise<void> {
  try {
    const raw = JSON.parse(await readFile(filePath(), 'utf-8')) as Partial<Stored>
    stored = { regular: raw.regular ?? [], pve: raw.pve ?? [] }
  } catch {
    stored = { regular: [], pve: [] }
  }
  rearm()
  ipcMain.handle('pricealerts:list', (_e, mode: GameMode) => view(mode))
  ipcMain.handle('pricealerts:search', (_e, mode: GameMode, text: string) => search(mode, text))
  ipcMain.handle(
    'pricealerts:add',
    async (
      _e,
      mode: GameMode,
      a: { itemId: string; name: string; target: number | null; dropPercent: number | null }
    ) => {
      const target = a.target != null && a.target > 0 ? Math.round(a.target) : null
      const dropPercent = a.dropPercent != null && a.dropPercent > 0 ? a.dropPercent : null
      if (!isValidAlert({ target, dropPercent })) return false
      stored[mode].push({
        id: randomUUID(),
        itemId: String(a.itemId),
        name: String(a.name),
        target,
        dropPercent,
        baseline: null,
        fired: false,
        lastPrice: null,
        firedAt: null
      })
      rearm()
      await check()
      await save()
      broadcast()
      return true
    }
  )
  ipcMain.handle('pricealerts:remove', async (_e, mode: GameMode, id: string) => {
    stored[mode] = stored[mode].filter((a) => a.id !== id)
    rearm()
    await save()
    broadcast()
  })
  ipcMain.handle('pricealerts:check', () => check())
}

/** Import d'un fichier de données : remplace les entrées d'un mode, en mémoire et sur disque */
export async function replaceAlerts(mode: GameMode, list: PriceAlert[]): Promise<void> {
  stored[mode] = list
  rearm()
  await save()
  broadcast()
}
