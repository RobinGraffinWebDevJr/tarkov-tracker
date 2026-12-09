import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  REMOTE_SOURCES,
  STATIC_DATA,
  daysBetween,
  describeReason,
  staleReasons,
  staticNotice,
  type StaticData
} from './datasources.ts'

const base: StaticData = {
  id: 't',
  label: 'T',
  files: [],
  source: 's',
  wikiPages: ['Page A'],
  method: 'manual',
  verifiedAt: '2026-12-01',
  gameBuild: '1.3.5.0.48914',
  cadenceDays: 30,
  campaign: 'c'
}

test('daysBetween : jours entiers, dates illisibles', () => {
  assert.equal(daysBetween('2026-12-01', '2026-12-09'), 8)
  assert.equal(daysBetween('2026-12-09', '2026-12-01'), -8)
  assert.equal(daysBetween('nope', '2026-12-01'), null)
})

test('staleReasons : à jour → aucune raison', () => {
  assert.deepEqual(staleReasons(base, { today: '2026-12-09' }), [])
})

test('staleReasons : cadence dépassée, limite exacte tolérée', () => {
  assert.deepEqual(staleReasons(base, { today: '2026-12-31' }), [])
  assert.deepEqual(staleReasons(base, { today: '2027-01-01' }), [
    { kind: 'cadence', days: 31, limit: 30 }
  ])
})

test('staleReasons : page wiki modifiée après la vérification (le jour même ne compte pas)', () => {
  const same = { 'Page A': '2026-12-01T23:59:00Z' }
  const later = { 'Page A': '2026-12-05T10:00:00Z' }
  assert.deepEqual(staleReasons(base, { today: '2026-12-09', wikiRevisions: same }), [])
  assert.deepEqual(staleReasons(base, { today: '2026-12-09', wikiRevisions: later }), [
    { kind: 'wiki', page: 'Page A', revisedAt: '2026-12-05T10:00:00Z' }
  ])
  assert.deepEqual(staleReasons(base, { today: '2026-12-09', wikiRevisions: null }), [])
})

test('staleReasons : nouveau build seulement si la vérification a noté un build', () => {
  const newer = { today: '2026-12-09', latestBuild: '1.3.5.1.48982' }
  assert.deepEqual(staleReasons(base, newer), [
    { kind: 'build', from: '1.3.5.0.48914', to: '1.3.5.1.48982' }
  ])
  assert.deepEqual(staleReasons({ ...base, gameBuild: null }, newer), [])
  assert.deepEqual(staleReasons(base, { today: '2026-12-09', latestBuild: '1.3.5.0.48914' }), [])
})

test('staleReasons : date de vérification illisible signalée', () => {
  assert.equal(staleReasons({ ...base, verifiedAt: '?' }, { today: '2026-12-09' })[0].kind, 'date')
})

test('describeReason : phrase lisible pour chaque raison', () => {
  assert.match(describeReason({ kind: 'cadence', days: 40, limit: 30 }), /40 jours/)
  assert.match(
    describeReason({ kind: 'wiki', page: 'P', revisedAt: '2026-12-05T10:00:00Z' }),
    /2026-12-05/
  )
  assert.match(describeReason({ kind: 'build', from: null, to: '1.2' }), /inconnu/)
})

test('registre : identifiants uniques, fichiers existants, dates valides', () => {
  assert.equal(new Set(STATIC_DATA.map((d) => d.id)).size, STATIC_DATA.length)
  for (const d of STATIC_DATA) {
    assert.match(d.verifiedAt, /^\d{4}-\d{2}-\d{2}$/, d.id)
    assert.ok(d.cadenceDays > 0, d.id)
    assert.ok(d.files.length > 0, d.id)
    for (const f of d.files) assert.ok(existsSync(f), `${d.id} : fichier absent ${f}`)
  }
})

test('sources distantes : identifiants uniques, https, json avec champs', () => {
  assert.equal(new Set(REMOTE_SOURCES.map((s) => s.id)).size, REMOTE_SOURCES.length)
  for (const s of REMOTE_SOURCES) {
    assert.ok(s.url.startsWith('https://'), s.id)
    if (s.kind === 'json') assert.ok(s.fields && s.fields.length > 0, s.id)
  }
})

test('staticNotice : rien quand la donnée est à jour ou inconnue', () => {
  assert.equal(staticNotice('skills', { today: '2026-12-09', latestBuild: '1.3.5.1.48982' }), null)
  assert.equal(staticNotice('skills', { today: '2026-12-09', latestBuild: null }), null)
  assert.equal(
    staticNotice('n-existe-pas', { today: '2030-01-01', latestBuild: '9.9.9.9.9' }),
    null
  )
})

test('staticNotice : un nouveau build du jeu déclenche l’avertissement', () => {
  const msg = staticNotice('skills', { today: '2026-12-09', latestBuild: '1.3.6.0.50000' })
  assert.match(msg ?? '', /nouveau build du jeu 1\.3\.6\.0\.50000/)
  assert.match(msg ?? '', /vérifiées le 2026-12-06/)
})

test('staticNotice : la cadence dépassée aussi', () => {
  assert.match(staticNotice('skills', { today: '2027-03-01', latestBuild: null }) ?? '', /jours/)
})

test('registre : chaque donnée vérifiée a un build noté (sinon l’alerte de build ne peut pas jouer)', () => {
  for (const d of STATIC_DATA) assert.match(d.gameBuild ?? '', /^\d+(\.\d+){4}$/, d.id)
})
