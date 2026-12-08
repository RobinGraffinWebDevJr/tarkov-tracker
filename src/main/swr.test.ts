import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { resetSwr, setNotifier, swr, type Cacheable } from './swr.ts'

interface D extends Cacheable {
  v: string
}
const old: D = { v: 'ancien', fetchedAt: 1_000, fromCache: true }
const fresh = (): D => ({ v: 'neuf', fetchedAt: Date.now(), fromCache: false })
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const events: { kind: string; error?: string }[] = []

beforeEach(() => {
  resetSwr()
  events.length = 0
  setNotifier((u) => events.push({ kind: u.kind, error: u.error }))
})

const base = {
  kind: 'k',
  mode: 'regular' as const,
  ttl: 60_000,
  empty: (error: string): D => ({ v: '', fetchedAt: 0, fromCache: true, error })
}

test('cache frais : rien n’est téléchargé', async () => {
  let calls = 0
  const r = await swr<D>({
    ...base,
    force: false,
    read: async () => ({ ...old, fetchedAt: Date.now() }),
    fetch: async () => (calls++, fresh())
  })
  assert.equal(r.v, 'ancien')
  assert.equal(r.stale, undefined)
  assert.equal(calls, 0)
})

test('cache périmé : réponse immédiate avec stale, puis notification de la mise à jour', async () => {
  let release!: () => void
  const gate = new Promise<void>((r) => (release = r))
  const t0 = Date.now()
  const r = await swr<D>({
    ...base,
    force: false,
    read: async () => old,
    fetch: async () => (await gate, fresh())
  })
  assert.ok(Date.now() - t0 < 100, 'ne doit pas attendre le réseau')
  assert.equal(r.v, 'ancien')
  assert.equal(r.stale, true)
  assert.deepEqual(events, [])
  release()
  await sleep(10)
  assert.deepEqual(events, [{ kind: 'k', error: undefined }])
})

test('cache périmé et réseau en échec : ancien gardé, échec notifié, pas de nouvelle tentative pendant la pause', async () => {
  let calls = 0
  const opts = {
    ...base,
    force: false,
    read: async () => old,
    fetch: async (): Promise<D> => {
      calls++
      throw new Error('réseau coupé')
    }
  }
  const a = await swr<D>(opts)
  assert.equal(a.stale, true)
  await sleep(10)
  assert.deepEqual(events, [{ kind: 'k', error: 'réseau coupé' }])
  const b = await swr<D>(opts)
  assert.equal(b.v, 'ancien')
  assert.equal(b.error, 'réseau coupé')
  assert.equal(b.stale, undefined)
  assert.equal(calls, 1)
})

test('une seule mise à jour en vol pour plusieurs demandes', async () => {
  let calls = 0
  const opts = {
    ...base,
    force: false,
    read: async () => old,
    fetch: async () => (calls++, await sleep(30), fresh())
  }
  await Promise.all([swr<D>(opts), swr<D>(opts), swr<D>(opts)])
  await sleep(60)
  assert.equal(calls, 1)
})

test('sans aucun cache : on attend le réseau', async () => {
  const r = await swr<D>({
    ...base,
    force: false,
    read: async () => null,
    fetch: async () => fresh()
  })
  assert.equal(r.v, 'neuf')
})

test('sans cache et réseau en échec : données vides avec l’erreur', async () => {
  const r = await swr<D>({
    ...base,
    force: false,
    read: async () => null,
    fetch: async () => {
      throw new Error('HTTP 503')
    }
  })
  assert.equal(r.error, 'HTTP 503')
  assert.equal(r.fetchedAt, 0)
})

test('actualisation demandée : attend le réseau et renvoie les données neuves', async () => {
  const r = await swr<D>({
    ...base,
    force: true,
    read: async () => old,
    fetch: async () => fresh()
  })
  assert.equal(r.v, 'neuf')
})

test('actualisation demandée trop lente : rend l’ancien après le délai, puis notifie', async () => {
  const t0 = Date.now()
  const r = await swr<D>({
    ...base,
    force: true,
    blockMs: 50,
    read: async () => old,
    fetch: async () => (await sleep(150), fresh())
  })
  assert.ok(Date.now() - t0 < 120)
  assert.equal(r.v, 'ancien')
  assert.equal(r.stale, true)
  assert.match(r.error ?? '', /trop lente/)
  await sleep(200)
  assert.deepEqual(events, [{ kind: 'k', error: undefined }])
})

test('actualisation demandée en échec : ancien gardé avec l’erreur', async () => {
  const r = await swr<D>({
    ...base,
    force: true,
    read: async () => old,
    fetch: async () => {
      throw new Error('boum')
    }
  })
  assert.equal(r.v, 'ancien')
  assert.equal(r.error, 'boum')
})
