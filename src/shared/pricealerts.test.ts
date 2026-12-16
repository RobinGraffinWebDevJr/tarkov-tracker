import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BASELINE_WINDOW_MS,
  currentPrice,
  evaluateAlerts,
  isValidAlert,
  pushPrice,
  type PriceAlert
} from './pricealerts.ts'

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

test('pushPrice : ne garde que les candidats au plus haut, hors fenêtre exclus', () => {
  let h = pushPrice([], 100, 0)
  h = pushPrice(h, 80, 10)
  assert.deepEqual(h, [
    { t: 0, p: 100 },
    { t: 10, p: 80 }
  ])
  h = pushPrice(h, 120, 20)
  assert.deepEqual(h, [{ t: 20, p: 120 }], 'les points plus bas sont dépassés')
  h = pushPrice(h, 90, 20 + BASELINE_WINDOW_MS)
  assert.deepEqual(h, [{ t: 20 + BASELINE_WINDOW_MS, p: 90 }], 'le 120 est sorti des 7 jours')
})

test('baisse en % : le plus haut ancien de plus de 7 jours n’est plus la référence', () => {
  const day = 24 * 60 * 60 * 1000
  let r = evaluateAlerts([alert({ dropPercent: 10 })], () => 200, 0)
  r = evaluateAlerts(r.alerts, () => 150, 1 * day)
  assert.equal(r.hits.length, 1, '25 % sous le 200 de la veille, encore dans la fenêtre')
  // alerte neuve : le plus haut quitte la fenêtre, la référence redescend
  r = evaluateAlerts([alert({ dropPercent: 10 })], () => 200, 0)
  r = evaluateAlerts(r.alerts, () => 195, 3 * day)
  r = evaluateAlerts(r.alerts, () => 190, 8 * day)
  assert.equal(r.alerts[0].baseline, 195, 'le 200 de J0 est sorti, le 195 de J3 reste')
  assert.equal(r.hits.length, 0)
  r = evaluateAlerts(r.alerts, () => 170, 8 * day + 1)
  assert.equal(r.hits.length, 1)
  assert.match(r.hits[0].message, /13 %/)
})

test('alerte enregistrée sans historique : amorcée avec sa référence', () => {
  const old = alert({ dropPercent: 10, baseline: 200 })
  const r = evaluateAlerts([old], () => 150, 5)
  assert.equal(r.hits.length, 1)
  assert.equal(r.alerts[0].history?.length, 1)
})

test('historique abîmé (non tableau, points invalides) : ignoré sans planter', () => {
  const now = 1_000_000
  const bad = alert({ dropPercent: 20, history: 'nimporte quoi' as never })
  assert.doesNotThrow(() => evaluateAlerts([bad], () => 50, now))
  const half = alert({
    dropPercent: 20,
    history: [
      { t: now - 10, p: 100 },
      { t: NaN, p: 5 },
      { t: now - 5, p: 'x' as never }
    ]
  })
  const r = evaluateAlerts([half], () => 70, now)
  assert.equal(r.hits.length, 1, 'le point valide (100) sert de référence')
})
