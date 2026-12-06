import { test } from 'node:test'
import assert from 'node:assert/strict'
import { objectiveMaps, planRaids, type PlannerMap } from './planner.ts'
import type { Quest, QuestObjective } from './types.ts'

const obj = (id: string, p: Partial<QuestObjective> = {}): QuestObjective => ({
  id,
  text: `objectif ${id}`,
  type: 'visit',
  optional: false,
  zones: [],
  points: [],
  ...p
})
const at = (...maps: string[]): Partial<QuestObjective> => ({
  zones: maps.map((map) => ({ map, x: 0, z: 0 }) as QuestObjective['zones'][number])
})
const quest = (id: string, objectives: QuestObjective[], p: Partial<Quest> = {}): Quest => ({
  id,
  name: `Quête ${id}`,
  traderId: 't',
  minLevel: 1,
  faction: 'Any',
  kappa: false,
  lightkeeper: false,
  wiki: null,
  map: null,
  requires: [],
  objectives,
  ...p
})

// Douanes → Usine → (rien) ; Phare isolé ; Côte ↔ Douanes
const MAPS: PlannerMap[] = [
  {
    id: 'customs',
    name: 'Douanes',
    transits: [
      { toId: 'factory', name: 'Vers Usine' },
      { toId: 'shore', name: 'Vers Côte' }
    ]
  },
  { id: 'factory', name: 'Usine', transits: [] },
  { id: 'shore', name: 'Côte', transits: [{ toId: 'customs', name: 'Vers Douanes' }] },
  { id: 'light', name: 'Phare', transits: [] }
]

test('objectiveMaps : maps indiquées, sinon zones et repères, sinon aucune', () => {
  assert.deepEqual(objectiveMaps(obj('a', { maps: ['x'] })), ['x'])
  assert.deepEqual(objectiveMaps(obj('b', at('m1', 'm1', 'm2'))), ['m1', 'm2'])
  assert.deepEqual(
    objectiveMaps(
      obj('c', { points: [{ map: 'p', x: 0, z: 0, y: 0 }] as QuestObjective['points'] })
    ),
    ['p']
  )
  assert.deepEqual(objectiveMaps(obj('d')), [])
})

test('planRaids : deux maps reliées par un transit font un seul raid', () => {
  const plan = planRaids(
    [quest('q1', [obj('o1', at('customs'))]), quest('q2', [obj('o2', at('factory'))])],
    MAPS
  )
  assert.equal(plan.raids.length, 1)
  assert.deepEqual(
    plan.raids[0].legs.map((l) => l.mapName),
    ['Douanes', 'Usine']
  )
  assert.equal(plan.raids[0].legs[1].via, 'Vers Usine')
  assert.equal(plan.raids[0].legs[0].via, undefined)
  assert.equal(plan.naiveRaids, 2)
  assert.equal(plan.questCount, 2)
  assert.equal(plan.objectiveCount, 2)
})

test('planRaids : map sans transit utile = raid à part, la plus chargée d’abord', () => {
  const plan = planRaids(
    [
      quest('q1', [obj('o1', at('light'))]),
      quest('q2', [obj('o2', at('customs')), obj('o3', at('customs'))])
    ],
    MAPS
  )
  assert.equal(plan.raids.length, 2)
  assert.equal(plan.raids[0].legs[0].mapName, 'Douanes')
  assert.equal(plan.raids[1].legs[0].mapName, 'Phare')
})

test('planRaids : le transit va vers la map qui a le plus de travail, jamais en arrière', () => {
  const plan = planRaids(
    [
      quest('q1', [obj('a', at('customs'))]),
      quest('q2', [obj('b', at('shore')), obj('c', at('shore')), obj('d', at('factory'))])
    ],
    MAPS
  )
  // Départ Côte (2 objectifs) → Douanes → Usine ; Côte ne revient pas
  assert.deepEqual(
    plan.raids[0].legs.map((l) => l.mapName),
    ['Côte', 'Douanes', 'Usine']
  )
  assert.equal(plan.raids.length, 1)
})

test('planRaids : un objectif possible sur plusieurs maps est fait une seule fois', () => {
  const plan = planRaids([quest('q1', [obj('o', at('customs', 'light'))])], MAPS)
  assert.equal(plan.objectiveCount, 1)
  assert.equal(plan.raids.length, 1)
})

test('planRaids : facultatifs ignorés, objectifs sans map à part, maps inconnues ignorées', () => {
  const plan = planRaids(
    [
      quest('q1', [
        obj('o1', { ...at('customs'), optional: true }),
        obj('o2'),
        obj('o3', at('secret'))
      ])
    ],
    MAPS
  )
  assert.equal(plan.raids.length, 0)
  assert.equal(plan.anywhere.length, 1)
  assert.equal(plan.objectiveCount, 1)
  assert.equal(plan.questCount, 1)
})

test('planRaids : prérequis de l’étape sans doublon', () => {
  const plan = planRaids(
    [
      quest('q1', [obj('o1', { ...at('customs'), needs: ['Arme : AK'] })], { needs: ['Clé : A'] }),
      quest('q2', [obj('o2', at('customs'))], { needs: ['Clé : A'] })
    ],
    MAPS
  )
  assert.deepEqual(plan.raids[0].legs[0].needs, ['Clé : A', 'Arme : AK'])
})

test('planRaids : rien à faire, aucun raid', () => {
  const plan = planRaids([], MAPS)
  assert.deepEqual(plan, {
    raids: [],
    anywhere: [],
    questCount: 0,
    objectiveCount: 0,
    naiveRaids: 0
  })
})
