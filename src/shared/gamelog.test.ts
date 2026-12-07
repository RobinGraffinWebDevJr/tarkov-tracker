import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyQuestEvent,
  latestLogFolder,
  parseEvent,
  splitEntries,
  type LogEvent
} from './gamelog.ts'
import type { Quest, QuestProgress } from './types.ts'

const H = (t: string, msg: string): string =>
  `2026-12-06 21:${t}.512 +01:00|1.0.0.1.34567|Info|${msg}`
const Q1 = '5936d90786f7742b1420ba5b'
const Q2 = '5936da9e86f7742d65037edf'

const notif = (t: string, type: number, questId: string): string =>
  [
    H(t, 'push-notifications|Got notification | ChatMessageReceived'),
    '{',
    '  "type": "new_message",',
    '  "eventId": "abc",',
    `  "message": { "type": ${type}, "templateId": "${questId} successMessageText ${questId} 0", "text": "" }`,
    '}',
    ''
  ].join('\n')

const LOG =
  [
    H('00:00', 'application|Session mode: Pve'),
    H('00:01', 'application|scene preset path:maps/woods_preset.bundle'),
    H(
      '00:02',
      'application|TRACE-NetworkGameCreate profileStatus: Location: Woods, Sid: x, shortId: ABC123, RaidMode: Online'
    ),
    H('00:03', 'application|GameStarting'),
    H('00:04', 'application|GameStarted'),
    ''
  ].join('\n') +
  notif('00:05', 10, Q1) +
  notif('00:06', 12, Q2)

const events = (text: string): LogEvent[] =>
  splitEntries(text)
    .entries.map(parseEvent)
    .filter((e): e is LogEvent => e !== null)

test('splitEntries + parseEvent : mode, map, début de raid, quêtes', () => {
  const ev = events(LOG)
  assert.deepEqual(
    ev.map((e) => e.kind),
    ['mode', 'scene', 'raid-map', 'raid-start', 'quest', 'quest']
  )
  assert.deepEqual(ev[0], { kind: 'mode', mode: 'pve', time: '2026-12-06 21:00:00.512' })
  assert.equal((ev[2] as { map: string }).map, 'woods')
  assert.equal((ev[2] as { online: boolean }).online, true)
  assert.deepEqual(ev[4], {
    kind: 'quest',
    questId: Q1,
    status: 'started',
    time: '2026-12-06 21:00:05.512'
  })
  assert.equal((ev[5] as { status: string }).status, 'finished')
})

test('splitEntries garde pour plus tard une ligne pas finie ou un JSON pas fermé', () => {
  const full = notif('00:05', 12, Q1)
  const cut = full.slice(0, full.indexOf('"message"'))
  const a = splitEntries(H('00:00', 'application|GameStarted\n') + cut)
  assert.equal(a.entries.length, 1, 'seule l’entrée complète sort')
  assert.ok(a.rest.startsWith('2026-12-06 21:00:05'))
  const b = splitEntries(a.rest + full.slice(cut.length))
  assert.equal(b.entries.length, 1)
  assert.equal(b.rest, '')
  assert.equal(parseEvent(b.entries[0])?.kind, 'quest')

  const partial = splitEntries(H('00:00', 'application|GameStar'))
  assert.equal(partial.entries.length, 0)
  assert.ok(partial.rest.includes('GameStar'))
  const awaited = splitEntries(
    H('00:00', 'push-notifications|Got notification | ChatMessageReceived\n')
  )
  assert.equal(awaited.entries.length, 0, 'le JSON de la notification n’est pas encore écrit')
})

test('parseEvent ignore les autres messages et les notifications qui ne sont pas des quêtes', () => {
  assert.deepEqual(
    events(notif('00:00', 4, '5bdabfb886f7743e152e867e')).map((e) => e.kind),
    ['flea-sale'],
    'marché aux puces : une vente, pas une quête'
  )
  const flea = events(
    [
      H('00:00', 'push-notifications|Got notification | ChatMessageReceived'),
      '{ "message": { "type": 4, "templateId": "5bdabfb886f7743e152e867e 0" } }',
      ''
    ].join('\n')
  )
  assert.deepEqual(
    flea.map((e) => e.kind),
    ['flea-sale']
  )
  assert.equal(events(H('00:00', 'application|Something else\n')).length, 0)
  const end = events(
    [
      H('00:00', 'push-notifications|Got notification | UserMatchOver'),
      '{ "location": "bigmap", "shortId": "X" }',
      ''
    ].join('\n')
  )
  assert.deepEqual(end[0], { kind: 'raid-end', map: 'customs', time: '2026-12-06 21:00:00.512' })
})

const quest = (id: string, requires: string[] = []): Quest => ({
  id,
  name: id,
  traderId: 't',
  minLevel: 1,
  faction: 'Any',
  kappa: false,
  lightkeeper: false,
  wiki: null,
  map: null,
  requires: requires.map((r) => ({ id: r, status: ['complete'] })),
  objectives: []
})

test('applyQuestEvent : commencée, terminée avec ses prérequis, ratée puis reprise, inconnue', () => {
  const byId = new Map([Q1, Q2].map((id, i) => [id, quest(id, i ? [Q1] : [])]))
  let p: QuestProgress = { level: 1, faction: 'USEC', done: [], active: [] }
  const ev = (questId: string, status: 'started' | 'failed' | 'finished') =>
    ({ kind: 'quest', questId, status, time: '' }) as const
  p = applyQuestEvent(p, ev(Q2, 'started'), byId)
  assert.deepEqual(p.active, [Q2])
  p = applyQuestEvent(p, ev(Q2, 'finished'), byId)
  assert.deepEqual(p.active, [])
  assert.deepEqual([...p.done].sort(), [Q1, Q2].sort(), 'le prérequis Q1 est terminé aussi')
  p = applyQuestEvent(p, ev(Q1, 'started'), byId)
  assert.deepEqual(p.active, [Q1], 'une quête reprise repasse en cours')
  assert.ok(!p.done.includes(Q1))
  assert.equal(applyQuestEvent(p, ev('ffffffffffffffffffffffff', 'finished'), byId), p)
})

test('latestLogFolder : tri par date, pas par ordre alphabétique', () => {
  assert.equal(
    latestLogFolder([
      'log_2026.12.6_9-05-00',
      'log_2026.12.06_21-14-03',
      'readme.txt',
      'log_2026.11.30_23-59-59'
    ]),
    'log_2026.12.06_21-14-03'
  )
  assert.equal(latestLogFolder(['x']), null)
})

test('parseEvent : mode PvP reconnu, mode inconnu ignoré', () => {
  const ev = (mode: string): LogEvent | null =>
    parseEvent(splitEntries(H('00:00', `application|Session mode: ${mode}`) + '\n').entries[0])
  assert.deepEqual(ev('Regular') && { kind: ev('Regular')?.kind }, { kind: 'mode' })
  assert.equal((ev('Pvp') as { mode: string }).mode, 'regular')
  assert.equal(ev('Mystère'), null)
})
