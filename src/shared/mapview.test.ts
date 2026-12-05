import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aspectRatio, project } from './mapview.ts'
import type { MapView } from './types.ts'

// Valeurs réelles de src/main/maps.ts (Douanes : rotation 180, Usine : rotation 90)
const customs: MapView = {
  svgPath: '',
  layer: 'Ground_Level',
  rotation: 180,
  bounds: [
    [698, -307],
    [-372, 237]
  ]
}
const factory: MapView = {
  svgPath: '',
  layer: 'Ground_Floor',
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
