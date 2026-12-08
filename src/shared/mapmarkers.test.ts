import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keyMarkers, lootMarkers } from './mapmarkers.ts'
import type { MapKey, MapLootItem } from './types.ts'

const key = (id: string, marked: boolean): MapKey => ({
  id,
  name: `Clé ${id}`,
  shortName: id,
  iconLink: null,
  marked,
  uses: null,
  price: null,
  offers: null,
  rarity: 'rare',
  doors: [
    { x: 1, y: 0, z: 2, type: 'door' },
    { x: 3, y: 0, z: 4, type: 'container' }
  ],
  loot: { spots: 0, items: [], containers: [] }
})

test('keyMarkers : seulement les portes de la clé choisie', () => {
  const keys = [key('a', true), key('b', false)]
  assert.deepEqual(keyMarkers(keys, undefined), [])
  assert.deepEqual(keyMarkers(keys, 'inconnue'), [])
  const m = keyMarkers(keys, 'a')
  assert.equal(m.length, 2)
  assert.deepEqual(
    m.map((x) => x.cls),
    ['key marked', 'key marked']
  )
  assert.equal(m[0].group, 'key:a')
  assert.match(m[0].detail ?? '', /porte/)
  assert.match(m[1].detail ?? '', /conteneur/)
  assert.equal(keyMarkers(keys, 'b')[0].cls, 'key')
})

test('lootMarkers : points libres et points derrière une clé distingués', () => {
  const keys = [key('k1', true)]
  const item: MapLootItem = {
    id: 'gpu',
    name: 'Carte graphique',
    shortName: 'GPU',
    iconLink: null,
    price: 1,
    markedOnly: false,
    spots: [
      { x: 0, y: 0, z: 0 },
      { x: 5, y: 0, z: 5, keys: ['k1'] }
    ]
  }
  assert.deepEqual(lootMarkers([item], undefined, keys), [])
  assert.deepEqual(lootMarkers([item], 'autre', keys), [])
  const m = lootMarkers([item], 'gpu', keys)
  assert.deepEqual(
    m.map((x) => x.cls),
    ['loot', 'loot locked']
  )
  assert.match(m[0].detail ?? '', /sans clé/)
  assert.match(m[1].detail ?? '', /Clé k1/)
  assert.equal(new Set(m.map((x) => x.id)).size, 2)
  // chaque point se sélectionne seul (pas de groupe) et n'affiche son libellé que sélectionné
  assert.ok(m.every((x) => x.group === undefined && x.quiet === true))
})
