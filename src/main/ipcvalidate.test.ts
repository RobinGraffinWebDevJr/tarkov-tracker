import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  asMode,
  isPlainObject,
  validateProgress,
  validateQuestProgress,
  validateStoryProgress
} from './ipcvalidate.ts'

test('asMode : seules deux valeurs passent', () => {
  assert.equal(asMode('pve'), 'pve')
  assert.equal(asMode('regular'), 'regular')
  for (const bad of ['../x', undefined, null, 3, {}, 'PVE']) assert.equal(asMode(bad), 'regular')
})

test('isPlainObject : refuse tableaux, null, instances', () => {
  assert.equal(isPlainObject({}), true)
  assert.equal(isPlainObject(Object.create(null)), true)
  for (const bad of [null, [], 'x', 3, new Date(), new Map()])
    assert.equal(isPlainObject(bad), false)
})

test('validateProgress : accepte une progression correcte ou partielle', () => {
  const ok = {
    stationLevels: { a: 2 },
    inventory: { b: 3 },
    quests: { q: 'done' },
    questsInferred: ['q'],
    questsImport: null
  }
  assert.equal(validateProgress(ok), ok)
  validateProgress({})
})

test('validateProgress : refuse les formes inattendues', () => {
  for (const bad of [
    null,
    [],
    'x',
    { stationLevels: [] },
    { stationLevels: { a: 'x' } },
    { inventory: { a: NaN } },
    { quests: [] },
    { questsInferred: [1] },
    { questsInferred: 'q' },
    { questsImport: 3 }
  ])
    assert.throws(() => validateProgress(bad), /invalide/)
})

test('validateQuestProgress : niveau entier, faction connue, listes de textes', () => {
  validateQuestProgress({ level: 30, faction: 'BEAR', done: ['a'], active: [] })
  for (const bad of [
    null,
    { level: 1.5 },
    { level: 0 },
    { level: '5' },
    { faction: 'x' },
    { done: [1] },
    { active: 'a' }
  ])
    assert.throws(() => validateQuestProgress(bad), /invalide/)
})

test('validateStoryProgress : seulement un objet simple', () => {
  const p = { done: [], choices: {}, pins: {} }
  assert.equal(validateStoryProgress(p), p)
  for (const bad of [null, [], 'x', 4]) assert.throws(() => validateStoryProgress(bad))
})
