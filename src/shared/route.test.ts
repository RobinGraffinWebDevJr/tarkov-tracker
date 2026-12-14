import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MapKey } from './types.ts'
import {
  exitFor,
  keysNear,
  missingKeys,
  orderRoute,
  planRoute,
  routeLength,
  snapSpawn,
  type RouteStopInput
} from './route.ts'

const stop = (id: string, x: number, z: number): RouteStopInput => ({
  id,
  label: id,
  spots: [{ x, z }]
})

test('orderRoute : part de l’objectif le plus loin de la sortie, enchaîne au plus proche, finit par la sortie', () => {
  const exit = { label: 'Sortie', x: 0, z: 0 }
  const route = orderRoute([stop('près', 10, 0), stop('loin', 100, 0), stop('milieu', 50, 0)], exit)
  assert.deepEqual(
    route.map((p) => [p.order, p.id]),
    [
      [1, 'loin'],
      [2, 'milieu'],
      [3, 'près'],
      [4, 'exit']
    ]
  )
  assert.equal(route[3].kind, 'exit')
  assert.equal(routeLength(route), 100)
})

test('orderRoute : plusieurs emplacements, le plus proche est retenu', () => {
  const route = orderRoute(
    [
      stop('a', 0, 0),
      {
        id: 'b',
        label: 'b',
        spots: [
          { x: 500, z: 0 },
          { x: 12, z: 0 }
        ]
      }
    ],
    null
  )
  assert.deepEqual(
    route.map((p) => [p.id, p.x]),
    [
      ['a', 0],
      ['b', 12]
    ]
  )
})

test('orderRoute : sans sortie, pas de point de sortie ; sans emplacement, objectif ignoré ; liste vide', () => {
  assert.equal(orderRoute([stop('a', 1, 1)], null).length, 1)
  assert.deepEqual(orderRoute([{ id: 'x', label: 'x', spots: [] }], { label: 's', x: 0, z: 0 }), [])
  assert.deepEqual(orderRoute([], null), [])
})

const map = {
  transits: [
    { id: 't1', name: 'Transit vers les rues', target: 'Rues de Tarkov', x: 200, z: 0 },
    { id: 't2', name: 'Autre', target: null, x: -50, z: 0 }
  ],
  extracts: [
    { id: 'e1', name: 'Proche', faction: 'pmc' as const, x: 10, z: 0 },
    { id: 'e2', name: 'Scav', faction: 'scav' as const, x: 1, z: 0 },
    { id: 'e3', name: 'Loin', faction: 'shared' as const, x: 900, z: 0 }
  ]
}

test('exitFor : transit vers la map suivante par son nom, sinon extract non-scav le plus proche', () => {
  assert.deepEqual(exitFor(map, 'Transit vers les rues', { x: 0, z: 0 }), {
    label: 'Transit : vers Rues de Tarkov',
    x: 200,
    z: 0
  })
  assert.deepEqual(exitFor(map, 'Inconnu', { x: 0, z: 0 }), {
    label: 'Extract : Proche',
    x: 10,
    z: 0
  })
  assert.deepEqual(exitFor(map, undefined, { x: 0, z: 0 }), {
    label: 'Extract : Proche',
    x: 10,
    z: 0
  })
  assert.equal(exitFor(map, undefined, null), null)
  assert.equal(exitFor({ transits: [], extracts: [] }, undefined, { x: 0, z: 0 }), null)
})

const key = (name: string, marked: boolean, x: number, y: number, z: number): MapKey =>
  ({ id: name, name, marked, doors: [{ x, y, z, type: 'door' }] }) as MapKey

test('keysNear : porte proche et même étage ; clé marquée signalée ; hauteur inconnue ignorée', () => {
  const keys = [
    key('Marquée', true, 3, 0, 0),
    key('Autre étage', false, 3, 20, 0),
    key('Loin', false, 100, 0, 0)
  ]
  assert.deepEqual(keysNear({ x: 0, z: 0, y: 1 }, keys), [
    { id: 'Marquée', name: 'Marquée', marked: true }
  ])
  assert.deepEqual(
    keysNear({ x: 0, z: 0 }, keys).map((k) => k.name),
    ['Marquée', 'Autre étage']
  )
  assert.deepEqual(keysNear({ x: 0, z: 0, y: 1 }, []), [])
})

test('planRoute : objectifs puis sortie ; sans position, la sortie seule si le transit est connu', () => {
  const full = planRoute([stop('a', 100, 0)], map, 'Transit vers les rues')
  assert.deepEqual(
    full.map((p) => [p.order, p.kind]),
    [
      [1, 'stop'],
      [2, 'exit']
    ]
  )
  const onlyExit = planRoute([], map, 'Transit vers les rues')
  assert.deepEqual(
    onlyExit.map((p) => [p.order, p.kind, p.x]),
    [[1, 'exit', 200]]
  )
  // Aucun objectif positionné et pas de transit : rien à tracer (pas d'extract deviné sans repère)
  assert.deepEqual(planRoute([], map, undefined), [])
  assert.deepEqual(planRoute([{ id: 'x', label: 'x', spots: [] }], map, 'Inconnu'), [])
})

test('orderRoute : avec un spawn, le chemin en part et va au plus proche', () => {
  const exit = { label: 'Sortie', x: 0, z: 0 }
  const route = orderRoute([stop('près', 10, 0), stop('loin', 100, 0)], exit, { x: 0, z: 0 })
  assert.deepEqual(
    route.map((p) => [p.order, p.id]),
    [
      [0, 'start'],
      [1, 'près'],
      [2, 'loin'],
      [3, 'exit']
    ]
  )
  assert.equal(routeLength(route), 200)
})

test('planRoute : avec un spawn et rien à faire, le spawn et le transit voulu seulement', () => {
  const start = { x: 0, z: 0 }
  assert.deepEqual(
    planRoute([], map, 'Transit vers les rues', start).map((p) => p.kind),
    ['start', 'exit']
  )
  assert.deepEqual(
    planRoute([], map, undefined, start).map((p) => p.kind),
    ['start']
  )
})

test('snapSpawn : point connu à portée, sinon l’endroit cliqué', () => {
  const spawns = [{ x: 100, z: 0 }]
  assert.deepEqual(snapSpawn(spawns, { x: 80, z: 0 }), { x: 100, z: 0 })
  assert.deepEqual(snapSpawn(spawns, { x: 0, z: 0 }), { x: 0, z: 0 })
  assert.deepEqual(snapSpawn([], { x: 1, z: 2 }), { x: 1, z: 2 })
})

test('missingKeys : une clé du groupe suffit ; une clé sans porte sur la carte ne bloque pas', () => {
  const keys = [key('a', false, 0, 0, 0), key('b', false, 0, 0, 0)]
  const ids = (owned: string[], required?: string[][]): string[][] =>
    missingKeys(required, keys, new Set(owned)).map((g) => g.map((k) => k.id))
  assert.deepEqual(ids([], [['a', 'b']]), [['a', 'b']])
  assert.deepEqual(ids(['b'], [['a', 'b']]), [])
  assert.deepEqual(ids(['a'], [['a'], ['b']]), [['b']])
  assert.deepEqual(ids([], [['ailleurs']]), [])
  assert.deepEqual(ids([], undefined), [])
})
