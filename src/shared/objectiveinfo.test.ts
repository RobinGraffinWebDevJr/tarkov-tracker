import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countLabel, mapsLabel } from './objectiveinfo.ts'
import { questMaps } from './quests.ts'
import type { Quest } from './types.ts'

const name = (id: string): string => ({ a: 'Usine', b: 'Douanes', c: 'Bois', d: 'Phare' })[id] ?? ''

test('countLabel : quantité à partir de 2, séparateur de milliers français', () => {
  assert.equal(countLabel(undefined), null)
  assert.equal(countLabel(1), null)
  assert.equal(countLabel(40), '× 40')
  assert.match(countLabel(1000000) ?? '', /^× 1\s000\s000$/)
})

test('mapsLabel : élimination sans map = n’importe laquelle, autre type = rien', () => {
  assert.equal(mapsLabel({ type: 'shoot' }, name), 'Maps : n’importe laquelle')
  assert.equal(mapsLabel({ type: 'giveItem' }, name), null)
  assert.equal(mapsLabel({ type: 'visit', maps: ['a'] }, name), null)
})

test('mapsLabel : liste les maps, abrège au-delà de trois', () => {
  assert.equal(mapsLabel({ type: 'shoot', maps: ['a', 'b'] }, name), 'Maps : Usine, Douanes')
  assert.equal(
    mapsLabel({ type: 'shoot', maps: ['a', 'b', 'c', 'd'] }, name),
    'Maps : Usine, Douanes, Bois (+1 autres)'
  )
})

const quest = (maps: string[]): Quest =>
  ({
    id: 'q',
    objectives: [{ id: 'o', type: 'shoot', text: '', optional: false, zones: [], points: [], maps }]
  }) as unknown as Quest

test('questMaps : une élimination limitée à peu de maps compte, pas celle valable partout', () => {
  assert.deepEqual(questMaps(quest(['a', 'b'])), ['a', 'b'])
  assert.deepEqual(questMaps(quest(['a', 'b', 'c', 'd', 'e', 'f', 'g'])), [])
})
