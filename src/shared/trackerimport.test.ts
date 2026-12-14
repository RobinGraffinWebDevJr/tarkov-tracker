import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isTrackerProgress, mergeTrackerProgress, tokenMode } from './trackerimport.ts'
import { emptyProgress, emptyQuestProgress } from './types.ts'

const remote = {
  tasksProgress: [
    { id: 'a', complete: true },
    { id: 'b', complete: true, failed: true },
    { id: 'c', complete: true, invalid: true },
    { id: 'd', complete: false, active: true },
    { id: 'e', complete: true }
  ],
  hideoutModulesProgress: [
    { id: 's1-1', complete: true },
    { id: 's1-3', complete: true },
    { id: 's2-1', complete: true },
    { id: 's3-2', complete: false }
  ],
  playerLevel: 24,
  pmcFaction: 'BEAR'
}

test('tokenMode : le préfixe choisit la progression, le reste est refusé', () => {
  assert.equal(tokenMode('PVP_abc'), 'regular')
  assert.equal(tokenMode('PVE_abc'), 'pve')
  assert.throws(() => tokenMode('SZN_abc'), /saison/)
  assert.throws(() => tokenMode('tt_abc'), /tarkovtracker\.org/)
})

test('mergeTrackerProgress : ajoute sans rien décocher, ignore « active »', () => {
  const quests = { ...emptyQuestProgress(), done: ['x', 'e'], active: ['a', 'b', 'f'] }
  const hideout = { ...emptyProgress(), stationLevels: { s2: 2 }, inventory: { item: 4 } }
  const m = mergeTrackerProgress(remote, 'pve', quests, hideout)
  assert.deepEqual(m.quests.done, ['x', 'e', 'a'])
  assert.deepEqual(m.quests.active, ['f'])
  assert.deepEqual(m.hideout.stationLevels, { s1: 3, s2: 2 })
  assert.deepEqual(m.hideout.inventory, { item: 4 })
  assert.deepEqual(m.result, {
    mode: 'pve',
    questsAdded: 1,
    stationsRaised: 1,
    level: 24,
    faction: 'BEAR'
  })
})

test('mergeTrackerProgress : niveau et faction illisibles, on garde les nôtres', () => {
  const m = mergeTrackerProgress(
    { ...remote, playerLevel: 0, pmcFaction: '' },
    'regular',
    { ...emptyQuestProgress(), level: 12, faction: 'BEAR' },
    emptyProgress()
  )
  assert.equal(m.quests.level, 12)
  assert.equal(m.quests.faction, 'BEAR')
})

test('isTrackerProgress : une réponse sans les deux listes est refusée', () => {
  assert.equal(isTrackerProgress(remote), true)
  assert.equal(isTrackerProgress({ tasksProgress: [] }), false)
  assert.equal(isTrackerProgress(null), false)
})
