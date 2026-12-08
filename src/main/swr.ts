import type { GameMode } from '../shared/types'

/**
 * Données tarkov.dev en cache : on répond tout de suite avec ce qu'on a, même périmé, et on met à
 * jour derrière. Seul un premier lancement sans aucun cache attend le réseau.
 *
 * - cache frais : renvoyé tel quel ;
 * - cache périmé : renvoyé avec `stale`, la mise à jour part en arrière-plan et l'interface est
 *   prévenue quand elle est prête (ou a échoué) ;
 * - actualisation demandée : on attend, mais au plus BLOCK_MS quand il y a un cache à montrer ;
 * - une seule mise à jour en vol par donnée, et une pause après un échec (pas de nouvelle tentative
 *   à chaque changement d'onglet quand le réseau est coupé).
 */

export interface Cacheable {
  fetchedAt: number
  fromCache: boolean
  error?: string
  /** Données du cache en cours de mise à jour (jamais écrit sur disque) */
  stale?: boolean
}

export type Notifier = (update: { kind: string; mode: GameMode; error?: string }) => void

const BLOCK_MS = 15_000
const RETRY_PAUSE_MS = 60_000

let notify: Notifier = () => undefined
export const setNotifier = (fn: Notifier): void => {
  notify = fn
}

const inflight = new Map<string, Promise<unknown>>()
const failedAt = new Map<string, { at: number; error: string }>()

const text = (e: unknown): string => (e instanceof Error ? e.message : String(e))

export interface SwrOptions<T extends Cacheable> {
  kind: string
  mode: GameMode
  force: boolean
  ttl: number
  read: () => Promise<T | null>
  /** Télécharge, écrit le cache et renvoie les données ; lève une erreur en cas d'échec */
  fetch: () => Promise<T>
  empty: (error: string) => T
  /** Attente maximale d'une actualisation demandée quand un cache peut être montré */
  blockMs?: number
  /** Pause après un échec, avant de retenter en arrière-plan */
  retryPauseMs?: number
}

/** Pour les tests : repart de zéro */
export function resetSwr(): void {
  inflight.clear()
  failedAt.clear()
}

export async function swr<T extends Cacheable>(o: SwrOptions<T>): Promise<T> {
  const cached = await o.read()
  const key = `${o.kind}:${o.mode}`
  if (cached && !o.force && Date.now() - cached.fetchedAt < o.ttl) {
    return { ...cached, fromCache: true }
  }

  const refresh = (): Promise<T> => {
    const running = inflight.get(key) as Promise<T> | undefined
    if (running) return running
    const p = o.fetch().then(
      (data) => {
        failedAt.delete(key)
        inflight.delete(key)
        return data
      },
      (e: unknown) => {
        failedAt.set(key, { at: Date.now(), error: text(e) })
        inflight.delete(key)
        throw e
      }
    )
    inflight.set(key, p)
    return p
  }
  const announce = (p: Promise<T>): void => {
    p.then(
      () => notify({ kind: o.kind, mode: o.mode }),
      (e: unknown) => notify({ kind: o.kind, mode: o.mode, error: text(e) })
    )
  }

  // Périmé : on sert l'ancien tout de suite, la mise à jour suit en arrière-plan
  if (cached && !o.force) {
    const failed = failedAt.get(key)
    if (failed && Date.now() - failed.at < (o.retryPauseMs ?? RETRY_PAUSE_MS) && !inflight.has(key))
      return { ...cached, fromCache: true, error: failed.error }
    announce(refresh())
    return { ...cached, fromCache: true, stale: true }
  }

  // Aucun cache, ou actualisation demandée : on attend le réseau
  const p = refresh()
  if (!cached) {
    try {
      return await p
    } catch (e) {
      return o.empty(text(e))
    }
  }
  const limit = o.blockMs ?? BLOCK_MS
  let timer: ReturnType<typeof setTimeout> | undefined
  const TIMEOUT = Symbol('timeout')
  try {
    const r = await Promise.race([
      p,
      new Promise<typeof TIMEOUT>((resolve) => {
        timer = setTimeout(() => resolve(TIMEOUT), limit)
      })
    ])
    if (r !== TIMEOUT) return r
    // Trop lent : on rend la main avec l'ancien, le téléchargement continue et préviendra
    announce(p)
    return {
      ...cached,
      fromCache: true,
      stale: true,
      error: `Réponse trop lente (plus de ${Math.round(limit / 1000)} s) : mise à jour en cours en arrière-plan.`
    }
  } catch (e) {
    return { ...cached, fromCache: true, error: text(e) }
  } finally {
    clearTimeout(timer)
  }
}
