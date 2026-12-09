import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STATION_HUES, stationColor, stationHue, stationTint } from './colors.ts'

test('stationHue : stable pour un même identifiant', () => {
  assert.equal(stationHue('5d484fc0654e76006657e0ab'), stationHue('5d484fc0654e76006657e0ab'))
  assert.equal(stationColor('abc'), stationColor('abc'))
})

test('stationHue : toujours une teinte de la palette, même pour une chaîne vide ou exotique', () => {
  for (const id of ['', 'a', 'Établi', '🔥', 'x'.repeat(500)])
    assert.ok((STATION_HUES as readonly number[]).includes(stationHue(id)), id)
})

test('stationHue : des identifiants différents donnent des couleurs variées', () => {
  const ids = Array.from({ length: 24 }, (_, i) => `station-${i}`)
  const hues = new Set(ids.map(stationHue))
  assert.ok(hues.size >= 8, `seulement ${hues.size} teintes pour 24 zones`)
})

test('la palette : teintes valides, uniques, et assez espacées', () => {
  assert.equal(new Set(STATION_HUES).size, STATION_HUES.length)
  const sorted = [...STATION_HUES].sort((a, b) => a - b)
  for (const h of sorted) assert.ok(h >= 0 && h < 360)
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 15)
})

test('stationColor / stationTint : format CSS hsl, teinte identique, tuile plus sombre', () => {
  const c = stationColor('z')
  const t = stationTint('z')
  assert.match(c, /^hsl\(\d+ 70% 66%\)$/)
  assert.match(t, /^hsl\(\d+ 45% 22%\)$/)
  assert.equal(c.match(/\d+/)![0], t.match(/\d+/)![0])
})
