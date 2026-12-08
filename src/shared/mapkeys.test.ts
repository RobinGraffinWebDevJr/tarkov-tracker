import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildMapKeys, keyRarity, type RawKeyItem, type RawKeyMap } from './mapkeys.ts'

const NAMES: Record<string, string> = {
  kM: 'Clé marquée A',
  kN: 'Clé B',
  gpu: 'Carte graphique',
  bolt: 'Boulon',
  bag: 'Sac de sport'
}
const names = {
  item: (id: string) => NAMES[id] ?? '',
  shortName: (id: string) => NAMES[id] ?? '',
  price: (id: string) => ({ gpu: 90000, bolt: 100 })[id] ?? 0,
  container: (id: string) => NAMES[id] ?? ''
}
const keyItems = new Map<string, RawKeyItem>([
  [
    'kM',
    { id: 'kM', normalizedName: 'marked-key-a', basePrice: 1_000_000, types: ['keys', 'noFlea'] }
  ],
  [
    'kN',
    { id: 'kN', normalizedName: 'key-b', basePrice: 50_000, avg24hPrice: 80_000, lastOfferCount: 9 }
  ]
])
const map: RawKeyMap = {
  locks: [
    { key: 'kN', lockType: 'door', position: { x: 0, y: 0, z: 0 } },
    { key: 'kM', lockType: 'door', position: { x: 100, y: 5, z: 100 } },
    { key: 'kM', lockType: 'container', position: { x: 102, y: 5, z: 100 } },
    { key: 'inconnue', lockType: 'door', position: { x: 0, y: 0, z: 0 } }
  ],
  lootLoose: [
    { position: { x: 101, y: 6, z: 101 }, items: ['gpu', 'bolt', 'gpu'] },
    { position: { x: 103, y: 5, z: 98 }, items: ['bolt'] },
    { position: { x: 101, y: 12, z: 101 }, items: ['gpu'] }, // autre étage : écarté
    { position: { x: 160, y: 5, z: 100 }, items: ['gpu'] } // trop loin : écarté
  ],
  lootContainers: [
    { lootContainer: 'bag', position: { x: 104, y: 5, z: 100 } },
    { lootContainer: 'bag', position: { x: 300, y: 5, z: 100 } }
  ]
}

test('buildMapKeys : clés marquées d’abord, portes, loot proche trié par valeur', () => {
  const keys = buildMapKeys(map, keyItems, names)
  assert.deepEqual(
    keys.map((k) => [k.id, k.marked, k.doors.length]),
    [
      ['kM', true, 2],
      ['kN', false, 1]
    ]
  )
  const m = keys[0]
  assert.equal(m.loot.spots, 2)
  assert.deepEqual(
    m.loot.items.map((i) => [i.name, i.spots]),
    [
      ['Carte graphique', 1],
      ['Boulon', 2]
    ]
  )
  assert.deepEqual(m.loot.containers, [{ name: 'Sac de sport', count: 1 }])
  assert.equal(keys[1].price, 80_000)
  assert.equal(keys[0].price, null) // pas de prix moyen : on n'invente pas le prix de base
})

test('buildMapKeys : une porte hors de la carte est ignorée', () => {
  const keys = buildMapKeys(map, keyItems, names, (p) => p.x < 50)
  assert.deepEqual(
    keys.map((k) => k.id),
    ['kN']
  )
})

test('keyRarity : d’après les offres du marché', () => {
  assert.equal(keyRarity(0, false), 'tres-rare')
  assert.equal(keyRarity(20, true), 'tres-rare')
  assert.equal(keyRarity(2, false), 'rare')
  assert.equal(keyRarity(9, false), 'peu-courante')
  assert.equal(keyRarity(40, false), 'courante')
  assert.equal(keyRarity(40, false, true), 'tres-rare') // clé marquée : très rare malgré les offres
})
