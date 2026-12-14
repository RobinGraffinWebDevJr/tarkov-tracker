import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ALT_VIEWS,
  DETAIL_TILES,
  KNOWN_DEVIATIONS,
  TILES,
  VIEWS,
  compareViews,
  detailView,
  type UpstreamMap
} from './mapviews.ts'

const live = (key: string, extra: object): UpstreamMap => ({
  normalizedName: key,
  maps: [{ key, projection: 'interactive', ...extra }]
})
const customs = VIEWS.customs
if (!('svgPath' in customs)) throw new Error('customs doit être une carte SVG')
const matching = live('customs', {
  coordinateRotation: customs.rotation,
  bounds: customs.bounds,
  svgPath: `https://assets.tarkov.dev/maps/svg/${customs.svgPath.split('/').pop()}`,
  svgLayer: customs.layer
})

test('compareViews : pose identique → aucun écart', () => {
  assert.deepEqual(compareViews(VIEWS, ALT_VIEWS, [matching]), [])
})

test('compareViews : rotation, bounds et calque modifiés en amont sont signalés', () => {
  const changed = live('customs', {
    ...matching.maps![0],
    coordinateRotation: 90,
    bounds: [
      [1, 2],
      [3, 4]
    ],
    svgLayer: 'Autre'
  })
  assert.deepEqual(
    compareViews(VIEWS, ALT_VIEWS, [changed]).map((d) => d.field),
    ['rotation', 'bounds', 'svgLayer']
  )
})

test('compareViews : une carte publiée inconnue est « absente », sauf variante ou ignorée', () => {
  const novel = live('nouvelle-carte', {})
  assert.deepEqual(
    compareViews(VIEWS, ALT_VIEWS, [novel]).map((d) => [d.map, d.field]),
    [['nouvelle-carte', 'absente']]
  )
  assert.deepEqual(compareViews(VIEWS, ALT_VIEWS, [live('night-factory', {})]), [])
  assert.deepEqual(compareViews(VIEWS, ALT_VIEWS, [novel], ['nouvelle-carte']), [])
})

test('compareViews : les écarts voulus (Brise-glace) ne sont pas signalés', () => {
  const ice = VIEWS.icebreaker
  assert.ok('tiles' in ice)
  const upstream = live('icebreaker', {
    coordinateRotation: ice.rotation,
    transform: [2, 125, 3.5, 91],
    tileSize: ice.tiles.tileSize,
    bounds: [
      [77, -64.5],
      [-65.5, 67.4]
    ]
  })
  assert.deepEqual(compareViews(VIEWS, ALT_VIEWS, [upstream]), [])
  assert.ok(KNOWN_DEVIATIONS['icebreaker.transform'])
})

test('compareViews : entrée sans version interactive ignorée', () => {
  assert.deepEqual(
    compareViews(VIEWS, ALT_VIEWS, [{ normalizedName: 'customs', maps: [{ projection: '2D' }] }]),
    []
  )
})

test('tables de cartes : variantes pointant vers une carte existante', () => {
  for (const [alt, target] of Object.entries(ALT_VIEWS)) assert.ok(VIEWS[target], alt)
})

test('compareViews : carte 2D seule ignorée ; champ absent en amont (tileSize) non comparé', () => {
  assert.deepEqual(
    compareViews(VIEWS, ALT_VIEWS, [
      { normalizedName: 'openworld', maps: [{ key: 'openworld-2d', projection: '2D' }] }
    ]),
    []
  )
  const lab = VIEWS['the-labyrinth']
  assert.ok('tiles' in lab)
  const upstream = live('the-labyrinth', {
    coordinateRotation: lab.rotation,
    transform: lab.tiles.transform,
    bounds: lab.bounds
  })
  assert.deepEqual(compareViews(VIEWS, ALT_VIEWS, [upstream]), [])
})

test('vue détaillée : mêmes repères que le schéma, et un changement de tuiles en amont est signalé', () => {
  const view = detailView('customs', VIEWS.customs)!
  assert.deepEqual(view.bounds, VIEWS.customs.bounds)
  assert.equal(view.rotation, VIEWS.customs.rotation)
  // Échelles égales : le recadrage des tuiles et la projection des repères coïncident
  for (const d of Object.values(DETAIL_TILES)) assert.equal(d.transform[0], d.transform[2])
  assert.equal(detailView('streets-of-tarkov', VIEWS['streets-of-tarkov']), null)
  const moved: UpstreamMap = {
    normalizedName: 'customs',
    maps: [{ ...matching.maps![0], tilePath: `${TILES}/customs_0.17/main/{z}/{x}/{y}.png` }]
  }
  assert.deepEqual(
    compareViews(VIEWS, ALT_VIEWS, [moved]).map((d) => d.field),
    ['tilePath']
  )
})
