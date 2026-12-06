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
