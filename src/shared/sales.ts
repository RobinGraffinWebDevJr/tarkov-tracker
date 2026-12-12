/**
 * Courbe de prix sur 7 jours et suivi des ventes : le joueur indique ce qu'il veut vendre et à quel
 * prix, le tracker dit d'attendre ou de vendre selon le cours du marché aux puces.
 * Logique pure, testée sans Electron.
 */
import { formatRub } from './compute.ts'

export interface PricePoint {
  /** Horodatage en ms */
  t: number
  /** Offre la moins chère à cet instant */
  min: number
  /** Prix moyen à cet instant */
  avg: number
}

export interface PriceHistoryData {
  points: PricePoint[]
  error?: string
}

export type Trend = 'high' | 'low' | 'flat'

export interface WeekStats {
  low: number
  high: number
  /** Prix « habituel » de la période : la médiane, insensible aux offres aberrantes */
  median: number
  current: number
  /** Écart du prix actuel à la médiane, en % */
  deltaPct: number
  trend: Trend
}

/** Écart à la médiane à partir duquel le marché est dit haut ou bas */
export const TREND_PCT = 5
const WEEK_MS = 7 * 24 * 3600 * 1000

/** Réponse de tarkov.dev → points des 7 derniers jours, dans l'ordre ; les entrées illisibles sont écartées */
export function parseHistory(raw: unknown, now: number): PricePoint[] {
  if (!Array.isArray(raw)) return []
  const out: PricePoint[] = []
  for (const r of raw as { timestamp?: unknown; priceMin?: unknown; price?: unknown }[]) {
    const t = Number(r?.timestamp)
    const min = Number(r?.priceMin)
    const avg = Number(r?.price)
    if (t >= now - WEEK_MS && min > 0) out.push({ t, min, avg: avg > 0 ? avg : min })
  }
  return out.sort((a, b) => a.t - b.t)
}

/** Résumé de la semaine ; sans prix actuel, on prend le dernier point connu */
export function weekStats(points: PricePoint[], current?: number | null): WeekStats | null {
  if (!points.length) return null
  const mins = points.map((p) => p.min).sort((a, b) => a - b)
  const mid = Math.floor(mins.length / 2)
  const median = mins.length % 2 ? mins[mid] : (mins[mid - 1] + mins[mid]) / 2
  const now = current || points[points.length - 1].min
  const deltaPct = ((now - median) / median) * 100
  return {
    low: mins[0],
    high: mins[mins.length - 1],
    median: Math.round(median),
    current: now,
    deltaPct,
    trend: deltaPct >= TREND_PCT ? 'high' : deltaPct <= -TREND_PCT ? 'low' : 'flat'
  }
}

export type SaleState = 'sell' | 'wait'

export interface Sale {
  id: string
  itemId: string
  name: string
  quantity: number
  /** Prix voulu, à l'unité */
  target: number
  /** null tant qu'aucun prix n'a été lu */
  state: SaleState | null
  lastPrice: number | null
}

export interface SaleView extends Sale {
  iconLink: string | null
}

export interface SaleHit {
  sale: Sale
  state: SaleState
  message: string
}

/** Marge sous le prix voulu avant de repasser en « attends » : évite une notification à chaque rouble */
export const BACK_MARGIN = 0.03
export const MAX_QUANTITY = 9999

export function isValidSale(s: { quantity: number; target: number }): boolean {
  return (
    Number.isInteger(s.quantity) &&
    s.quantity >= 1 &&
    s.quantity <= MAX_QUANTITY &&
    Number.isFinite(s.target) &&
    s.target >= 1
  )
}

/**
 * Compare chaque vente au cours du moment. Une notification part quand le marché atteint le prix
 * voulu (« vends »), puis quand il retombe nettement dessous (« attends »). Jamais deux fois de suite.
 */
export function evaluateSales(
  sales: Sale[],
  priceOf: (itemId: string) => number | null
): { sales: Sale[]; hits: SaleHit[] } {
  const hits: SaleHit[] = []
  const next = sales.map((s) => {
    const price = priceOf(s.itemId)
    if (price == null) return s
    const floor = s.state === 'sell' ? s.target * (1 - BACK_MARGIN) : s.target
    const state: SaleState = price >= floor ? 'sell' : 'wait'
    const updated: Sale = { ...s, state, lastPrice: price }
    const lot = `${s.quantity} × ${s.name}`
    if (state === 'sell' && s.state !== 'sell')
      hits.push({
        sale: updated,
        state,
        message: `Vends : ${lot} à ${formatRub(price)} (ton prix : ${formatRub(s.target)})`
      })
    else if (state === 'wait' && s.state === 'sell')
      hits.push({
        sale: updated,
        state,
        message: `Attends : ${lot} est retombé à ${formatRub(price)} (ton prix : ${formatRub(s.target)})`
      })
    return updated
  })
  return { sales: next, hits }
}

export interface Advice {
  tone: 'good' | 'bad' | 'neutral'
  title: string
  text: string
}

/** La réponse à « je vends ou pas ? » : selon mon prix si j'ai mis l'objet en vente, sinon selon la tendance */
export function advise(s: WeekStats, sale?: Pick<Sale, 'state' | 'target'>): Advice {
  const pct = Math.abs(Math.round(s.deltaPct))
  const trend =
    s.trend === 'high'
      ? `Le marché est ${pct} % au-dessus de son prix habituel.`
      : s.trend === 'low'
        ? `Le marché est ${pct} % sous son prix habituel.`
        : 'Le marché est proche de son prix habituel.'
  if (sale?.state === 'sell') {
    // « Vends » tient encore un peu sous le prix voulu (BACK_MARGIN) : ne pas dire qu'il est atteint
    const reached =
      s.current >= sale.target ? 'Ton prix est atteint.' : 'Le marché est juste sous ton prix.'
    return { tone: 'good', title: 'Vends maintenant', text: `${reached} ${trend}` }
  }
  if (sale) {
    const never =
      sale.target > s.high ? " Il n'a pas été atteint une seule fois cette semaine." : ''
    return {
      tone: 'bad',
      title: 'Attends',
      text: `Il manque ${formatRub(Math.max(0, sale.target - s.current))} pour atteindre ton prix.${never}`
    }
  }
  if (s.trend === 'high') return { tone: 'good', title: 'Bon moment pour vendre', text: trend }
  if (s.trend === 'low') return { tone: 'bad', title: 'Mieux vaut attendre', text: trend }
  return { tone: 'neutral', title: 'Prix dans la moyenne', text: trend }
}
