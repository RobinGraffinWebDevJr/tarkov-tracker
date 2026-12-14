import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  floorAt,
  floorStyle,
  floorsByMap,
  layerOf,
  levelAt,
  levelNames,
  parseFloors,
  type UpstreamFloor,
  type UpstreamGroup
} from './floors.ts'

const layers: UpstreamFloor[] = [
  {
    name: '2nd Floor',
    svgLayer: 'Second_Floor',
    extents: [{ height: [3, 6], bounds: [[[10, 10], [0, 0], 'dortoirs']] }]
  },
  { name: '4th Floor', extents: [{ height: [9, 20] }] },
  { name: 'Underground', svgLayer: 'Underground_Level', extents: [{ height: [-1000, -1] }] }
]

test('parseFloors : plan SVG, les étages sans calque sont ignorés, noms en français', () => {
  assert.deepEqual(
    parseFloors(layers, null).map((f) => [f.name, f.layer, f.level]),
    [
      ['2e niveau', 'Second_Floor', null],
      ['Sous-sol', 'Underground_Level', null]
    ]
  )
})

test('parseFloors : tuiles, rattachées à nos niveaux par leur chemin', () => {
  const tiles: UpstreamFloor[] = [
    {
      name: 'Second Level',
      tilePath: 'https://x/maps/labs_v4/2nd/{z}/{x}/{y}.png',
      extents: [{ height: [3, 10000] }]
    },
    {
      name: 'Inconnu',
      tilePath: 'https://x/maps/autre/{z}/{x}/{y}.png',
      extents: [{ height: [0, 1] }]
    }
  ]
  const floors = parseFloors(tiles, ['labs_v4/1st', 'labs_v4/2nd'])
  assert.equal(floors.length, 1)
  assert.equal(floors[0].level, 1)
  assert.equal(levelAt(floors, 0, 5, 0), 1)
})

test('floorAt : hauteur et rectangle du bâtiment', () => {
  const f = parseFloors(layers, null)
  assert.equal(floorAt(f, 5, 4, 5)?.layer, 'Second_Floor')
  // Même hauteur hors du bâtiment : rez-de-chaussée
  assert.equal(floorAt(f, 50, 4, 5), null)
  assert.equal(floorAt(f, 50, -3, 5)?.layer, 'Underground_Level')
})

test('floorAt : bornes, basse comprise et haute exclue', () => {
  const f = parseFloors(layers, null)
  assert.ok(floorAt(f, 5, 3, 5))
  assert.equal(floorAt(f, 5, 6, 5), null)
})

test('levelNames et levelAt : le rez-de-chaussée est le niveau 0', () => {
  const f = parseFloors(layers, null)
  assert.deepEqual(levelNames(undefined, f), ['Rez-de-chaussée', '2e niveau', 'Sous-sol'])
  assert.deepEqual(levelNames(undefined, []), [])
  assert.deepEqual(levelNames(['A', 'B'], f), ['A', 'B'])
  assert.equal(levelAt(f, 5, 1, 5), 0)
  assert.equal(levelAt(f, 5, -3, 5), 2)
})

test('parseFloors : données inattendues sans erreur', () => {
  assert.deepEqual(
    parseFloors([{ name: 'x', svgLayer: 'A', extents: [{ bounds: ['?'] }] }, {}], null),
    []
  )
  // Rectangles illisibles : la tranche ne doit pas s'appliquer à toute la carte
  assert.deepEqual(
    parseFloors([{ svgLayer: 'A', extents: [{ height: [0, 1], bounds: [['?']] }] }], null),
    []
  )
})

test('floorsByMap : seules les cartes affichées, et leur vue interactive', () => {
  const group = (normalizedName: string, projection = 'interactive'): UpstreamGroup => ({
    normalizedName,
    maps: [{ projection, layers }]
  })
  const out = floorsByMap(
    [group('customs'), group('inconnue'), group('woods', '2D'), { normalizedName: 'vide' }],
    (name) => (name === 'inconnue' ? undefined : null)
  )
  assert.deepEqual([...out.keys()], ['customs'])
  assert.equal(out.get('customs')!.length, 2)
})

test('layerOf : niveau du menu → calque du plan', () => {
  const f = parseFloors(layers, null)
  assert.equal(layerOf(undefined, f, 0), null)
  assert.equal(layerOf(undefined, f, 1), 'Second_Floor')
  assert.equal(layerOf(undefined, f, 9), null)
  // Carte en tuiles : chaque niveau a sa propre image
  assert.equal(layerOf(['A', 'B'], f, 1), null)
})

test('floorStyle : étage par-dessus le rez-de-chaussée, sinon le sol seul', () => {
  assert.match(floorStyle('Ground', 'Second_Floor'), /:not\(#Second_Floor\).*opacity/)
  for (const bad of [null, 'Ground', 'x){}</style><script>', ''])
    assert.equal(floorStyle('Ground', bad), '<style>svg > g:not(#Ground) { display: none }</style>')
})
