import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseReleaseBody, toRelease } from './trackerlog.ts'

const BODY = `## What's Changed
* Audit UI/UX : fiabilité, sécurité by @RobinGraffinWebDevJr in https://github.com/RobinGraffinWebDevJr/tarkov-tracker/pull/13
* Rattrapage : **traductions**, extracts by @RobinGraffinWebDevJr in https://github.com/RobinGraffinWebDevJr/tarkov-tracker/pull/12
- Note sans auteur

## New Contributors
* @someone made their first contribution in https://github.com/x/y/pull/9

**Full Changelog**: https://github.com/RobinGraffinWebDevJr/tarkov-tracker/compare/v0.1.6...v0.1.7`

test('parseReleaseBody : titres de pull requests, numéros, gras retiré, contributeurs et lien final ignorés', () => {
  assert.deepEqual(parseReleaseBody(BODY), [
    { text: 'Audit UI/UX : fiabilité, sécurité', pr: 13 },
    { text: 'Rattrapage : traductions, extracts', pr: 12 },
    { text: 'Note sans auteur', pr: null }
  ])
})

test('parseReleaseBody : corps vide, absent ou sans puces', () => {
  assert.deepEqual(parseReleaseBody(''), [])
  assert.deepEqual(parseReleaseBody(null), [])
  assert.deepEqual(
    parseReleaseBody('**Full Changelog**: https://github.com/a/b/compare/v1...v2'),
    []
  )
})

test('toRelease : version, date, adresse par défaut ; brouillon et étiquette absente écartés', () => {
  const r = toRelease({ tag_name: 'v0.1.7', published_at: '2026-12-08T20:26:39Z', body: BODY })!
  assert.equal(r.version, '0.1.7')
  assert.equal(r.date, '2026-12-08')
  assert.equal(r.url, 'https://github.com/RobinGraffinWebDevJr/tarkov-tracker/releases/tag/v0.1.7')
  assert.equal(r.items.length, 3)
  assert.equal(toRelease({ tag_name: 'v1', draft: true }), null)
  assert.equal(toRelease({}), null)
  assert.equal(toRelease({ tag_name: 'v2', published_at: 'hier' })!.date, null)
})
