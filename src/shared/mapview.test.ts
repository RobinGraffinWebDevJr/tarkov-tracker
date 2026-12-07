import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aspectRatio, gameToTile, isOnMap, project, tileToGame, unproject } from './mapview.ts'
import type { MapView } from './types.ts'

// Valeurs réelles de src/main/maps.ts (Douanes : rotation 180, Usine : rotation 90)
const customs: MapView = {
  rotation: 180,
  bounds: [
    [698, -307],
    [-372, 237]
  ]
}
const factory: MapView = {
  rotation: 90,
  bounds: [
    [77, -64.5],
    [-65.5, 67.4]
  ]
}

const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-3, `${a} ≉ ${b}`)

test('les coins de bounds tombent sur les coins de l’image (rotation 180)', () => {
  const tl = project(customs, 698, -307)
  near(tl.u, 0)
  near(tl.v, 0)
  const br = project(customs, -372, 237)
  near(br.u, 1)
  near(br.v, 1)
  const c = project(customs, (698 - 372) / 2, (-307 + 237) / 2)
  near(c.u, 0.5)
  near(c.v, 0.5)
})

test('un extract réel de Douanes (ancienne station-service) tombe au bon endroit', () => {
  // Position tarkov.dev ; place vérifiée à l'œil sur la carte dans l'app
  const p = project(customs, 310.71, -174.95)
  near(p.u, 0.3622)
  near(p.v, 0.2427)
})

test('rotation 90 : les axes sont échangés', () => {
  // Rotation 90 : (x, z) devient (-z, x). Un grand x monte vers le haut, un grand z part à gauche
  const a = project(factory, 77, 0)
  const b = project(factory, -65.5, 0)
  near(a.v, 0)
  near(b.v, 1)
  const c = project(factory, 0, -64.5)
  const d = project(factory, 0, 67.4)
  near(c.u, 1)
  near(d.u, 0)
})

test('aspectRatio : largeur / hauteur après rotation', () => {
  near(aspectRatio(customs), 1070 / 544)
  near(aspectRatio(factory), 131.9 / 142.5)
})

test('unproject retrouve le point projeté (rotations 180 et 90)', () => {
  for (const view of [customs, factory])
    for (const [x, z] of [
      [0, 0],
      [120.5, -80.25],
      [-50, 33]
    ]) {
      const { u, v } = project(view, x, z)
      const back = unproject(view, u, v)
      assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.z - z) < 1e-9, `${x},${z}`)
    }
})

// Douanes a aussi un transform de tuiles chez tarkov.dev : ses bounds SVG doivent y faire 256 px de
// large, et projeter un point avec les bounds ou avec les tuiles doit donner la même position.
const customsTiles = {
  transform: [0.239, 168.65, 0.239, 136.35] as [number, number, number, number],
  rotation: 180,
  tileSize: 256
}

test('tuiles : les bounds SVG de Douanes couvrent la largeur du carré de tuiles', () => {
  const a = gameToTile(customsTiles, 698, -307)
  const b = gameToTile(customsTiles, -372, 237)
  assert.ok(Math.abs(Math.abs(b.px - a.px) - 255.7) < 0.5)
  // haut de l'image (v = 0) : z' maximal, donc py minimal
  const top = project(customs, 0, -307)
  assert.ok(top.v < 0.01)
  assert.ok(gameToTile(customsTiles, 0, -307).py < gameToTile(customsTiles, 0, 237).py)
})

test('tuiles : même position relative qu’avec la projection par bounds', () => {
  const a = gameToTile(customsTiles, 698, -307)
  const b = gameToTile(customsTiles, -372, 237)
  for (const [x, z] of [
    [100, 50],
    [-200, 120],
    [400, -250]
  ]) {
    const { u, v } = project(customs, x, z)
    const t = gameToTile(customsTiles, x, z)
    const tu = (t.px - Math.min(a.px, b.px)) / Math.abs(b.px - a.px)
    const tv = (t.py - Math.min(a.py, b.py)) / Math.abs(b.py - a.py)
    assert.ok(Math.abs(u - tu) < 1e-9 && Math.abs(v - tv) < 1e-9, `${x},${z}`)
  }
})

test('tileToGame inverse gameToTile (rotation 270)', () => {
  const lab = {
    transform: [0.575, 281.2, 0.575, 193.7] as [number, number, number, number],
    rotation: 270,
    tileSize: 175
  }
  const { px, py } = gameToTile(lab, -150, -300)
  const back = tileToGame(lab, px, py)
  assert.ok(Math.abs(back.x + 150) < 1e-9 && Math.abs(back.z + 300) < 1e-9)
})

test('isOnMap : extracts d’une autre map écartés (Point zéro, données tarkov.dev)', () => {
  const groundZero: MapView = {
    rotation: 180,
    bounds: [
      [249, -124],
      [-99, 364]
    ]
  }
  // Vrais extracts de Point zéro
  assert.ok(isOnMap(groundZero, 190.8, 133.39), 'Bureau de vente Tartowers')
  assert.ok(isOnMap(groundZero, -16.12, 335.06), 'Escaliers du souterrain Nakatani')
  assert.ok(
    isOnMap(groundZero, -113.71, 65.63),
    'Sous-sol Pinewood, juste au bord : gardé grâce à la marge'
  )
  // Rattachés à tort par tarkov.dev, loin hors de la carte
  assert.ok(!isOnMap(groundZero, -527.87, 288.23), 'Barrage ONU')
  assert.ok(!isOnMap(groundZero, 220.43, -705.8), 'Bunker scav')
  assert.ok(isOnMap(null, 1e6, 1e6), 'sans carte connue, rien n’est écarté')
})

test('isOnMap : bord de la marge et carte tournée', () => {
  const square: MapView = {
    rotation: 0,
    bounds: [
      [0, 0],
      [100, 100]
    ]
  }
  assert.ok(isOnMap(square, -10, 50), 'pile sur la marge de 10 %')
  assert.ok(!isOnMap(square, -10.5, 50), 'juste au-delà')
  assert.ok(isOnMap(square, 110, 110))
  assert.ok(!isOnMap(square, 50, 111))
  assert.ok(isOnMap(square, -5, 50, 0.05))
  assert.ok(!isOnMap(square, -5, 50, 0))
  // Carte tournée d'un quart de tour : mêmes limites, autre orientation
  const turned: MapView = { ...square, rotation: 90 }
  assert.ok(isOnMap(turned, 50, 50))
  assert.ok(isOnMap(turned, 100, 0))
  assert.ok(!isOnMap(turned, 50, 150))
})
