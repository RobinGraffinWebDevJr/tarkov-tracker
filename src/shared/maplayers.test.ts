import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultLayers } from './maplayers.ts'

test('defaultLayers : à l’ouverture, seuls les extracts PMC et co-op sont cochés', () => {
  assert.deepEqual(defaultLayers(), {
    pmc: true,
    scav: false,
    shared: true,
    transits: false,
    quests: false,
    route: false,
    story: false,
    spawn: false,
    labels: true
  })
  assert.deepEqual(defaultLayers({}), defaultLayers())
})

test('defaultLayers : ouverte depuis une quête ou une étape, ce calque est coché d’office', () => {
  assert.equal(defaultLayers({ quest: 'q1' }).quests, true)
  assert.equal(defaultLayers({ quest: 'q1' }).story, false)
  assert.equal(defaultLayers({ story: 's1' }).story, true)
  assert.equal(defaultLayers({ story: 's1' }).quests, false)
})

test('defaultLayers : en raid, les extracts Scav restent visibles', () => {
  assert.equal(defaultLayers({ raid: true }).scav, true)
  assert.equal(defaultLayers({ raid: false }).scav, false)
  assert.equal(defaultLayers({ raid: true }).spawn, true)
})

test('defaultLayers : ouverte depuis le Parcours, le tracé et les quêtes sont cochés d’office', () => {
  const l = defaultLayers({ route: true })
  assert.equal(l.route, true)
  assert.equal(l.quests, true)
  assert.equal(defaultLayers({ quest: 'q1' }).route, false)
})
