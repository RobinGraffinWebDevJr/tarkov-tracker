import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeMissing, formatRub, remainingLevels } from './compute.ts'
import type { HideoutReq, HideoutStation } from './types.ts'

const req = (itemId: string, count: number, p: Partial<HideoutReq> = {}): HideoutReq => ({
  itemId,
  name: itemId,
  shortName: itemId,
  iconLink: null,
  count,
  kind: 'flea',
  unitPrice: 10,
  priceSource: 'flea-avg',
  ...p
})
const station = (id: string, levels: HideoutReq[][]): HideoutStation => ({
  id,
  name: `Zone ${id}`,
  imageLink: null,
  levels: levels.map((requirements, i) => ({ level: i + 1, requirements }))
})

test('remainingLevels : au-dessus du niveau actuel', () => {
  const s = station('a', [[req('x', 1)], [req('x', 1)], [req('x', 1)]])
  assert.equal(remainingLevels(s, { stationLevels: { a: 1 }, inventory: {} }).length, 2)
  assert.equal(remainingLevels(s, { stationLevels: {}, inventory: {} }).length, 3)
})

test('computeMissing : cumul entre zones, FIR contagieux, inventaire déduit, tri par coût', () => {
  const stations = [
    station('a', [[req('bolts', 2), req('cable', 1, { unitPrice: 100 })]]),
    station('b', [[req('bolts', 3, { kind: 'fir', unitPrice: null })]])
  ]
  const items = computeMissing(stations, { stationLevels: {}, inventory: { bolts: 1 } })
  const bolts = items.find((i) => i.itemId === 'bolts')!
  assert.equal(bolts.needed, 5)
  assert.equal(bolts.kind, 'fir', 'une exigence FIR rend tout le besoin FIR')
  assert.equal(bolts.missing, 4)
  assert.equal(bolts.cost, null)
  assert.deepEqual(bolts.stations, ['Zone a', 'Zone b'])
  assert.equal(items[0].itemId, 'cable', 'le plus cher d’abord, sans prix en dernier')
})

test('computeMissing : même zone répétée sans doublon, prochain niveau seulement', () => {
  const s = station('a', [[req('x', 1)], [req('x', 1), req('y', 1)]])
  const all = computeMissing([s], { stationLevels: {}, inventory: {} })
  assert.deepEqual(all.find((i) => i.itemId === 'x')?.stations, ['Zone a'])
  assert.equal(all.find((i) => i.itemId === 'x')?.needed, 2)
  const next = computeMissing([s], { stationLevels: {}, inventory: {} }, { onlyNextLevel: true })
  assert.equal(next.length, 1)
})

test('computeMissing : rien à manquer si tout est possédé', () => {
  const s = station('a', [[req('x', 2)]])
  const [x] = computeMissing([s], { stationLevels: {}, inventory: { x: 5 } })
  assert.equal(x.missing, 0)
  assert.equal(x.cost, 0)
})

test('formatRub : espace insécable fr et tiret si inconnu', () => {
  assert.equal(formatRub(null), '—')
  assert.match(formatRub(1234567), /1.234.567 ₽/)
})
