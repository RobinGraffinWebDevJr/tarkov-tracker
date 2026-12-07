import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keyNeeds, listNames, objectiveNeeds } from './questneeds.ts'

const nameOf = (id: string): string =>
  ({ k1: 'Clé A', k2: 'Clé B', w1: 'AK-74', pk: 'Gilet X' })[id] ?? ''

test('listNames : tronque les longues listes', () => {
  assert.equal(listNames(['a', 'b', 'a']), 'a, b')
  assert.equal(listNames(['a', 'b', 'c', 'd', 'e']), 'a, b, c (+2 autres)')
})

test('keyNeeds : une ligne par groupe, alternatives avec « ou »', () => {
  assert.deepEqual(keyNeeds([['k1', 'k2'], ['k1']], nameOf), [
    'Clé : Clé A ou Clé B',
    'Clé : Clé A'
  ])
  assert.deepEqual(keyNeeds(null, nameOf), [])
  assert.deepEqual(keyNeeds([[]], nameOf), [])
})

test('objectiveNeeds : arme, tenue, distance, zone, heure', () => {
  const lines = objectiveNeeds(
    {
      usingWeapon: ['w1'],
      wearing: [[{ id: 'pk', name: 'Vest EN' }]],
      notWearing: [{ id: 'zz', name: 'Casque EN' }],
      distance: { value: 50, compareMethod: '>=' },
      bodyParts: ['QuestCondition/Elimination/Kill/BodyPart/Head'],
      timeFromHour: 22,
      timeUntilHour: 7
    },
    nameOf
  )
  assert.deepEqual(lines, [
    'Arme imposée : AK-74',
    'Tenue exigée : Gilet X',
    'Sans porter : Casque EN',
    'Distance : au moins 50 m',
    'Zone touchée : tête',
    'Heure du raid : de 22 h à 7 h'
  ])
  assert.deepEqual(
    objectiveNeeds({ timeFromHour: 0, timeUntilHour: 0 }, nameOf),
    [],
    'heures vides'
  )
  assert.deepEqual(objectiveNeeds({ distance: { value: 0, compareMethod: '>=' } }, nameOf), [])
})
