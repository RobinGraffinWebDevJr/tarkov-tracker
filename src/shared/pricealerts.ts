/**
 * Alertes de prix du marché aux puces : le joueur surveille un objet et reçoit une notification
 * quand son prix courant passe sous un prix visé ou baisse d'un pourcentage donné.
 * Logique pure, testée sans Electron.
 */
import { formatRub } from './compute.ts'

export interface PriceAlert {
  id: string
  itemId: string
  name: string
  /** Prix visé : alerte quand le prix courant lui est inférieur ou égal */
  target: number | null
  /** Baisse en % par rapport au plus haut récent */
  dropPercent: number | null
  /** Plus haut des 7 derniers jours, référence de la baisse (null tant qu'aucun prix n'a été lu) */
  baseline: number | null
  /**
   * Prix relevés sur la fenêtre glissante, réduits aux seuls candidats au « plus haut » (les prix
   * décroissants dans le temps). Absent sur les alertes enregistrées avant cette fenêtre.
   */
  history?: PricePoint[]
  /** Alerte déjà envoyée : réarmée quand le prix ne remplit plus la condition */
  fired: boolean
  lastPrice: number | null
  firedAt: number | null
}

export interface PricePoint {
  t: number
  p: number
}

/** Fenêtre de la référence « plus haut » : 7 jours glissants */
/** Plafond dur de points gardés par alerte */
const MAX_HISTORY = 500

export const BASELINE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Ajoute un prix à la fenêtre glissante et retire les points sortis de la fenêtre. Les points
 * plus bas que le nouveau sont inutiles (il les dépasse et leur survit) : le premier est le plus haut.
 */
export function pushPrice(history: PricePoint[], price: number, now: number): PricePoint[] {
  const kept = history.filter((h) => h.t > now - BASELINE_WINDOW_MS && h.p > price)
  kept.push({ t: now, p: price })
  return kept
}

export interface AlertHit {
  alert: PriceAlert
  price: number
  reason: 'target' | 'drop'
  message: string
}

/** Prix courant d'un objet : la meilleure offre du moment, sinon le plus bas des 24 h, sinon la moyenne */
export function currentPrice(i: {
  lastLowPrice?: number | null
  low24hPrice?: number | null
  avg24hPrice?: number | null
}): number | null {
  return i.lastLowPrice || i.low24hPrice || i.avg24hPrice || null
}

/** Vrai si l'alerte demande au moins une condition valable */
export function isValidAlert(a: { target: number | null; dropPercent: number | null }): boolean {
  const target = a.target != null && a.target > 0
  const drop = a.dropPercent != null && a.dropPercent > 0 && a.dropPercent < 100
  return target || drop
}

/**
 * Évalue les alertes avec les prix du moment. Retourne les alertes mises à jour et celles qui se
 * déclenchent : une alerte ne se déclenche qu'une fois, jusqu'à ce que le prix remonte.
 */
export function evaluateAlerts(
  alerts: PriceAlert[],
  priceOf: (itemId: string) => number | null,
  now: number
): { alerts: PriceAlert[]; hits: AlertHit[] } {
  const hits: AlertHit[] = []
  const next = alerts.map((a) => {
    const price = priceOf(a.itemId)
    if (price == null) return a
    // Plus haut de la fenêtre AVANT ce relevé ; les alertes anciennes sont amorcées avec leur référence
    // Un historique abîmé (fichier importé ou modifié à la main) est ignoré point par point
    const stored = Array.isArray(a.history)
      ? a.history
          .filter((h) => h && Number.isFinite(h.t) && Number.isFinite(h.p))
          .slice(-MAX_HISTORY)
      : null
    const before = (stored ?? (a.baseline != null ? [{ t: now, p: a.baseline }] : [])).filter(
      (h) => h.t > now - BASELINE_WINDOW_MS
    )
    const baseline = before.length > 0 ? Math.max(...before.map((h) => h.p)) : price
    const byTarget = a.target != null && a.target > 0 && price <= a.target
    const byDrop =
      a.dropPercent != null &&
      a.dropPercent > 0 &&
      baseline > 0 &&
      price <= baseline * (1 - a.dropPercent / 100)
    if (byTarget || byDrop) {
      // Après une baisse signalée, la nouvelle référence est ce prix (fenêtre repartie de zéro)
      const history = byDrop ? [{ t: now, p: price }] : pushPrice(before, price, now)
      const nextBaseline = byDrop ? price : baseline
      if (a.fired) return { ...a, lastPrice: price, baseline: nextBaseline, history }
      const updated = {
        ...a,
        lastPrice: price,
        fired: true,
        firedAt: now,
        baseline: nextBaseline,
        history
      }
      const reason = byTarget ? 'target' : 'drop'
      const message =
        reason === 'target'
          ? `${a.name} : ${formatRub(price)} (objectif ${formatRub(a.target)})`
          : `${a.name} : ${formatRub(price)}, en baisse de ${Math.round((1 - price / baseline) * 100)} %`
      hits.push({ alert: updated, price, reason, message })
      return updated
    }
    const history = pushPrice(before, price, now)
    return { ...a, lastPrice: price, fired: false, baseline: history[0].p, history }
  })
  return { alerts: next, hits }
}
