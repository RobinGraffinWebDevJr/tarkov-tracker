import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isNewer } from './version.ts'

test('isNewer : comparaison numérique des versions', () => {
  assert.equal(isNewer('0.1.10', '0.1.2'), true)
  assert.equal(isNewer('0.1.2', '0.1.10'), false)
  assert.equal(isNewer('1.0.0', '0.9.9'), true)
  assert.equal(isNewer('0.1.2', '0.1.2'), false)
  assert.equal(isNewer('0.2', '0.1.9'), true, 'segment manquant = 0')
  assert.equal(isNewer('0.1', '0.1.0'), false)
})

test('isNewer : pré-versions, préfixe v et métadonnées de build', () => {
  assert.equal(isNewer('0.2.0', '0.2.0-beta.1'), true, 'la finale dépasse sa pré-version')
  assert.equal(isNewer('0.2.0-beta.1', '0.2.0'), false)
  assert.equal(isNewer('0.2.0-beta.2', '0.2.0-beta.1'), true)
  assert.equal(isNewer('0.2.0-beta.10', '0.2.0-beta.9'), true, 'comparaison numérique')
  assert.equal(isNewer('0.2.0-rc.1', '0.2.0-beta.5'), true)
  assert.equal(isNewer('0.2.0-beta.1', '0.1.9'), true)
  assert.equal(isNewer('v0.3.0', '0.2.9'), true)
  assert.equal(isNewer('0.2.0+b2', '0.2.0+b1'), false)
  assert.equal(isNewer('0.2.0-beta', '0.2.0-beta.1'), false)
  assert.equal(isNewer('n’importe quoi', '0.1.0'), false)
})
