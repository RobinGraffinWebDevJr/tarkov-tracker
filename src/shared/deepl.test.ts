import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { ChangelogEntry } from './changelog.ts'
import {
  FREE_MONTHLY_CHARS,
  applyTranslations,
  batches,
  canAfford,
  charCount,
  deeplError,
  deeplHost,
  isPlausibleKey,
  textsOf,
  trimCache
} from './deepl.ts'

const entry = (over: Partial<ChangelogEntry> = {}): ChangelogEntry => ({
  build: '1.3.5.0.48914',
  date: '24 November 2026',
  iso: '2026-11-24',
  changes: [{ title: 'Raid reconnect rework', text: 'Reworked the system.', highlight: true }],
  fixes: [{ title: 'Fixed a crash', text: '', highlight: false }],
  other: [],
  ...over
})

test('deeplHost : clé gratuite (« :fx ») et clé payante', () => {
  assert.equal(deeplHost('abc:fx'), 'https://api-free.deepl.com')
  assert.equal(deeplHost('abc'), 'https://api.deepl.com')
})

test('isPlausibleKey : uuid avec ou sans :fx, le reste est refusé', () => {
  const uuid = '12345678-1234-1234-1234-123456789abc'
  assert.equal(isPlausibleKey(uuid), true)
  assert.equal(isPlausibleKey(`${uuid}:fx`), true)
  assert.equal(isPlausibleKey(` ${uuid}:fx `), true)
  assert.equal(isPlausibleKey('pas une clé'), false)
  assert.equal(isPlausibleKey(`${uuid}:zz`), false)
  assert.equal(isPlausibleKey(''), false)
})

test('canAfford : réserve conservée, quota inconnu ou épuisé = non', () => {
  assert.equal(canAfford(1000, { used: 0, limit: FREE_MONTHLY_CHARS }), true)
  assert.equal(canAfford(10_001, { used: 489_000, limit: FREE_MONTHLY_CHARS }), false)
  assert.equal(canAfford(10_000, { used: 489_000, limit: FREE_MONTHLY_CHARS }), true)
  assert.equal(canAfford(1, { used: 0, limit: 0 }), false)
  assert.equal(canAfford(0, { used: 500_000, limit: 500_000 }, 0), true)
})

test('textsOf : titres et textes distincts, vides ignorés, ordre d’apparition', () => {
  const second = entry({
    changes: [{ title: 'Raid reconnect rework', text: 'Autre', highlight: false }]
  })
  assert.deepEqual(textsOf([entry(), second]), [
    'Raid reconnect rework',
    'Reworked the system.',
    'Fixed a crash',
    'Autre'
  ])
  assert.deepEqual(textsOf([]), [])
})

test('batches : bornés en nombre et en taille, ordre conservé, texte trop long seul', () => {
  assert.deepEqual(batches(['a', 'b', 'c'], 2), [['a', 'b'], ['c']])
  assert.deepEqual(batches(['aaaa', 'bbbb', 'cc'], 50, 8), [['aaaa', 'bbbb'], ['cc']])
  assert.deepEqual(batches(['x'.repeat(30)], 50, 10), [['x'.repeat(30)]])
  assert.deepEqual(batches([]), [])
  assert.equal(charCount(['ab', 'cde']), 5)
})

test('deeplError : messages lisibles pour clé, quota, limite, panne', () => {
  assert.match(deeplError(403), /Clé DeepL refusée/)
  assert.match(deeplError(456), /Quota/)
  assert.match(deeplError(429), /trop de requêtes/)
  assert.match(deeplError(0), /injoignable/)
  assert.match(deeplError(500), /500/)
})

test('trimCache : garde les plus récentes', () => {
  const c = { a: '1', b: '2', c: '3' }
  assert.equal(trimCache(c, 5), c)
  assert.deepEqual(trimCache(c, 2), { b: '2', c: '3' })
})

test('applyTranslations : traduit ce qui l’est, garde l’anglais sinon, sans modifier l’entrée', () => {
  const e = entry()
  const out = applyTranslations([e], { 'Raid reconnect rework': 'Refonte de la reconnexion' })
  assert.equal(out[0].changes[0].title, 'Refonte de la reconnexion')
  assert.equal(out[0].changes[0].text, 'Reworked the system.')
  assert.equal(out[0].fixes[0].title, 'Fixed a crash')
  assert.equal(e.changes[0].title, 'Raid reconnect rework')
})
