import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GAME_COLORS, GAME_COLOR_NAMES, stationColorName, stationColors } from './colors.ts'

test('stationColorName : stable pour un même identifiant', () => {
  assert.equal(
    stationColorName('5d484fc0654e76006657e0ab'),
    stationColorName('5d484fc0654e76006657e0ab')
  )
  assert.deepEqual(stationColors('abc'), stationColors('abc'))
})

test('stationColorName : toujours une couleur de la palette, même pour une chaîne exotique', () => {
  for (const id of ['', 'a', 'Établi', '🔥', 'x'.repeat(500)])
    assert.ok(GAME_COLOR_NAMES.includes(stationColorName(id)), id)
})

test('stationColorName : des identifiants différents donnent des couleurs variées', () => {
  const ids = Array.from({ length: 24 }, (_, i) => `station-${i}`)
  const used = new Set(ids.map(stationColorName))
  assert.ok(used.size >= 5, `seulement ${used.size} couleurs pour 24 zones`)
})

test('la palette : codes hex valides, fonds distincts, liseré plus clair que le fond', () => {
  const lum = (hex: string): number => {
    const n = parseInt(hex.slice(1), 16)
    return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11
  }
  const bgs = new Set<string>()
  for (const c of Object.values(GAME_COLORS)) {
    assert.match(c.bg, /^#[0-9a-f]{6}$/)
    assert.match(c.edge, /^#[0-9a-f]{6}$/)
    assert.ok(lum(c.edge) > lum(c.bg))
    assert.ok(lum(c.bg) < 110, 'fond assez sombre pour le glyphe blanc')
    bgs.add(c.bg)
  }
  assert.equal(bgs.size, GAME_COLOR_NAMES.length)
})
