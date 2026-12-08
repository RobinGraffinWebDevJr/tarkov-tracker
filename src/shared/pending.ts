/**
 * Appels en attente d'une réponse (messages envoyés à des workers). Si le worker plante ou est
 * arrêté, toutes les attentes échouent au lieu de rester suspendues pour toujours, et les appels
 * suivants échouent aussi.
 */
export class PendingCalls<T> {
  private seq = 0
  private waiting = new Map<number, { resolve: (v: T) => void; reject: (e: Error) => void }>()
  private failure: Error | null = null

  /** Nouvel appel : l'identifiant à envoyer et la promesse de la réponse. */
  start(): { id: number; promise: Promise<T>; dead: boolean } {
    const id = ++this.seq
    if (this.failure) return { id, promise: Promise.reject(this.failure), dead: true }
    const promise = new Promise<T>((resolve, reject) => this.waiting.set(id, { resolve, reject }))
    return { id, promise, dead: false }
  }

  resolve(id: number, value: T): void {
    const w = this.waiting.get(id)
    this.waiting.delete(id)
    w?.resolve(value)
  }

  reject(id: number, error: Error): void {
    const w = this.waiting.get(id)
    this.waiting.delete(id)
    w?.reject(error)
  }

  /** Plus aucune réponse n'arrivera : toutes les attentes échouent, et les appels futurs aussi. */
  failAll(error: Error): void {
    this.failure ??= error
    const all = [...this.waiting.values()]
    this.waiting.clear()
    for (const w of all) w.reject(error)
  }

  get size(): number {
    return this.waiting.size
  }
}
