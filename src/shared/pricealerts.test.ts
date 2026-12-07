import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentPrice, evaluateAlerts, isValidAlert, type PriceAlert } from './pricealerts.ts'

const alert = (p: Partial<PriceAlert> = {}): PriceAlert => ({
  id: 'a1',
  itemId: 'gpu',
  name: 'Carte graphique',
  target: null,
  dropPercent: null,
  baseline: null,
  fired: false,
  lastPrice: null,
  firedAt: null,
  ...p
})

test('currentPrice : offre du moment, sinon plus bas 24 h, sinon moyenne, sinon rien', () => {
  assert.equal(currentPrice({ lastLowPrice: 10, low24hPrice: 8, avg24hPrice: 20 }), 10)
  assert.equal(currentPrice({ lastLowPrice: null, low24hPrice: 8, avg24hPrice: 20 }), 8)
  assert.equal(currentPrice({ avg24hPrice: 20 }), 20)
  assert.equal(currentPrice({}), null)
})

test('isValidAlert : un prix visé ou une baisse entre 0 et 100 %', () => {
  assert.equal(isValidAlert({ target: 100, dropPercent: null }), true)
  assert.equal(isValidAlert({ target: null, dropPercent: 10 }), true)
  assert.equal(isValidAlert({ target: null, dropPercent: null }), false)
  assert.equal(isValidAlert({ target: 0, dropPercent: 0 }), false)
  assert.equal(isValidAlert({ target: null, dropPercent: 100 }), false)
})

test('prix visé : déclenchée une fois, réarmée quand le prix remonte', () => {
  let a = [alert({ target: 100_000 })]
  let r = evaluateAlerts(a, () => 120_000, 1)
  assert.equal(r.hits.length, 0)
  a = r.alerts
  r = evaluateAlerts(a, () => 95_000, 2)
  assert.equal(r.hits.length, 1)
  assert.equal(r.hits[0].reason, 'target')
  assert.match(r.hits[0].message, /Carte graphique/)
  assert.equal(r.alerts[0].fired, true)
  assert.equal(r.alerts[0].firedAt, 2)
  a = r.alerts
  r = evaluateAlerts(a, () => 90_000, 3)
  assert.equal(r.hits.length, 0, 'pas de nouvelle alerte tant que le prix reste sous la cible')
  a = r.alerts
  r = evaluateAlerts(a, () => 130_000, 4)
  assert.equal(r.alerts[0].fired, false, 'réarmée')
  r = evaluateAlerts(r.alerts, () => 99_000, 5)
  assert.equal(r.hits.length, 1)
})

test('baisse en % : mesurée depuis le plus haut récent, qui suit les hausses', () => {
  let r = evaluateAlerts([alert({ dropPercent: 10 })], () => 100, 1)
  assert.equal(r.alerts[0].baseline, 100)
  r = evaluateAlerts(r.alerts, () => 120, 2)
  assert.equal(r.alerts[0].baseline, 120)
  r = evaluateAlerts(r.alerts, () => 110, 3)
  assert.equal(r.hits.length, 0, '8 % de baisse seulement')
  r = evaluateAlerts(r.alerts, () => 100, 4)
  assert.equal(r.hits.length, 1)
  assert.equal(r.hits[0].reason, 'drop')
  assert.match(r.hits[0].message, /17 %/)
  assert.equal(r.alerts[0].baseline, 100, 'nouvelle référence après l’alerte')
  r = evaluateAlerts(r.alerts, () => 95, 5)
  assert.equal(r.hits.length, 0, 'déjà alertée, pas de répétition')
})

test('prix visé prioritaire sur la baisse, prix inconnu sans effet', () => {
  const both = alert({ target: 100, dropPercent: 10, baseline: 200 })
  const r = evaluateAlerts([both], () => 90, 1)
  assert.equal(r.hits[0].reason, 'target')
  const unknown = alert({ target: 100 })
  const same = evaluateAlerts([unknown], () => null, 1)
  assert.deepEqual(same.alerts, [unknown])
  assert.equal(same.hits.length, 0)
})

test('alerte sans condition valable : jamais déclenchée', () => {
  const r = evaluateAlerts([alert({ target: 0, dropPercent: 0 })], () => 5, 1)
  assert.equal(r.hits.length, 0)
})
