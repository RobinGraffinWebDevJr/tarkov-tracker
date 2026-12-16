import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canAutoSave } from './loadguard.ts'

test('canAutoSave : seulement quand la progression lue est celle du mode affiché', () => {
  assert.equal(canAutoSave('regular', 'regular'), true)
  assert.equal(canAutoSave(null, 'regular'), false)
  // changement de mode : la progression en mémoire est encore celle de l'ancien mode
  assert.equal(canAutoSave('regular', 'pve'), false)
})
