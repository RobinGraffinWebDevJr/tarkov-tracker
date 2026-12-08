import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PLACES, PRECISION_LABEL, type PlacePrecision } from './story/places.ts'

test('PRECISION_LABEL : un libellé pour chaque niveau de précision utilisé', () => {
  const used = new Set<PlacePrecision>(Object.values(PLACES).map((p) => p.precision))
  for (const p of used) assert.ok(PRECISION_LABEL[p], `libellé manquant pour ${p}`)
  assert.equal(PRECISION_LABEL.approx, 'approximatif')
})

test('lieux approximatifs : source qui l’annonce comme estimation, jamais présentés comme exacts', () => {
  const approx = Object.entries(PLACES).filter(([, p]) => p.precision === 'approx')
  assert.ok(approx.length >= 2) // Gnezdo, Ryabina
  for (const [k, p] of approx) {
    assert.match(p.source, /^Estimation/, `${k} : la source doit dire que c'est une estimation`)
    assert.ok(p.label.length > 0, k)
  }
})

test('lieux : coordonnées finies et libellé non vide', () => {
  for (const [k, p] of Object.entries(PLACES)) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z), `${k} : coordonnées invalides`)
    assert.ok(p.label.trim().length > 0 && p.source.trim().length > 0, k)
  }
})
