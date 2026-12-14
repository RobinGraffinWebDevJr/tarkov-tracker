import { test } from 'node:test'
import assert from 'node:assert/strict'
import { raidStats } from './raidstats.ts'
import type { RaidRecord } from './logdata'

const raid = (
  map: string | null,
  start: string,
  end: string | null
): Pick<RaidRecord, 'map' | 'start' | 'end'> => ({
  map,
  start: `2026-12-15 ${start}`,
  end: end && `2026-12-15 ${end}`
})

test('raidStats : nombre et temps par carte, la plus jouée d’abord', () => {
  const s = raidStats([
    raid('woods', '10:00:00.000', '10:20:00.000'),
    raid('customs', '11:00:00.000', '11:10:00.000'),
    raid('customs', '12:00:00.000', null)
  ])
  assert.equal(s.total, 3)
  assert.equal(s.seconds, 1800)
  assert.deepEqual(s.byMap, [
    { map: 'customs', count: 2, seconds: 600, timed: 1 },
    { map: 'woods', count: 1, seconds: 1200, timed: 1 }
  ])
})

test('raidStats : aucune durée inventée (fin illisible ou avant le début)', () => {
  const s = raidStats([raid(null, '10:00:00.000', '09:00:00.000')])
  assert.deepEqual(s.byMap, [{ map: null, count: 1, seconds: 0, timed: 0 }])
  assert.deepEqual(raidStats([]), { total: 0, seconds: 0, byMap: [] })
})
