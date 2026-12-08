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
    'Heure du raid : de 22 h à 7 h (de nuit)'
  ])
  assert.deepEqual(
    objectiveNeeds({ timeFromHour: 0, timeUntilHour: 0 }, nameOf),
    [],
    'heures vides'
  )
  assert.deepEqual(objectiveNeeds({ distance: { value: 0, compareMethod: '>=' } }, nameOf), [])
})

import { targetLabel } from './questneeds.ts'

const mob = (id: string): string => ({ bossKilla: 'Killa', bossBully: 'Reshala' })[id] ?? ''

test('targetLabel : n’importe quelle cible = rien, scavs groupés, PMC, boss', () => {
  assert.equal(targetLabel(['Any'], mob), null)
  assert.equal(targetLabel([], mob), null)
  assert.equal(targetLabel(['Savage', 'Marksman', 'assaultGroup'], mob), 'Scavs (tous types)')
  assert.equal(targetLabel(['AnyPmc'], mob), 'Opérateurs PMC')
  assert.equal(targetLabel(['Savage'], mob), 'Scavs')
  assert.equal(targetLabel(['bossKilla', 'bossBully'], mob), 'Killa, Reshala')
  assert.equal(targetLabel(['inconnu'], mob), 'inconnu')
})

test('objectiveNeeds : cible, état du joueur, toucher sans tuer, heure de nuit', () => {
  const lines = objectiveNeeds(
    {
      targetNames: ['AnyPmc'],
      shotType: 'hit',
      playerHealthEffect: { effects: ['Tremor'] },
      enemyHealthEffect: { effects: ['Pain'] },
      timeFromHour: 22,
      timeUntilHour: 7
    },
    nameOf,
    mob
  )
  assert.deepEqual(lines, [
    'Cible : Opérateurs PMC',
    'Toucher la cible suffit (pas besoin de la tuer)',
    'Vous devez avoir : tremblements',
    'La cible doit avoir : douleur',
    'Heure du raid : de 22 h à 7 h (de nuit)'
  ])
})
