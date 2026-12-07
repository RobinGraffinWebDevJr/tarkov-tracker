import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ancestors,
  lockOf,
  markDone,
  objectivesOnMap,
  questMaps,
  questStatus,
  setActive,
  unmarkDone
} from './quests.ts'
import type { Quest, QuestProgress } from './types.ts'

const quest = (id: string, extra: Partial<Quest> = {}): Quest => ({
  id,
  name: id,
  traderId: 'prapor',
  minLevel: 1,
  faction: 'Any',
  kappa: false,
  lightkeeper: false,
  wiki: null,
  map: null,
  requires: [],
  objectives: [],
  ...extra
})
const progress = (extra: Partial<QuestProgress> = {}): QuestProgress => ({
  level: 1,
  faction: 'USEC',
  done: [],
  active: [],
  ...extra
})

// a -> b -> c (c demande b terminée, b demande a terminée), d demande a seulement en cours
const a = quest('a')
const b = quest('b', { requires: [{ id: 'a', status: ['complete'] }] })
const c = quest('c', { requires: [{ id: 'b', status: ['complete'] }], minLevel: 10 })
const d = quest('d', { requires: [{ id: 'a', status: ['active', 'complete'] }] })
const byId = new Map([a, b, c, d].map((q) => [q.id, q]))

test('statut : disponible, verrouillée, en cours, terminée', () => {
  assert.equal(questStatus(a, progress()), 'available')
  assert.equal(questStatus(b, progress()), 'locked')
  assert.equal(questStatus(b, progress({ done: ['a'] })), 'available')
  assert.equal(questStatus(a, progress({ active: ['a'] })), 'active')
  assert.equal(questStatus(a, progress({ done: ['a'] })), 'done')
})

test('une condition « en cours » est remplie par une quête en cours ou terminée', () => {
  assert.equal(questStatus(d, progress()), 'locked')
  assert.equal(questStatus(d, progress({ active: ['a'] })), 'available')
  assert.equal(questStatus(d, progress({ done: ['a'] })), 'available')
})

test('verrou : niveau, faction et quêtes manquantes', () => {
  assert.deepEqual(lockOf(c, progress({ level: 5 })), { level: 10, faction: false, quests: ['b'] })
  const bearOnly = quest('e', { faction: 'BEAR' })
  assert.equal(lockOf(bearOnly, progress({ faction: 'USEC' })).faction, true)
  assert.equal(questStatus(bearOnly, progress({ faction: 'BEAR' })), 'available')
})

test('terminer une quête termine ses prérequis et la retire des quêtes en cours', () => {
  assert.deepEqual([...ancestors(c, byId)].sort(), ['a', 'b'])
  const p = markDone(c, progress({ active: ['c', 'd'] }), byId)
  assert.deepEqual([...p.done].sort(), ['a', 'b', 'c'])
  assert.deepEqual(p.active, ['d'])
})

test('ancestors ne boucle pas sur un cycle', () => {
  const x = quest('x', { requires: [{ id: 'y', status: ['complete'] }] })
  const y = quest('y', { requires: [{ id: 'x', status: ['complete'] }] })
  assert.deepEqual([...ancestors(x, new Map([x, y].map((q) => [q.id, q])))], ['y'])
})

test('setActive ajoute ou retire sans doublon', () => {
  const p = setActive(a, setActive(a, progress(), true), true)
  assert.deepEqual(p.active, ['a'])
  assert.deepEqual(setActive(a, p, false).active, [])
})

test('objectivesOnMap : seulement les quêtes demandées et ce qui est sur la map', () => {
  const zone = { map: 'customs', outline: [], x: 0, y: 0, z: 0 }
  const q = quest('q', {
    objectives: [
      { id: 'o1', text: '', type: 'visit', optional: false, zones: [zone], points: [] },
      {
        id: 'o2',
        text: '',
        type: 'visit',
        optional: false,
        zones: [{ ...zone, map: 'woods' }],
        points: []
      },
      { id: 'o3', text: '', type: 'giveItem', optional: false, zones: [], points: [] }
    ]
  })
  const r = objectivesOnMap([q, a], ['q'], 'customs')
  assert.deepEqual(
    r.map((o) => o.objective.id),
    ['o1']
  )
  assert.deepEqual(objectivesOnMap([q], [], 'customs'), [])
  assert.deepEqual(questMaps(q).sort(), ['customs', 'woods'])
})

test('terminer une quête ne termine pas un prérequis demandé seulement « en cours »', () => {
  // d demande a en cours ou terminée, e demande d terminée : terminer e termine d, pas a
  const e = quest('e', { requires: [{ id: 'd', status: ['complete'] }] })
  const onlyActive = quest('f', { requires: [{ id: 'a', status: ['active'] }] })
  const map = new Map([a, d, e, onlyActive].map((q) => [q.id, q]))
  assert.deepEqual([...ancestors(e, map)].sort(), ['a', 'd'])
  assert.deepEqual([...ancestors(onlyActive, map)], [])
  assert.deepEqual(markDone(onlyActive, progress(), map).done, ['f'])
})

test('unmarkDone : retire la quête des terminées sans toucher aux autres', () => {
  const p = unmarkDone(b, progress({ done: ['a', 'b'] }))
  assert.deepEqual(p.done, ['a'])
})
