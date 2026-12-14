import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { currentPrice } from '../shared/pricealerts'
import {
  evaluateSales,
  isValidSale,
  parseHistory,
  type PriceHistoryData,
  type Sale,
  type SaleView
} from '../shared/sales'
import type { GameMode } from '../shared/types'
import { getPriceIndex } from './prices'
import { readJson, writeJson } from './safejson'

/**
 * Mes ventes : la liste de ce que le joueur veut vendre, comparée au cours du marché toutes les
 * quelques minutes. Comme pour les alertes de prix, rien ne tourne tant que la liste est vide.
 */
const EVERY_MS = 5 * 60 * 1000
const HISTORY_TTL_MS = 15 * 60 * 1000

type Stored = Record<GameMode, Sale[]>
let stored: Stored = { regular: [], pve: [] }
let timer: NodeJS.Timeout | null = null
const history = new Map<string, { at: number; data: PriceHistoryData }>()

const filePath = (): string => join(app.getPath('userData'), 'sales.json')
const modes: GameMode[] = ['regular', 'pve']
const asMode = (m: unknown): GameMode => (m === 'pve' ? 'pve' : 'regular')

async function save(): Promise<void> {
  await writeJson(filePath(), stored).catch(() => {})
}

function broadcast(): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('sales:changed')
}

function rearm(): void {
  const any = modes.some((m) => stored[m].length > 0)
  if (any && !timer) timer = setInterval(() => void check(), EVERY_MS)
  if (!any && timer) {
    clearInterval(timer)
    timer = null
  }
}

async function check(): Promise<void> {
  let changed = false
  for (const mode of modes) {
    if (!stored[mode].length) continue
    try {
      const { index } = await getPriceIndex(mode)
      const byId = new Map(index.items.map((i) => [i.id, i]))
      // La liste est relue après l'attente : une vente ajoutée ou retirée entre-temps est respectée
      const r = evaluateSales(stored[mode], (id) => {
        const it = byId.get(id)
        return it ? currentPrice(it) : null
      })
      stored[mode] = r.sales
      changed = true
      for (const hit of r.hits)
        if (Notification.isSupported())
          new Notification({ title: 'Mes ventes', body: hit.message }).show()
    } catch {
      /* prix injoignables : on réessaie au prochain passage */
    }
  }
  if (changed) {
    await save()
    broadcast()
  }
}

async function view(mode: GameMode): Promise<SaleView[]> {
  if (!stored[mode].length) return []
  const byId = await getPriceIndex(mode)
    .then((r) => new Map(r.index.items.map((i) => [i.id, i])))
    .catch(() => new Map<string, never>())
  return stored[mode].map((s) => ({ ...s, iconLink: byId.get(s.itemId)?.iconLink ?? null }))
}

/** Historique d'un objet sur 7 jours, gardé un quart d'heure en mémoire */
async function priceHistory(mode: GameMode, itemId: string): Promise<PriceHistoryData> {
  // L'identifiant part dans l'adresse : seul le format de tarkov.dev est accepté
  if (!/^[0-9a-f]{24}$/i.test(itemId)) return { points: [], error: 'Objet inconnu.' }
  const key = `${mode}/${itemId}`
  const hit = history.get(key)
  if (hit && Date.now() - hit.at < HISTORY_TTL_MS) return hit.data
  try {
    const res = await fetch(`https://json.tarkov.dev/${mode}/prices/${itemId}`, {
      signal: AbortSignal.timeout(30_000)
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = (await res.json()) as { data?: unknown }
    const data = { points: parseHistory(body.data, Date.now()) }
    history.set(key, { at: Date.now(), data })
    return data
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    return { points: hit?.data.points ?? [], error }
  }
}

export async function initSales(): Promise<void> {
  // Les canaux sont ouverts tout de suite ; chaque appel attend la fin de la lecture du fichier
  const loaded = readJson<Partial<Stored>>(filePath()).then((r) => {
    if (r.kind === 'ok' || r.kind === 'recovered')
      stored = { regular: r.value.regular ?? [], pve: r.value.pve ?? [] }
  })
  ipcMain.handle('sales:list', async (_e, mode: GameMode) => {
    await loaded
    return view(asMode(mode))
  })
  ipcMain.handle(
    'sales:add',
    async (
      _e,
      mode: GameMode,
      s: { itemId: string; name: string; quantity: number; target: number }
    ) => {
      await loaded
      const quantity = Number(s?.quantity)
      const target = Math.round(Number(s?.target))
      if (!isValidSale({ quantity, target })) return false
      stored[asMode(mode)].push({
        id: randomUUID(),
        itemId: String(s.itemId),
        name: String(s.name),
        quantity,
        target,
        state: null,
        lastPrice: null
      })
      rearm()
      await save()
      await check()
      broadcast()
      return true
    }
  )
  ipcMain.handle('sales:remove', async (_e, mode: GameMode, id: string) => {
    await loaded
    const m = asMode(mode)
    stored[m] = stored[m].filter((s) => s.id !== id)
    rearm()
    await save()
    broadcast()
  })
  ipcMain.handle('sales:history', (_e, mode: GameMode, itemId: string) =>
    priceHistory(asMode(mode), String(itemId))
  )
  await loaded
  rearm()
  await check()
}

/** Import d'un fichier de données : remplace les entrées d'un mode, en mémoire et sur disque */
export async function replaceSales(mode: GameMode, list: Sale[]): Promise<void> {
  stored[mode] = list
  rearm()
  await save()
  broadcast()
}
