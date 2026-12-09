import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyHttp,
  looksBlocked,
  missingFields,
  missingWikiPages,
  newSections,
  orphanKeys,
  parseWikiRevisions,
  untranslatedTexts
} from './datacheck.ts'

const CF =
  '<html><title>Just a moment...</title><script src="/cdn-cgi/challenge-platform/x"></script>'
const r = (
  status: number,
  contentType = 'application/json',
  body = '{}'
): { status: number; contentType: string; body: string } => ({
  status,
  contentType,
  body
})

test('classifyHttp : un 403 est un blocage, jamais une donnée absente', () => {
  assert.equal(classifyHttp(r(403, 'text/html', CF), 'json'), 'blocked')
  assert.equal(classifyHttp(r(403, 'text/html', 'Forbidden'), 'json'), 'blocked')
  assert.equal(classifyHttp(r(429, 'text/html', ''), 'json'), 'blocked')
})

test('classifyHttp : 404, pannes et réponses vides', () => {
  assert.equal(classifyHttp(r(404), 'json'), 'missing')
  assert.equal(classifyHttp(r(500), 'json'), 'down')
  assert.equal(classifyHttp(r(0, '', ''), 'json'), 'down')
  assert.equal(classifyHttp(r(503, 'text/plain', 'maintenance'), 'json'), 'down')
  assert.equal(classifyHttp(r(503, 'text/html', CF), 'json'), 'blocked')
})

test('classifyHttp : une page de contrôle servie en 200 reste un blocage', () => {
  assert.equal(classifyHttp(r(200, 'text/html', CF), 'json'), 'blocked')
  assert.equal(looksBlocked(r(200, 'text/html', 'tout va bien')), false)
})

test('classifyHttp : type attendu respecté', () => {
  assert.equal(classifyHttp(r(200, 'application/json; charset=utf-8'), 'json'), 'ok')
  assert.equal(classifyHttp(r(200, 'text/html', '<p>x</p>'), 'json'), 'badshape')
  assert.equal(classifyHttp(r(200, 'image/png', ''), 'binary'), 'ok')
  assert.equal(classifyHttp(r(200, 'text/html', '<p>x</p>'), 'binary'), 'badshape')
})

test('missingFields : champs absents de toutes les entrées, collection vide, racine absente', () => {
  const json = { data: { a: { id: 1, name: 'A' }, b: { id: 2, name: 'B', extra: 1 } } }
  assert.deepEqual(missingFields(json, ['id', 'name'], 'data'), [])
  assert.deepEqual(missingFields(json, ['id', 'imageLink'], 'data'), ['imageLink'])
  assert.deepEqual(missingFields(json, ['extra'], 'data'), [])
  assert.deepEqual(missingFields({ data: { tasks: { a: { id: 1 } } } }, ['id'], 'data.tasks'), [])
  assert.deepEqual(missingFields({ data: {} }, ['id'], 'data'), ['(vide)'])
  assert.deepEqual(missingFields({}, ['id'], 'data'), ['data'])
  assert.deepEqual(missingFields({ query: {} }, ['query', 'x.y']), ['x.y'])
})

test('parseWikiRevisions : titres et horodatages, pages sans révision ignorées', () => {
  const json = {
    query: {
      pages: {
        '641': { title: 'Character skills', revisions: [{ timestamp: '2026-11-28T23:47:34Z' }] },
        '-1': { title: 'Inconnue', missing: '' }
      }
    }
  }
  assert.deepEqual(parseWikiRevisions(json), { 'Character skills': '2026-11-28T23:47:34Z' })
  assert.deepEqual(parseWikiRevisions(null), {})
})

test('missingWikiPages : pages renommées ou supprimées, doublons ignorés', () => {
  assert.deepEqual(missingWikiPages(['A', 'B', 'A', 'C'], { A: '2026-12-01T00:00:00Z' }), [
    'B',
    'C'
  ])
  assert.deepEqual(missingWikiPages([], {}), [])
})

test('orphanKeys : clés du dictionnaire absentes des textes réels', () => {
  assert.deepEqual(orphanKeys(['Hold the Lead', 'A Big Loss'], new Set(['A Big Loss'])), [
    'Hold the Lead'
  ])
  assert.deepEqual(orphanKeys([], new Set(['x'])), [])
})

test('untranslatedTexts : anglais resté tel quel et non couvert, une seule fois', () => {
  const en = { a: 'Kill 5 scavs', b: 'Customs', c: 'Hand over the key', d: 'Kill 5 scavs', e: 'Go' }
  const fr = { a: 'Kill 5 scavs', b: 'Customs', c: 'Rendez la clé', d: 'Kill 5 scavs', e: 'Go' }
  assert.deepEqual(
    untranslatedTexts(en, fr, (s) => s),
    ['Kill 5 scavs']
  )
  // Notre traduction le couvre : plus rien à signaler
  assert.deepEqual(
    untranslatedTexts(en, fr, (s) => `FR ${s}`),
    []
  )
})

test('newSections : sections ajoutées, dont celles qui évoquent l’histoire', () => {
  assert.deepEqual(newSections(['a', 'b'], ['a', 'b']), { added: [], story: [] })
  assert.deepEqual(newSections(['a'], ['a', 'storyChapters', 'quizz']), {
    added: ['storyChapters', 'quizz'],
    story: ['storyChapters']
  })
  assert.deepEqual(newSections(['a'], []), { added: [], story: [] })
})
