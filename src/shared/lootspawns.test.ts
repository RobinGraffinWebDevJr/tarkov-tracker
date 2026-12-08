import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildLootIndex, lootAccess, type LootItemInfo } from './lootspawns.ts'
import type { MapKey } from './types.ts'

const info = (id: string): LootItemInfo =>
  ({
    gpu: { name: 'Carte graphique', shortName: 'GPU', iconLink: null, price: 90000 },
    bolt: { name: 'Boulon', shortName: '', iconLink: null, price: 100 }
  })[id] ?? { name: '', shortName: '', iconLink: null, price: 0 }

const spawns = [
  { position: { x: 1.04, y: 2, z: 3 }, items: ['bolt', 'gpu', 'gpu'] },
  { position: { x: 10, y: 0, z: 0 }, items: ['gpu', 'inconnu'] },
  { position: { x: 999, y: 0, z: 0 }, items: ['gpu'] }
]

test('buildLootIndex : points par objet, précieux d’abord, inconnus ignorés', () => {
  const idx = buildLootIndex(spawns, info, (p) => p.x < 500)
  assert.deepEqual(
    idx.map((i) => [i.name, i.spots.length]),
    [
      ['Carte graphique', 2],
      ['Boulon', 1]
    ]
  )
  assert.deepEqual(idx[0].spots[0], { x: 1, y: 2, z: 3 })
  assert.equal(idx[1].shortName, 'Boulon')
})

test('buildLootIndex + lootAccess : points derrière une porte à clé et clés concernées', () => {
  const locks = [{ key: 'kM', position: { x: 11, y: 0, z: 0 } }]
  const idx = buildLootIndex(spawns, info, (p) => p.x < 500, locks)
  const keys = [{ id: 'kM', name: 'Clé marquée A', marked: true, price: 1 }] as MapKey[]
  const gpu = idx.find((i) => i.name === 'Carte graphique')!
  assert.deepEqual(lootAccess(gpu, keys), { free: 1, locked: 1, marked: 1, keys })
  const bolt = idx.find((i) => i.name === 'Boulon')!
  assert.deepEqual(lootAccess(bolt, keys), { free: 1, locked: 0, marked: 0, keys: [] })
})
