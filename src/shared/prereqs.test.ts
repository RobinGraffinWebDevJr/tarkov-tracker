import { test } from 'node:test'
import assert from 'node:assert/strict'
import { levelPrereqs } from './prereqs.ts'
import { emptyProgress, type HideoutLevel, type HideoutStation } from './types.ts'

const gen: HideoutStation = { id: 'gen', name: 'Générateur', imageLink: null, levels: [] }
const level: HideoutLevel = {
  level: 3,
  requirements: [],
  time: 0,
  stationReqs: [{ stationId: 'gen', level: 2 }],
  traderReqs: [{ trader: 'Intendant', level: 2 }],
  skillReqs: [{ skill: 'Endurance', level: 1 }]
}

test('levelPrereqs : zone avec état, marchand et compétence sans état', () => {
  const none = levelPrereqs(level, [gen], emptyProgress())
  assert.deepEqual(
    none.map((p) => [p.kind, p.label, p.met]),
    [
      ['zone', 'Générateur niveau 2', false],
      ['trader', 'Intendant niveau 2', null],
      ['skill', 'Endurance niveau 1', null]
    ]
  )
  const done = levelPrereqs(level, [gen], { ...emptyProgress(), stationLevels: { gen: 2 } })
  assert.equal(done[0].met, true)
})
