import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildKeepList, keepReasonsFor, parseStoryItem, type KeepInput } from './keep.ts'
import { emptyStoryProgress } from './story/model.ts'
import type { StoryChapter } from './story/model.ts'
import type { Quest, QuestObjective } from './types.ts'

const obj = (id: string, p: Partial<QuestObjective>): QuestObjective => ({
  id,
  text: `objectif ${id}`,
  type: 'giveItem',
  optional: false,
  zones: [],
  points: [],
  ...p
})
const quest = (id: string, objectives: QuestObjective[], p: Partial<Quest> = {}): Quest => ({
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
  objectives,
  ...p
})

const chapter: StoryChapter = {
  id: 'ch',
  name: 'Chapitre',
  nameEn: 'Chapter',
  order: 1,
  summary: '',
  start: '',
  maps: ['woods'],
  wiki: '',
  blocks: [
    {
      kind: 'steps',
      id: 'ch.b',
      title: 'Bloc',
      steps: [
        { id: 'ch.a', text: 'Étape A' },
        {
          id: 'ch.give',
          text: 'Remettre les disques',
          map: 'woods',
          items: ['3 disques durs (trouvés en raid)', '250 000 roubles', 'Objet inconnu']
        }
      ]
    }
  ]
}

const NAMES: Record<string, string> = {
  gpu: 'Carte graphique',
  bolts: 'Boulons',
  ms2000: 'Marqueur MS2000',
  hdd: 'Disque dur'
}

const input = (over: Partial<KeepInput> = {}): KeepInput => ({
  quests: [
    quest('q1', [obj('o1', { items: ['gpu'], count: 2, foundInRaid: true })], { map: 'customs' }),
    quest('q2', [obj('o2', { type: 'mark', items: ['ms2000'], count: 1, maps: ['woods'] })]),
    quest('q3', [obj('o3', { items: ['a', 'b', 'c', 'd'], count: 1, text: 'Remettre une arme' })]),
    quest('q4', [obj('o4', { items: ['gpu'], count: 5, optional: true })]),
    quest('locked', [obj('o5', { items: ['bolts'], count: 9 })], { minLevel: 50 })
  ],
  questProgress: { level: 10, faction: 'USEC', done: [], active: ['q1', 'q2', 'q3'] },
  stations: [
    {
      id: 'st',
      name: 'Établi',
      imageLink: null,
      levels: [
        {
          level: 1,
          requirements: [
            {
              itemId: 'gpu',
              name: 'Carte graphique',
              shortName: 'GPU',
              iconLink: null,
              count: 1,
              kind: 'flea',
              unitPrice: 1,
              priceSource: 'flea-avg'
            },
            {
              itemId: 'rub',
              name: 'Roubles',
              shortName: 'RUB',
              iconLink: null,
              count: 1000,
              kind: 'currency',
              unitPrice: 1,
              priceSource: null
            }
          ]
        },
        {
          level: 2,
          requirements: [
            {
              itemId: 'bolts',
              name: 'Boulons',
              shortName: 'Bolts',
              iconLink: null,
              count: 4,
              kind: 'flea',
              unitPrice: 1,
              priceSource: 'flea-avg'
            }
          ]
        }
      ]
    }
  ],
  hideoutProgress: { stationLevels: {}, inventory: { bolts: 1 } },
  chapters: [chapter],
  storyProgress: { ...emptyStoryProgress(), done: ['ch.a'] },
  item: (id) => (NAMES[id] ? { name: NAMES[id], iconLink: null } : null),
  resolve: (name) => (name === 'disques durs' ? 'hdd' : null),
  ...over
})

test('parseStoryItem : quantité, nom sans parenthèses, trouvé en raid', () => {
  assert.deepEqual(parseStoryItem('3 disques durs du compartiment C-1 (trouvés en raid)'), {
    count: 3,
    name: 'disques durs du compartiment C-1',
    fir: true
  })
  assert.deepEqual(parseStoryItem('Clé USB sécurisée'), {
    count: 1,
    name: 'Clé USB sécurisée',
    fir: false
  })
})

test('quêtes en cours : objets cumulés avec la planque, facultatifs et verrouillées ignorés', () => {
  const list = buildKeepList(input(), {
    quests: 'active',
    hideout: 'next',
    story: 'off',
    map: null
  })
  const gpu = list.find((e) => e.itemId === 'gpu')!
  assert.equal(gpu.count, 3, '2 pour q1 + 1 pour la planque, rien pour l’objectif facultatif')
  assert.equal(gpu.fir, true)
  assert.deepEqual(
    gpu.reasons.map((r) => r.source),
    ['quests', 'hideout']
  )
  assert.equal(
    list.find((e) => e.itemId === 'bolts'),
    undefined,
    'niveau 2 hors filtre « prochain »'
  )
  assert.equal(
    list.find((e) => e.itemId === 'rub'),
    undefined,
    'l’argent n’est pas à garder'
  )
  const group = list.find((e) => e.key === 'group:o3')!
  assert.equal(group.anyOf, 4)
  assert.equal(group.name, 'Remettre une arme')
})

test('planque jusqu’au bout : inventaire déduit', () => {
  const list = buildKeepList(input(), { quests: 'off', hideout: 'all', story: 'off', map: null })
  assert.equal(list.find((e) => e.itemId === 'bolts')?.count, 3)
})

test('filtre de map : quête de la map, objectif posé sur la map, étape de l’histoire', () => {
  const woods = buildKeepList(input(), {
    quests: 'active',
    hideout: 'off',
    story: 'started',
    map: 'woods'
  })
  assert.deepEqual(woods.map((e) => e.key).sort(), ['hdd', 'ms2000', 'story:objet-inconnu'])
  const customs = buildKeepList(input(), {
    quests: 'active',
    hideout: 'off',
    story: 'started',
    map: 'customs'
  })
  assert.deepEqual(
    customs.map((e) => e.key),
    ['gpu']
  )
})

test('histoire : étapes à faire des chapitres commencés, argent ignoré, objet non reconnu gardé en texte', () => {
  const list = buildKeepList(input(), {
    quests: 'off',
    hideout: 'off',
    story: 'started',
    map: null
  })
  const hdd = list.find((e) => e.itemId === 'hdd')!
  assert.equal(hdd.count, 3)
  assert.equal(hdd.fir, true)
  assert.equal(hdd.name, 'Disque dur')
  assert.ok(!list.some((e) => /roubles/.test(e.name)))
  assert.ok(list.some((e) => e.key === 'story:objet-inconnu' && e.itemId === null))
  const notStarted = buildKeepList(input({ storyProgress: emptyStoryProgress() }), {
    quests: 'off',
    hideout: 'off',
    story: 'started',
    map: null
  })
  assert.equal(notStarted.length, 0, 'chapitre pas commencé')
})

test('quêtes disponibles en plus des quêtes en cours', () => {
  const list = buildKeepList(
    input({ questProgress: { level: 60, faction: 'USEC', done: [], active: [] } }),
    {
      quests: 'available',
      hideout: 'off',
      story: 'off',
      map: null
    }
  )
  assert.ok(
    list.some((e) => e.itemId === 'bolts'),
    'quête « locked » débloquée au niveau 60'
  )
  assert.equal(keepReasonsFor(list, 'gpu')[0].label, 'Quête q1')
})

test('classe de l’objet : reprise dans la ligne, vide quand l’objet n’en a pas', () => {
  const list = buildKeepList(
    input({
      item: (id) =>
        NAMES[id]
          ? {
              name: NAMES[id],
              iconLink: null,
              tier: id === 'gpu' ? { kind: 'armor', level: 6, label: 'Cl. 6', title: '' } : null
            }
          : null
    }),
    { quests: 'active', hideout: 'next', story: 'off', map: null }
  )
  assert.equal(list.find((e) => e.itemId === 'gpu')?.tier?.label, 'Cl. 6')
  assert.equal(list.find((e) => e.key === 'group:o3')?.tier, null)
})
