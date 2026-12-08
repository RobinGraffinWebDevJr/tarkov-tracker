import { app } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import { buildIndex, type PriceIndex, type PriceItem } from '../shared/pricecheck'
import type { GameMode } from '../shared/types'

/** Prix de tous les objets, noms en français (mêmes fichiers tarkov.dev que la planque) */
const BASE = 'https://json.tarkov.dev'
const CACHE_TTL_MS = 15 * 60 * 1000

interface RawItem {
  id: string
  width: number
  height: number
  avg24hPrice: number | null
  low24hPrice: number | null
  changeLast48hPercent: number | null
  types: string[]
  iconLink: string | null
  wikiLink: string | null
  lastLowPrice?: number | null
  armorClass?: number | string | null
  penetrationPower?: number | null
  damage?: number | null
  projectileCount?: number | null
  sellToTrader?: { trader: string; priceRUB: number | null }[]
}
type Translations = Record<string, string>
interface Cached {
  fetchedAt: number
  items: PriceItem[]
}

const cachePath = (mode: GameMode): string =>
  join(app.getPath('userData'), `prices-cache-v3-${mode}.json`)

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`${path} : HTTP ${res.status}`)
  return (await res.json()) as T
}

async function download(mode: GameMode): Promise<Cached> {
  const [items, itemsTr, tradersTr] = await Promise.all([
    getJson<{ data: { items: Record<string, RawItem> } }>(`${mode}/items`),
    getJson<{ data: Translations }>(`${mode}/items_fr`),
    getJson<{ data: Translations }>(`${mode}/traders_fr`)
  ])
  const tr = itemsTr.data
  const list: PriceItem[] = Object.values(items.data.items).map((i) => {
    const best = (i.sellToTrader ?? [])
      .filter((s) => s.priceRUB)
      .sort((a, b) => b.priceRUB! - a.priceRUB!)[0]
    return {
      id: i.id,
      name: tr[`${i.id} Name`] ?? i.id,
      shortName: tr[`${i.id} ShortName`] ?? '',
      width: i.width,
      height: i.height,
      avg24hPrice: i.avg24hPrice || null,
      low24hPrice: i.low24hPrice || null,
      changeLast48hPercent: i.changeLast48hPercent ?? null,
      noFlea: i.types.includes('noFlea'),
      bestTrader: best
        ? {
            name: tradersTr.data[`${best.trader} Nickname`] ?? best.trader,
            priceRUB: best.priceRUB!
          }
        : null,
      iconLink: i.iconLink,
      wikiLink: i.wikiLink,
      lastLowPrice: i.lastLowPrice || null,
      armorClass: i.armorClass ?? null,
      penetration: i.penetrationPower ?? null,
      damage: i.damage ?? null,
      projectileCount: i.projectileCount ?? null
    }
  })
  return { fetchedAt: Date.now(), items: list }
}

const indexes = new Map<GameMode, { fetchedAt: number; index: PriceIndex }>()
const pending = new Map<GameMode, Promise<{ fetchedAt: number; index: PriceIndex }>>()

/**
 * Index des prix du mode, en mémoire. Rafraîchi au-delà de 15 min ; en cas d'échec réseau, on
 * garde l'ancien (des prix d'il y a une heure valent mieux que rien en plein raid).
 */
export async function getPriceIndex(
  mode: GameMode
): Promise<{ fetchedAt: number; index: PriceIndex }> {
  const mem = indexes.get(mode)
  if (mem && Date.now() - mem.fetchedAt < CACHE_TTL_MS) return Promise.resolve(mem)
  let p = pending.get(mode)
  if (!p) {
    p = (async () => {
      const disk = await readFile(cachePath(mode), 'utf-8')
        .then((t) => JSON.parse(t) as Cached)
        .catch(() => null)
      let data: Cached
      if (disk && Date.now() - disk.fetchedAt < CACHE_TTL_MS) data = disk
      else {
        try {
          data = await download(mode)
          await writeFile(cachePath(mode), JSON.stringify(data)).catch(() => {})
        } catch (e) {
          if (!disk) throw e
          data = disk
        }
      }
      const out = { fetchedAt: data.fetchedAt, index: buildIndex(data.items) }
      indexes.set(mode, out)
      return out
    })().finally(() => pending.delete(mode))
    pending.set(mode, p)
  }
  if (!mem) {
    // Premier appel depuis le lancement avec un cache disque périmé : le servir tout de suite
    // plutôt qu'attendre 2,7 Mo de téléchargement (le contrôle de prix se fait en plein raid)
    const disk = await readFile(cachePath(mode), 'utf-8')
      .then((t) => JSON.parse(t) as Cached)
      .catch(() => null)
    if (disk && Date.now() - disk.fetchedAt >= CACHE_TTL_MS) {
      const out = { fetchedAt: disk.fetchedAt, index: buildIndex(disk.items) }
      if (!indexes.has(mode)) indexes.set(mode, out)
      p.catch(() => {})
      return indexes.get(mode) ?? out
    }
    return p
  }
  // Index périmé déjà en mémoire : on le sert tout de suite, la mise à jour suit en arrière-plan
  p.catch(() => {})
  return Promise.resolve(mem)
}
