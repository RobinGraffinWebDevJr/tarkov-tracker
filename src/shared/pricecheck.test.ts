import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildIndex,
  formatRub,
  matchItem,
  normalizeName,
  priceSummary,
  similarity,
  type PriceItem
} from './pricecheck.ts'

const item = (
  id: string,
  name: string,
  shortName: string,
  p: Partial<PriceItem> = {}
): PriceItem => ({
  id,
  name,
  shortName,
  width: 1,
  height: 1,
  avg24hPrice: null,
  low24hPrice: null,
  changeLast48hPercent: null,
  noFlea: false,
  bestTrader: null,
  iconLink: null,
  wikiLink: null,
  ...p
})

const index = buildIndex([
  item('a', 'Multi-outils Leatherman', 'Leatherman', { avg24hPrice: 34940 }),
  item('b', 'Boite de munitions 5,56 x 45 mm M855 (50 cartouches)', 'M855', { avg24hPrice: 20000 }),
  item('c', "Clé de la sortie de secours de l'usine", 'Usine', { avg24hPrice: 9000 }),
  item('d', 'Bandana', 'Bandana', { avg24hPrice: 5000 }),
  item('e', 'Bandana', 'Bandana', { avg24hPrice: 12000 }),
  item('f', 'Bitcoin physique', '0.2BTC', { avg24hPrice: 900000, noFlea: false })
])

test('normalizeName : accents, ponctuation, casse', () => {
  assert.equal(normalizeName("Clé de l'usine (Sortie)"), 'cle de lusine sortie')
  assert.equal(normalizeName('5,56 x 45 mm'), '5 56 x 45 mm')
})

test('similarity : identique = 1, sans rapport < 0.5', () => {
  assert.equal(similarity('bandana', 'bandana'), 1)
  assert.ok(similarity('bandana', 'bitcoin physique') < 0.5)
})

test('matchItem retrouve le nom complet malgré des erreurs de lecture', () => {
  const m = matchItem('Multi-outi1s Leatherrnan', index)
  assert.equal(m?.item.id, 'a')
  assert.ok(m!.score < 1 && m!.score >= 0.75)
})

test('matchItem ignore le bruit autour du nom et recolle un nom coupé sur deux lignes', () => {
  const m = matchItem('x\nBoite de munitions 5,56 x 45 mm M855\n(50 cartouches)\n0,45 kg', index)
  assert.equal(m?.item.id, 'b')
})

test('matchItem ignore une lettre isolée lue sur un bord de case', () => {
  const m = matchItem('E Bitcoin physique |', index)
  assert.equal(m?.item.id, 'f')
  assert.equal(m?.score, 1)
})

test('matchItem accepte un nom court presque exact, refuse un texte sans rapport', () => {
  assert.equal(matchItem('0.2BTC', index)?.item.id, 'f')
  assert.equal(matchItem('Inventaire  Personnage', index), null)
  assert.equal(matchItem('', index), null)
})

test('matchItem : même nom, objets différents → le plus cher en tête, les autres en variantes', () => {
  const m = matchItem('Bandana', index)!
  assert.equal(m.item.id, 'e')
  assert.deepEqual(
    m.variants.map((v) => v.id),
    ['d']
  )
})

test('priceSummary : le plus offrant, prix par case, objet interdit au marché', () => {
  const big = item('g', 'Sac', 'Sac', {
    width: 2,
    height: 3,
    avg24hPrice: 60000,
    bestTrader: { name: 'Ragman', priceRUB: 30000 }
  })
  assert.deepEqual(priceSummary(big), {
    flea: 60000,
    trader: { name: 'Ragman', priceRUB: 30000 },
    best: 'flea',
    perSlot: 10000,
    slots: 6
  })
  const banned = { ...big, noFlea: true }
  assert.equal(priceSummary(banned).best, 'trader')
  assert.equal(priceSummary(banned).flea, null)
  assert.equal(priceSummary(item('h', 'Rien', 'Rien')).best, null)
})

test('formatRub : séparateur des milliers en espace simple', () => {
  assert.equal(formatRub(1234567), '1 234 567 ₽')
})
