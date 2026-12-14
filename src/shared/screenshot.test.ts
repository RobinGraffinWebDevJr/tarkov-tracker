import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseScreenshotName, screenAngle } from './screenshot.ts'
import type { MapView } from './types'

const name = (quat: string, rest = ' (0)'): string =>
  `2026-12-14[18-30]_-172.02, -0.16, 190.20_${quat}${rest}.png`
const h = Math.SQRT1_2.toFixed(5)

test('parseScreenshotName : position et regard vers +z (aucune rotation)', () => {
  assert.deepEqual(parseScreenshotName(name('0.00000, 0.00000, 0.00000, 1.00000'), 5), {
    x: -172.02,
    y: -0.16,
    z: 190.2,
    heading: { x: 0, z: 1 },
    at: 5
  })
})

test('parseScreenshotName : un quart de tour autour de la verticale regarde vers +x', () => {
  const p = parseScreenshotName(name(`0.00000, ${h}, 0.00000, ${h}`), 0)!
  assert.ok(Math.abs(p.heading!.x - 1) < 1e-4 && Math.abs(p.heading!.z) < 1e-4)
})

test('parseScreenshotName : suite du nom variable, avec ou sans soulignement', () => {
  const q = '0.00000, 0.00000, 0.00000, 1.00000'
  assert.ok(parseScreenshotName(name(q, '_14.20 (3)'), 0))
  assert.ok(parseScreenshotName(name(q).replace(']_', ']'), 0))
})

test('parseScreenshotName : regard à la verticale, sans direction', () => {
  assert.equal(parseScreenshotName(name(`${h}, 0.00000, 0.00000, ${h}`), 0)!.heading, null)
})

test('parseScreenshotName : une capture de menu ou un autre fichier ne donne rien', () => {
  for (const n of [
    '2026-12-14[18-30] (0).png',
    'vacances.png',
    name('0.00000, 0.00000, 0.00000, 1.00000').replace('.png', '.jpg'),
    name('5.00000, 0.00000, 0.00000, 1.00000')
  ])
    assert.equal(parseScreenshotName(n, 0), null, n)
})

test('screenAngle : suit la rotation de la carte', () => {
  const view = (rotation: number): MapView =>
    ({
      bounds: [
        [100, -100],
        [-100, 100]
      ],
      rotation
    }) as MapView
  const north = parseScreenshotName(name('0.00000, 0.00000, 0.00000, 1.00000'), 0)!
  assert.ok(Math.abs(screenAngle(view(0), north)!) < 1e-6)
  assert.ok(Math.abs(Math.abs(screenAngle(view(180), north)!) - 180) < 1e-6)
  assert.equal(screenAngle(view(0), { ...north, heading: null }), null)
})
