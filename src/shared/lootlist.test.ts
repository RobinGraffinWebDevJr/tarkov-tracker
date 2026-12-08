import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  accessTag,
  accessText,
  filterItems,
  filterKeys,
  groupItems,
  groupKeys
} from './lootlist.ts'
import type { LootAccess } from './lootspawns.ts'
import type { MapInfo, MapKey, MapLootItem } from './types.ts'

const key = (id: string, name: string, marked: boolean, price: number | null): MapKey => ({
  id,
  name,
  shortName: name,
  iconLink: null,
  marked,
  uses: null,
  price,
  offers: null,
  rarity: 'rare',
  doors: [],
  loot: { spots: 0, items: [], containers: [] }
})
const item = (id: string, name: string, price: number, keys?: string[]): MapLootItem => ({
  id,
  name,
  shortName: name,
  iconLink: null,
  price,
  markedOnly: false,
  spots: [{ x: 0, y: 0, z: 0, ...(keys ? { keys } : {}) }]
})
const map = (id: string, keys: MapKey[], loot: MapLootItem[]): MapInfo =>
  ({ id, normalizedName: id, name: id.toUpperCase(), keys, loot }) as unknown as MapInfo

const kM = key('kM', 'Clé marquée A', true, 2_000_000)
const kC = key('kC', 'Clé chère', false, 900_000)
const kP = key('kP', 'Clé à bas prix', false, 10_000)
const maps = [
  map(
    'customs',
    [kP, kM],
    [item('gpu', 'Carte graphique', 90_000, ['kM']), item('bolt', 'Boulon', 100)]
  ),
  map('reserve', [kC, kM], [item('gpu', 'Carte graphique', 90_000)])
]

test('groupKeys : une clé par id avec ses cartes, marquées puis par prix décroissant', () => {
  const g = groupKeys(maps)
  assert.deepEqual(
    g.map((e) => e.key.id),
    ['kM', 'kC', 'kP']
  )
  assert.deepEqual(
    g[0].maps.map((m) => m.map.id),
    ['customs', 'reserve']
  )
})

test('filterKeys : marquées seulement, carte, recherche sans accent ni majuscule', () => {
  const g = groupKeys(maps)
  const f = (view: 'marked' | 'all', mapId = '', search = ''): string[] =>
    filterKeys(g, { view, mapId, search }).map((e) => e.key.id)
  assert.deepEqual(f('marked'), ['kM'])
  assert.deepEqual(f('all'), ['kM', 'kC', 'kP'])
  assert.deepEqual(f('all', 'reserve'), ['kM', 'kC'])
  assert.deepEqual(f('all', '', 'CHERE'), ['kC'])
  assert.deepEqual(f('all', '', 'marquee'), ['kM'])
  assert.deepEqual(f('marked', 'reserve', 'bas'), [])
})

test('groupItems : un objet par id, points cumulés, plus précieux d’abord', () => {
  const g = groupItems(maps)
  assert.deepEqual(
    g.map((e) => [e.item.id, e.maps.length, e.spots]),
    [
      ['gpu', 2, 2],
      ['bolt', 1, 1]
    ]
  )
  // accès calculé par carte : derrière la clé marquée sur Douanes, libre sur Réserve
  assert.deepEqual(
    g[0].maps.map((m) => [m.access.locked, m.access.free]),
    [
      [1, 0],
      [0, 1]
    ]
  )
})

test('filterItems : sans recherche les plus précieux, avec recherche le nom (sans accent)', () => {
  const g = groupItems(maps)
  assert.deepEqual(
    filterItems(g, '', { top: 1, results: 5 }).map((e) => e.item.id),
    ['gpu']
  )
  assert.deepEqual(
    filterItems(g, 'CARTE').map((e) => e.item.id),
    ['gpu']
  )
  assert.deepEqual(filterItems(g, 'zzz'), [])
  assert.equal(filterItems(g, 'e', { top: 1, results: 1 }).length, 1)
})

const acc = (free: number, locked: number, marked: number, keys: MapKey[] = []): LootAccess => ({
  free,
  locked,
  marked,
  keys
})

test('accessTag : sans clé, clé nécessaire, clé marquée, mixte, markedOnly', () => {
  const it = item('x', 'X', 1)
  assert.equal(accessTag({ item: it, access: [acc(3, 0, 0)] }), 'Sans clé')
  assert.equal(accessTag({ item: it, access: [acc(0, 2, 0)] }), 'Clé nécessaire')
  assert.equal(accessTag({ item: it, access: [acc(0, 2, 2)] }), 'Clé marquée nécessaire')
  assert.equal(accessTag({ item: it, access: [acc(1, 0, 0), acc(0, 1, 0)] }), 'Avec ou sans clé')
  assert.equal(
    accessTag({ item: { ...it, markedOnly: true }, access: [acc(3, 0, 0)] }),
    'Uniquement en pièce à clé marquée'
  )
})

test('accessText : accès libre, toujours verrouillé, mixte, clé marquée signalée', () => {
  assert.match(accessText(acc(2, 0, 0)), /aucune clé nécessaire/)
  assert.match(accessText(acc(0, 2, 2, [kM])), /Toujours derrière.*Clé marquée A \(clé marquée\)/)
  const mixed = accessText(acc(1, 2, 0, [kC]))
  assert.match(mixed, /1 point\(s\) en accès libre, 2 derrière/)
  assert.ok(!mixed.includes('(clé marquée)'))
})
