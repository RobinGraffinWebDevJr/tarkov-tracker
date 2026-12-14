import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportFileName, pickLocal } from './dataexport.ts'

test('pickLocal : seules les listes connues et lisibles sont exportées', () => {
  assert.deepEqual(
    pickLocal({
      'ownedKeys-pve': '["k1",2]',
      marketFavs: 'pas du json',
      'plannedQuests-regular': '{"a":1}',
      gameMode: 'pve',
      autre: '["secret"]'
    }),
    { 'ownedKeys-pve': ['k1'] }
  )
  assert.deepEqual(pickLocal(null), {})
})

test('exportFileName : daté', () => {
  assert.equal(exportFileName(new Date('2026-12-14T10:00:00Z')), 'tarkov-tracker-2026-12-14.json')
})
