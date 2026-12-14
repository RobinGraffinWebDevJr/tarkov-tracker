import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HINTS, parseSeen } from './hints.ts'
import { NAV } from './nav.ts'

test('chaque écran a son « ? » (sauf l’aide)', () => {
  for (const [tab] of NAV.flatMap((g) => g.items))
    if (tab !== 'help')
      assert.ok(
        HINTS.some((h) => h.id === tab && h.tab === tab),
        tab
      )
})

test('identifiants uniques, textes courts et remplis', () => {
  assert.equal(new Set(HINTS.map((h) => h.id)).size, HINTS.length)
  for (const h of HINTS) assert.ok(h.title && h.text.length > 20 && h.text.length < 260, h.id)
})

test('parseSeen : valeurs abîmées ou inconnues sans effet', () => {
  assert.deepEqual(parseSeen(null), [])
  assert.deepEqual(parseSeen('pas du json'), [])
  assert.deepEqual(parseSeen('{"maps":true}'), [])
  assert.deepEqual(parseSeen('["maps","ancien","maps",3]'), ['maps'])
})
