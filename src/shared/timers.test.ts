import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  clock,
  crossed,
  logTimeMs,
  noRaid,
  raidAlerts,
  raidOver,
  remaining,
  scavEnd,
  shownRaid,
  trackRaid,
  type RaidTracking
} from './timers.ts'
import type { LogEvent } from './gamelog'

test('logTimeMs : heure locale des logs', () => {
  assert.equal(
    logTimeMs('2026-12-15 21:14:03.512'),
    new Date(2026, 11, 15, 21, 14, 3, 512).getTime()
  )
  assert.equal(logTimeMs('n’importe quoi'), null)
})

test('clock : minutes, puis heures', () => {
  assert.equal(clock(83), '1:23')
  assert.equal(clock(0), '0:00')
  assert.equal(clock(-5), '0:00')
  assert.equal(clock(3723), '1:02:03')
})

test('remaining : arrondi à la seconde du dessus, jamais négatif', () => {
  assert.equal(remaining(10_000, 8_500), 2)
  assert.equal(remaining(10_000, 20_000), 0)
})

test('crossed : une seule fois, et pas longtemps après', () => {
  assert.equal(crossed(100, 99, 100), true)
  assert.equal(crossed(100, 100, 101), false)
  assert.equal(crossed(100, 50, 90), false)
  assert.equal(crossed(100, 50, 100 + 120_000), false)
})

test('raidAlerts : 10 puis 5 minutes avant la fin', () => {
  const end = 2_000_000
  assert.deepEqual(raidAlerts(end, end - 601_000, end - 600_000), [600])
  assert.deepEqual(raidAlerts(end, end - 301_000, end - 299_000), [300])
  assert.deepEqual(raidAlerts(end, end - 500_000, end - 499_000), [])
})

test('raidOver : dix minutes après la fin prévue', () => {
  assert.equal(raidOver(0, 9 * 60_000), false)
  assert.equal(raidOver(0, 11 * 60_000), true)
})

const time = '2026-12-15 21:14:03.000'
const run = (events: LogEvent[], map = 'woods'): RaidTracking =>
  events.reduce((t, e) => trackRaid(t, e, map), noRaid())
const settings: LogEvent = {
  kind: 'raid-settings',
  side: 'scav',
  timeVariant: null,
  map: null,
  time
}

test('trackRaid : le début de raid garde la carte et le camp annoncé', () => {
  const t = run([settings, { kind: 'raid-start', time }])
  assert.deepEqual(t.raid, { start: logTimeMs(time), map: 'woods', side: 'scav' })
  // Le camp ne sert qu'une fois : le raid suivant ne l'hérite pas
  assert.equal(trackRaid(t, { kind: 'raid-start', time }, 'customs').raid?.side, null)
})

test('trackRaid : fin, transit et nouvelle recherche arrêtent le raid', () => {
  const start: LogEvent = { kind: 'raid-start', time }
  for (const end of [
    { kind: 'raid-end', map: null, time },
    { kind: 'transit', from: null, time },
    { kind: 'matching', seconds: 1, time }
  ] as LogEvent[])
    assert.equal(run([start, end]).raid, null, end.kind)
  assert.ok(run([start, { kind: 'reconnect-failed', time }]).raid)
})

const log = { start: 1_000_000, map: 'woods', side: 'pmc' as const }
const manual = { start: 1_200_000, minutes: 10 }
const DURATION = 35 * 60_000

test('shownRaid : le raid des logs passe devant le minuteur manuel', () => {
  assert.deepEqual(shownRaid(log, DURATION, manual, 0, 1_300_000), {
    end: 1_000_000 + DURATION,
    source: 'log',
    unknownScav: false
  })
})

test('shownRaid : en scav ou carte inconnue, le minuteur manuel reste utilisable', () => {
  const scav = shownRaid({ ...log, side: 'scav' }, DURATION, manual, 0, 1_300_000)
  assert.deepEqual([scav.source, scav.unknownScav], ['manual', true])
  assert.equal(shownRaid(log, null, manual, 0, 1_300_000).source, 'manual')
})

test('shownRaid : un vieux raid jamais fermé ou masqué ne cache pas le manuel', () => {
  const later = 1_000_000 + DURATION + 11 * 60_000
  const fresh = { start: later, minutes: 10 }
  assert.equal(shownRaid(log, DURATION, fresh, 0, later).source, 'manual')
  assert.equal(shownRaid(log, DURATION, manual, log.start, 1_300_000).source, 'manual')
})

test('shownRaid : rien à montrer, et plus de note scav après une heure', () => {
  assert.deepEqual(shownRaid(null, null, null, 0, 0), {
    end: null,
    source: null,
    unknownScav: false
  })
  const old = shownRaid({ ...log, side: 'scav' }, null, null, 0, log.start + 2 * 3600_000)
  assert.equal(old.unknownScav, false)
})

test('scavEnd : le délai fermé ne revient pas, un nouveau si', () => {
  assert.equal(scavEnd(500, 0, 0), 500)
  assert.equal(scavEnd(500, 500, 0), 0)
  assert.equal(scavEnd(900, 500, 0), 900)
  assert.equal(scavEnd(500, 500, 700), 700)
})
