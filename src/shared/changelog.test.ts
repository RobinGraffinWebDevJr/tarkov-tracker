import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  OFFICIAL_NEWS_FR,
  cleanWiki,
  dateFr,
  kindOfBullet,
  isHighlight,
  isoDate,
  parseVersionSection,
  versionSections
} from './changelog.ts'

const SECTION = `==1.3.5.0.48914 (24 November 2026)==
===Changes===
====In-game Halloween event====
The in-game Halloween event has ended. See [[Scav|Scavs]] and '''bold''' text.

====Performance and optimization====
=====Memory leaks=====
Fixed issues.

====New quest: Test====
{{Note|x}}A new quest was added.
===Fixes===
* Fixed a crash when opening the [[Hideout]].
* Fixed door sync.
===Known issues===
====Foo====
Bar
`

test('isoDate : format du wiki, mois inconnu, texte illisible', () => {
  assert.equal(isoDate('9 December 2026'), '2026-12-09')
  assert.equal(isoDate('24 November 2026'), '2026-11-24')
  assert.equal(isoDate('3 Smarch 2026'), null)
  assert.equal(isoDate('hier'), null)
  assert.equal(isoDate('31 February 2026'), null, 'jour hors du mois')
  assert.equal(isoDate('0 May 2026'), null)
  assert.equal(isoDate('29 February 2028'), '2028-02-29', 'année bissextile')
})

test('cleanWiki : liens, gras, modèles, références et HTML retirés', () => {
  assert.equal(
    cleanWiki("See [[Scav|Scavs]] and '''bold''' [[Hideout]]"),
    'See Scavs and bold Hideout'
  )
  assert.equal(cleanWiki('A{{Note|x}} b<ref>c</ref> <br/>d'), 'A b d')
  assert.equal(cleanWiki('[https://x.y Lien] ok'), 'Lien ok')
  assert.equal(cleanWiki('[[File:a.png|thumb]]texte'), 'texte')
})

test('parseVersionSection : build, date, changements, correctifs, autres', () => {
  const e = parseVersionSection(SECTION)!
  assert.equal(e.build, '1.3.5.0.48914')
  assert.equal(e.iso, '2026-11-24')
  assert.deepEqual(
    e.changes.map((c) => c.title),
    ['In-game Halloween event', 'Performance and optimization', 'New quest: Test']
  )
  assert.equal(e.changes[0].text, 'The in-game Halloween event has ended. See Scavs and bold text.')
  assert.equal(e.changes[2].text, 'A new quest was added.')
  assert.deepEqual(
    e.fixes.map((f) => f.title),
    ['Fixed a crash when opening the Hideout.', 'Fixed door sync.']
  )
  assert.deepEqual(
    e.other.map((o) => o.title),
    ['Foo']
  )
})

test('parseVersionSection : gros ajouts repérés par leur titre', () => {
  const e = parseVersionSection(SECTION)!
  assert.equal(e.changes.find((c) => c.title.startsWith('New quest'))!.highlight, true)
  assert.equal(e.changes.find((c) => c.title.startsWith('Performance'))!.highlight, false)
  assert.equal(isHighlight('Memory leaks'), false)
  assert.equal(isHighlight('New map: Ground Zero'), true)
})

test('parseVersionSection : texte sans version, entête invalide, vide', () => {
  assert.equal(parseVersionSection(''), null)
  assert.equal(parseVersionSection('du texte sans titre'), null)
  assert.equal(parseVersionSection('==Notes==\n===Changes===\n====A===='), null)
})

test('parseVersionSection : puce directement sous la version (« Technical update »)', () => {
  const e = parseVersionSection('==1.3.5.1.48982 (9 December 2026)==\n* Technical update\n')!
  assert.equal(e.build, '1.3.5.1.48982')
  assert.deepEqual([e.changes, e.fixes], [[], []])
  assert.deepEqual(
    e.other.map((o) => o.title),
    ['Technical update']
  )
})

test('versionSections : garde seulement les versions de niveau 2, dans l’ordre', () => {
  const refs = versionSections([
    { index: '1', level: '2', line: '1.3.5.1.48982 (9 December 2026)' },
    { index: '7', level: '3', line: 'Changes' },
    { index: '6', level: '2', line: '1.3.5.0.48914 (24 November 2026)' },
    { index: '9', level: '2', line: 'Archives' }
  ])
  assert.deepEqual(
    refs.map((r) => [r.index, r.build]),
    [
      ['1', '1.3.5.1.48982'],
      ['6', '1.3.5.0.48914']
    ]
  )
})

test('parseVersionSection : les correctifs ne sont jamais « gros ajouts », le « ; » final est retiré', () => {
  const e = parseVersionSection(
    '==1.3.5.0.48914 (24 November 2026)==\n===Fixes===\n* Fixed a raid crash;\n'
  )!
  assert.equal(e.fixes[0].highlight, false)
  assert.equal(e.fixes[0].title, 'Fixed a raid crash')
})

test('lien des notes officielles : https, site du jeu, en français', () => {
  const u = new URL(OFFICIAL_NEWS_FR)
  assert.equal(u.protocol, 'https:')
  assert.equal(u.hostname, 'www.escapefromtarkov.com')
  assert.equal(u.searchParams.get('lang'), 'fr')
})

test('dateFr : jour, mois en français, 1er, date illisible', () => {
  assert.equal(dateFr('2026-12-09'), '9 décembre 2026')
  assert.equal(dateFr('2026-02-01'), '1er février 2026')
  assert.equal(dateFr('2026-13-01'), null)
  assert.equal(dateFr(null), null)
})

test('kindOfBullet : correctifs, changements, divers', () => {
  assert.equal(kindOfBullet('Fixed a crash'), 'fixes')
  assert.equal(kindOfBullet('Added new loot spawns'), 'changes')
  assert.equal(kindOfBullet('Reverted color saturation'), 'changes')
  assert.equal(kindOfBullet('Technical update'), 'other')
  assert.equal(kindOfBullet('Prefixed name'), 'other')
})

test('parseVersionSection : les puces d’un correctif rapide sont rangées par leur premier mot', () => {
  const e = parseVersionSection(
    '==1.3.5.1.48982 (27 November 2026)==\n* Fixed a crash\n* Added new loot spawns\n* Technical update\n'
  )!
  assert.deepEqual(
    e.fixes.map((f) => f.title),
    ['Fixed a crash']
  )
  assert.deepEqual(
    e.changes.map((c) => c.title),
    ['Added new loot spawns']
  )
  assert.deepEqual(
    e.other.map((o) => o.title),
    ['Technical update']
  )
  assert.equal(e.changes[0].highlight, true)
})
