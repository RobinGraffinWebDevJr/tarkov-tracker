import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearestExtracts, usableExtracts } from './extracts.ts'
import type { MapExtract } from './types'

const e = (id: string, x: number, z: number): MapExtract => ({ id, name: id, faction: 'pmc', x, z })

test('nearestExtracts : du plus proche au plus loin, distance à plat', () => {
  const near = nearestExtracts([e('loin', 100, 0), e('pres', 3, 4), e('moyen', 0, -20)], {
    x: 0,
    z: 0
  })
  assert.deepEqual(
    near.map((n) => [n.id, n.distance]),
    [
      ['pres', 5],
      ['moyen', 20],
      ['loin', 100]
    ]
  )
})

test('nearestExtracts : nombre limité, liste vide', () => {
  assert.equal(nearestExtracts([e('a', 1, 0), e('b', 2, 0)], { x: 0, z: 0 }, 1).length, 1)
  assert.deepEqual(nearestExtracts([], { x: 0, z: 0 }), [])
})

test('usableExtracts : un PMC ne se voit pas proposer une sortie Scav', () => {
  const all: MapExtract[] = (['pmc', 'scav', 'shared', 'unknown'] as const).map((faction) => ({
    ...e(faction, 0, 0),
    faction
  }))
  const ids = (pmc: boolean, scav: boolean, shared: boolean): string[] =>
    usableExtracts(all, { pmc, scav, shared }).map((x) => x.id)
  assert.deepEqual(ids(true, true, true), ['pmc', 'shared', 'unknown'])
  assert.deepEqual(ids(false, true, false), ['scav', 'unknown'])
  assert.deepEqual(ids(false, false, false), [])
})
