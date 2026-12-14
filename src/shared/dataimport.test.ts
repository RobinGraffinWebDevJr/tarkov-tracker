import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diffMode, listsFor, parseExport, snapshot, type ModeData } from './dataimport.ts'
import { emptyLogData } from './logdata.ts'

const file = (patch: object = {}): string =>
  JSON.stringify({
    app: 'tarkov-tracker',
    format: 1,
    version: '0.1.7',
    exportedAt: '2026-12-14T10:00:00.000Z',
    pvp: {
      hideout: { stationLevels: { s1: 2, bad: 'x' }, inventory: { i1: 3, neg: -1 } },
      quests: { level: 22, faction: 'BEAR', done: ['a', 'b', 'b', 7], active: ['b', 'c'] },
      story: { done: ['e1'], choices: {}, pins: {} },
      gameLog: null
    },
    pve: {},
    lists: { 'ownedKeys-regular': ['k'], 'ownedKeys-pve': ['p'], autre: ['x'] },
    sales: { regular: [{ id: '1', itemId: 'i', name: 'n', quantity: 1, target: 5 }, { id: 2 }] },
    priceAlerts: null,
    ...patch
  })

test('parseExport : lit et nettoie un fichier de l’appli', () => {
  const d = parseExport(file())
  assert.deepEqual(d.pvp.quests, {
    level: 22,
    faction: 'BEAR',
    done: ['a', 'b'],
    active: ['c']
  })
  assert.deepEqual(d.pvp.hideout?.stationLevels, { s1: 2 })
  assert.deepEqual(d.pvp.hideout?.inventory, { i1: 3 })
  assert.equal(d.pvp.sales?.length, 1)
  assert.equal(d.pvp.gameLog, undefined)
  assert.equal(d.pve.quests, undefined)
  assert.deepEqual(d.lists, { 'ownedKeys-regular': ['k'], 'ownedKeys-pve': ['p'] })
  assert.deepEqual(d.ignored, [])
  assert.equal(d.exportedAt, '2026-12-14T10:00:00.000Z')
})

test('parseExport : accepte un BOM ajouté par un éditeur Windows', () => {
  assert.equal(parseExport(`\uFEFF${file()}`).pvp.quests?.level, 22)
})

test('parseExport : refuse ce qui n’est pas un export lisible', () => {
  assert.throws(() => parseExport(''), /JSON lisible/)
  assert.throws(() => parseExport(file().slice(0, 80)), /JSON lisible/)
  assert.throws(() => parseExport('[1,2]'), /ne vient pas/)
  assert.throws(() => parseExport('{"name":"autre"}'), /ne vient pas/)
  assert.throws(() => parseExport(file({ format: 2 })), /plus récente/)
  assert.throws(
    () => parseExport(file({ pvp: {}, lists: {}, sales: null })),
    /aucune donnée exploitable/
  )
})

test('parseExport : une partie abîmée est signalée, le reste est lu', () => {
  const d = parseExport(
    file({ pvp: { quests: { level: 500, done: [], active: [] }, hideout: 'cassé' } })
  )
  assert.equal(d.pvp.quests?.level, 1)
  assert.equal(d.pvp.hideout, undefined)
  assert.deepEqual(d.ignored, ['planque PvP'])
})

test('listsFor : les listes suivent les modes choisis', () => {
  const lists = { marketFavs: ['m'], 'ownedKeys-regular': ['a'], 'ownedKeys-pve': ['b'] }
  assert.deepEqual(Object.keys(listsFor(lists, { pvp: true, pve: false })), [
    'marketFavs',
    'ownedKeys-regular'
  ])
  assert.deepEqual(listsFor(lists, { pvp: false, pve: false }), {})
})

const current: ModeData = {
  quests: { level: 30, faction: 'USEC', done: ['a', 'z'], active: [] },
  hideout: parseExport(file()).pvp.hideout,
  gameLog: emptyLogData()
}

test('diffMode : gains, pertes et parties absentes du fichier laissées en place', () => {
  const d = diffMode(current, parseExport(file()).pvp)
  assert.deepEqual(d.quests, { gained: ['b'], lost: ['z'] })
  assert.deepEqual(d.active, { gained: ['c'], lost: [] })
  assert.deepEqual(d.story.gained, ['e1'])
  assert.equal(d.loses, true)
  assert.equal(d.identical, false)
  assert.deepEqual(
    d.values.map((v) => `${v.label} ${v.from}>${v.to}`),
    [
      'niveau 30>22',
      'faction USEC>BEAR',
      'ventes suivies 0>1',
      'clés possédées 0>1',
      'détail des ventes actuel>celui du fichier'
    ]
  )
})

test('diffMode : même contenu, ou fichier sans rien pour ce mode', () => {
  assert.equal(diffMode(current, current).identical, true)
  const empty = diffMode(current, {})
  assert.equal(empty.identical, true)
  assert.equal(empty.loses, false)
})

test('diffMode : une zone qui redescend compte comme une perte', () => {
  const d = diffMode(
    { hideout: { ...current.hideout!, stationLevels: { s1: 3 } } },
    { hideout: current.hideout }
  )
  assert.deepEqual(d.stations, [{ id: 's1', from: 3, to: 2 }])
  assert.equal(d.loses, true)
})

test('snapshot : compte ce qui permet de reconnaître sa partie', () => {
  const s = snapshot(parseExport(file()).pvp)
  assert.equal(s.level, 22)
  assert.equal(s.questsDone, 2)
  assert.equal(s.stations, 1)
  assert.equal(s.items, 1)
})

test('diffMode : des listes remplacées sont annoncées et comptent comme une perte', () => {
  const d = diffMode({ ownedKeys: ['k1', 'k2'] }, { ownedKeys: ['k1'] })
  assert.deepEqual(d.values, [{ label: 'clés possédées', from: '2', to: '1' }])
  assert.equal(d.loses, true)
  assert.equal(diffMode({ ownedKeys: ['k1'] }, { ownedKeys: undefined }).identical, true)
})

test('diffMode : un choix d’histoire ou un prix visé différent n’est pas « identique »', () => {
  const story = (v: string): ModeData => ({ story: { done: [], choices: { c: v }, pins: {} } })
  assert.equal(diffMode(story('a'), story('b')).identical, false)
  assert.equal(diffMode(story('a'), story('b')).loses, true)
  const sale = (target: number): ModeData => ({
    sales: [{ id: '1', itemId: 'i', name: 'n', quantity: 1, target, state: null, lastPrice: null }]
  })
  assert.equal(diffMode(sale(5), sale(6)).identical, false)
})

test('parseExport : listes par mode, entrées de journal et de vente abîmées écartées', () => {
  const d = parseExport(
    file({
      pvp: { gameLog: { version: 1, raids: [null, { map: 'x' }], issues: 'non' } },
      sales: { regular: [{ id: '1', itemId: 'i', name: 'n', quantity: null, target: 5 }] }
    })
  )
  assert.deepEqual(d.pvp.ownedKeys, ['k'])
  assert.deepEqual(d.pve.ownedKeys, ['p'])
  assert.equal(d.pvp.gameLog?.raids.length, 1)
  assert.deepEqual(d.pvp.gameLog?.issues, [])
  assert.deepEqual(d.pvp.sales, [])
})
