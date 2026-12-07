import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeMissing } from './compute.ts'
import { applyQuestEvent, parseEvent, type LogEvent } from './gamelog.ts'
import { itemTier } from './itemtier.ts'
import { buildKeepList, keepReasonsFor, type KeepInput } from './keep.ts'
import { evaluateAlerts } from './pricealerts.ts'
import { buildIndex, levenshtein, matchItem, similarity, type PriceItem } from './pricecheck.ts'
import { objectiveNeeds } from './questneeds.ts'
import { questMaps } from './quests.ts'
import { reachableEndings, condMet } from './story/model.ts'
import type { StoryBlock, StoryChapter } from './story/model.ts'
import { emptyStoryProgress } from './story/model.ts'
import { isNewer } from './version.ts'
import type { Quest, QuestObjective, QuestProgress } from './types.ts'

const entry = (message: string, json: string | null = null): LogEvent | null =>
  parseEvent({ time: '2026-12-06 21:00:00', message, json })

const obj = (id: string, p: Partial<QuestObjective> = {}): QuestObjective => ({
  id,
  text: `objectif ${id}`,
  type: 'giveItem',
  optional: false,
  zones: [],
  points: [],
  ...p
})
const quest = (id: string, objectives: QuestObjective[] = []): Quest => ({
  id,
  name: `Quête ${id}`,
  traderId: 't',
  minLevel: 1,
  faction: 'Any',
  kappa: false,
  lightkeeper: false,
  wiki: null,
  map: null,
  requires: [],
  objectives
})
const progress = (p: Partial<QuestProgress> = {}): QuestProgress => ({
  level: 1,
  faction: 'USEC',
  done: [],
  active: [],
  ...p
})

test('logs : carte inconnue ou absente, fin de raid sans détail, message de quête incomplet', () => {
  assert.equal(
    entry('application|TRACE-NetworkGameCreate profileStatus Location: mapinconnue, x'),
    null
  )
  assert.equal(entry('application|TRACE-NetworkGameCreate profileStatus Sid: x'), null)
  const end = entry('push-notifications|Got notification | UserMatchOver')
  assert.equal(end?.kind, 'raid-end')
  assert.equal(
    entry('push-notifications|Got notification | UserMatchOver', '{ "location": 12 }')?.kind,
    'raid-end'
  )
  const chat = (json: string): LogEvent | null =>
    entry('push-notifications|Got notification | ChatMessageReceived', json)
  assert.equal(chat('{ "type": "new_message" }'), null)
  assert.equal(chat('{ "message": { "type": "x", "templateId": "a b" } }'), null)
  assert.equal(chat('{ "message": { "type": 10 } }'), null)
})

test('logs : événements de quête sur une quête déjà dans l’état demandé', () => {
  const q = quest('5936d90786f7742b1420ba5b')
  const byId = new Map([[q.id, q]])
  const ev = (status: 'started' | 'finished'): Extract<LogEvent, { kind: 'quest' }> => ({
    kind: 'quest',
    questId: q.id,
    status,
    time: 't'
  })
  const active = progress({ active: [q.id] })
  assert.equal(applyQuestEvent(active, ev('started'), byId), active, 'déjà en cours')
  const done = progress({ done: [q.id] })
  assert.deepEqual(applyQuestEvent(done, ev('started'), byId).active, [q.id], 'reprise')
  assert.equal(applyQuestEvent(done, ev('finished'), byId), done, 'déjà terminée')
  assert.equal(applyQuestEvent(done, { ...ev('started'), questId: 'inconnue' }, byId), done)
})

test('prix : distances avec texte vide et variantes du même nom', () => {
  assert.equal(levenshtein('', 'abc'), 3)
  assert.equal(levenshtein('abc', ''), 3)
  assert.equal(similarity('', 'a'), 0)
  assert.equal(similarity('a', ''), 0)
  const item = (id: string, avg: number | null): PriceItem => ({
    id,
    name: 'Fusil AK-74N',
    shortName: '',
    width: 1,
    height: 1,
    avg24hPrice: avg,
    low24hPrice: null,
    changeLast48hPercent: null,
    noFlea: false,
    bestTrader: null,
    iconLink: null,
    wikiLink: null
  })
  const index = buildIndex([item('a', null), item('b', 5000), item('c', 100)])
  const m = matchItem('Fusil AK-74N', index)!
  assert.equal(m.item.id, 'b', 'la variante la plus échangée')
  assert.equal(m.variants.length, 2)
})

test('prérequis : nom de secours, modules, distance, zones inconnues', () => {
  const none = (): string => ''
  const out = objectiveNeeds(
    {
      wearing: [[{ id: 'x', name: 'Casque' }, { id: 'y' }]],
      notWearing: [{ id: 'z' }],
      usingWeaponMods: [['m1'], []],
      distance: { value: 50, compareMethod: '<=' },
      bodyParts: ['Common/Head', 'Inconnu']
    },
    none
  )
  assert.ok(out.includes('Tenue exigée : Casque ou y'))
  assert.ok(out.includes('Sans porter : z'))
  assert.ok(out.includes('Avec le module : '), 'groupe de modules vide ignoré, un seul groupe')
  assert.ok(out.includes('Distance : au plus 50 m'))
  assert.ok(out.includes('Zone touchée : tête, Inconnu'))
})

test('quêtes : cartes issues des repères d’objet', () => {
  const o = obj('o', { points: [{ map: 'p', x: 0, z: 0, y: 0 }] as QuestObjective['points'] })
  assert.deepEqual(questMaps(quest('q', [o])), ['p'])
})

const NAMES: Record<string, string> = {}
const input = (over: Partial<KeepInput> = {}): KeepInput => ({
  quests: [quest('q', [obj('o', { type: 'bizarre', items: ['inconnu'] })])],
  questProgress: progress({ active: ['q'] }),
  stations: [],
  hideoutProgress: { stationLevels: {}, inventory: {} },
  chapters: [],
  storyProgress: emptyStoryProgress(),
  item: (id) => (NAMES[id] ? { name: NAMES[id], iconLink: null } : null),
  resolve: () => null,
  ...over
})

test('à garder : quantité 1 par défaut, action et nom de secours', () => {
  const list = buildKeepList(input(), { quests: 'active', hideout: 'off', story: 'off', map: null })
  assert.equal(list.length, 1)
  assert.equal(list[0].count, 1)
  assert.equal(list[0].name, 'objectif o')
  assert.equal(list[0].reasons[0].action, 'pour la quête')
  assert.deepEqual(keepReasonsFor(list, 'absent'), [])
})

test('histoire : condition « any » et bloc conditionnel non rempli', () => {
  assert.equal(
    condMet(
      {
        any: [
          { choice: 'c', is: 'x' },
          { choice: 'c', is: 'y' }
        ]
      },
      { c: 'y' }
    ),
    true
  )
  assert.equal(condMet({ any: [{ choice: 'c', is: 'x' }] }, { c: 'y' }), false)
  const blocks: StoryBlock[] = [
    { kind: 'when', id: 'w', label: '', when: { choice: 'c', is: 'x' }, blocks: [] }
  ] as unknown as StoryBlock[]
  const chapter = { id: 'ch', blocks } as unknown as StoryChapter
  assert.deepEqual(reachableEndings(chapter, { c: 'autre' }), [])
})

test('calculs : tri avec plusieurs coûts inconnus, palier sans dégâts, alerte déjà envoyée, versions', () => {
  const req = (itemId: string, unitPrice: number | null): never =>
    ({
      itemId,
      name: itemId,
      shortName: itemId,
      iconLink: null,
      count: 1,
      kind: 'flea',
      unitPrice,
      priceSource: null
    }) as never
  const items = computeMissing(
    [
      {
        id: 's',
        name: 'S',
        imageLink: null,
        levels: [{ level: 1, requirements: [req('a', null), req('b', 9), req('c', null)] }]
      }
    ],
    { stationLevels: {}, inventory: {} }
  )
  assert.equal(items[0].itemId, 'b')
  assert.match(itemTier({ penetration: 25 })?.title ?? '', /classe 2$/)
  const fired = {
    id: 'a',
    itemId: 'i',
    name: 'I',
    target: 100,
    dropPercent: null,
    baseline: 150,
    fired: true,
    lastPrice: 90,
    firedAt: 1
  }
  const r = evaluateAlerts([fired], () => 80, 2)
  assert.equal(r.hits.length, 0)
  assert.equal(r.alerts[0].baseline, 150)
  assert.equal(isNewer('0.1', '0.1.5'), false)
  assert.equal(isNewer('0.1.5', '0.1'), true)
})
