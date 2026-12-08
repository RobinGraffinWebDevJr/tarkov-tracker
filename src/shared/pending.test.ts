import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PendingCalls } from './pending.ts'

test('réponse normale : la promesse se résout avec la valeur', async () => {
  const p = new PendingCalls<string>()
  const c = p.start()
  p.resolve(c.id, 'ok')
  assert.equal(await c.promise, 'ok')
  assert.equal(p.size, 0)
})

test('un worker qui plante fait échouer toutes les attentes, sans en laisser de suspendue', async () => {
  const p = new PendingCalls<string>()
  const a = p.start()
  const b = p.start()
  p.failAll(new Error('worker en erreur'))
  await assert.rejects(a.promise, /worker en erreur/)
  await assert.rejects(b.promise, /worker en erreur/)
  assert.equal(p.size, 0)
})

test('après une panne, les nouveaux appels échouent tout de suite et le disent', async () => {
  const p = new PendingCalls<string>()
  p.failAll(new Error('arrêté'))
  const c = p.start()
  assert.equal(c.dead, true)
  await assert.rejects(c.promise, /arrêté/)
})

test('une erreur ciblée ne touche que son appel', async () => {
  const p = new PendingCalls<string>()
  const a = p.start()
  const b = p.start()
  p.reject(a.id, new Error('boom'))
  p.resolve(b.id, 'ok')
  await assert.rejects(a.promise, /boom/)
  assert.equal(await b.promise, 'ok')
})

test('réponse tardive ou inconnue : ignorée', () => {
  const p = new PendingCalls<string>()
  p.resolve(42, 'x')
  p.reject(43, new Error('x'))
  assert.equal(p.size, 0)
})
