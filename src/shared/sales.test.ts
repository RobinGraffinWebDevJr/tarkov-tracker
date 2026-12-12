import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advise, evaluateSales, isValidSale, parseHistory, weekStats, type Sale } from './sales.ts'

const NOW = 1_800_000_000_000
const DAY = 24 * 3600 * 1000
const raw = (daysAgo: number, priceMin: number, price = priceMin): object => ({
  timestamp: NOW - daysAgo * DAY,
  priceMin,
  price
})
const sale = (patch: Partial<Sale> = {}): Sale => ({
  id: 's1',
  itemId: 'gpu',
  name: 'Carte graphique',
  quantity: 15,
  target: 350_000,
  state: null,
  lastPrice: null,
  ...patch
})
const at = (price: number | null) => (): number | null => price

test('parseHistory : 7 jours seulement, triés, entrées illisibles écartées', () => {
  const p = parseHistory(
    [raw(1, 200), raw(8, 999), raw(3, 100, 120), { timestamp: NOW, priceMin: 0 }, null],
    NOW
  )
  assert.deepEqual(
    p.map((x) => [x.min, x.avg]),
    [
      [100, 120],
      [200, 200]
    ]
  )
  assert.deepEqual(parseHistory({ errors: [] }, NOW), [])
})

test('weekStats : bas, haut, médiane et tendance', () => {
  const p = parseHistory([raw(6, 300), raw(5, 320), raw(4, 310), raw(3, 5), raw(1, 200)], NOW)
  const s = weekStats(p)!
  assert.equal(s.low, 5)
  assert.equal(s.high, 320)
  assert.equal(s.median, 300)
  assert.equal(s.current, 200)
  assert.equal(s.trend, 'low')
  assert.equal(weekStats(p, 340)!.trend, 'high')
  assert.equal(weekStats(p, 305)!.trend, 'flat')
  assert.equal(weekStats([]), null)
})

test('evaluateSales : marché bas à la création, on attend sans notification', () => {
  const r = evaluateSales([sale()], at(200_000))
  assert.equal(r.sales[0].state, 'wait')
  assert.equal(r.sales[0].lastPrice, 200_000)
  assert.equal(r.hits.length, 0)
})

test('evaluateSales : le prix voulu est atteint, une seule notification « vends »', () => {
  const first = evaluateSales([sale({ state: 'wait' })], at(350_000))
  assert.equal(first.hits.length, 1)
  assert.match(first.hits[0].message, /^Vends : 15 × Carte graphique/)
  assert.equal(evaluateSales(first.sales, at(360_000)).hits.length, 0)
})

test('evaluateSales : petite baisse ignorée, vraie rechute notifiée « attends »', () => {
  const selling = [sale({ state: 'sell' })]
  const small = evaluateSales(selling, at(345_000))
  assert.equal(small.sales[0].state, 'sell')
  assert.equal(small.hits.length, 0)
  const big = evaluateSales(selling, at(200_000))
  assert.equal(big.sales[0].state, 'wait')
  assert.match(big.hits[0].message, /^Attends/)
})

test('evaluateSales : sans prix, la vente ne change pas', () => {
  const s = sale({ state: 'sell', lastPrice: 360_000 })
  const r = evaluateSales([s], at(null))
  assert.deepEqual(r.sales[0], s)
  assert.equal(r.hits.length, 0)
})

test('isValidSale : quantité entière positive et prix positif', () => {
  assert.ok(isValidSale({ quantity: 15, target: 350_000 }))
  for (const bad of [
    { quantity: 0, target: 1 },
    { quantity: 1.5, target: 1 },
    { quantity: 10_000, target: 1 },
    { quantity: 1, target: 0 },
    { quantity: 1, target: NaN }
  ])
    assert.ok(!isValidSale(bad), JSON.stringify(bad))
})

/** Semaine au prix habituel de 200 000, plus haut 240 000 */
const week = (current: number): NonNullable<ReturnType<typeof weekStats>> =>
  weekStats(parseHistory([raw(3, 180_000), raw(2, 200_000), raw(1, 240_000)], NOW), current)!

test('advise : sans vente, le conseil suit la tendance', () => {
  assert.deepEqual(
    [230_000, 170_000, 202_000].map((p) => [advise(week(p)).tone, advise(week(p)).title]),
    [
      ['good', 'Bon moment pour vendre'],
      ['bad', 'Mieux vaut attendre'],
      ['neutral', 'Prix dans la moyenne']
    ]
  )
  assert.match(advise(week(230_000)).text, /15 % au-dessus/)
  assert.match(advise(week(170_000)).text, /15 % sous/)
})

test('advise : mon prix passe avant la tendance', () => {
  const a = advise(week(230_000), { state: 'wait', target: 235_000 })
  assert.equal(a.title, 'Attends')
  assert.equal(a.tone, 'bad')
  assert.match(a.text, /Il manque 5\s000 ₽/)
  assert.doesNotMatch(a.text, /pas été atteint/)
})

test('advise : prix jamais atteint de la semaine, c’est dit', () => {
  assert.match(advise(week(200_000), { state: 'wait', target: 350_000 }).text, /pas été atteint/)
})

test('advise : « vends » ne prétend pas le prix atteint quand il est juste en dessous', () => {
  assert.match(advise(week(230_000), { state: 'sell', target: 230_000 }).text, /est atteint/)
  const near = advise(week(225_000), { state: 'sell', target: 230_000 })
  assert.equal(near.title, 'Vends maintenant')
  assert.match(near.text, /juste sous ton prix/)
})
