import { test } from 'node:test'
import assert from 'node:assert/strict'
import { obsoleteCaches } from './caches.ts'

test('obsoleteCaches : anciens caches repérés, caches courants et autres fichiers gardés', () => {
  const names = [
    'prices-cache-regular.json',
    'prices-cache-v2-regular.json',
    'prices-cache-v3-regular.json',
    'quests-cache-pve.json',
    'quests-cache-v1-pve.json',
    'quests-cache-v2-regular.json',
    'quests-cache-v3-regular.json',
    'quests-cache-v4-regular.json',
    'quests-cache-v5-regular.json',
    'quests-cache-v7-regular.json',
    'quests-cache-v8-regular.json',
    'maps-cache-v3-pve.json',
    'maps-cache-v4-pve.json',
    'maps-cache-v8-pve.json',
    'maps-cache-v9-pve.json',
    'hideout-cache-regular.json',
    'changelog-cache-v1.json',
    'changelog-cache-v2.json',
    'gamelog-settings.json'
  ]
  assert.deepEqual(obsoleteCaches(names), [
    'prices-cache-regular.json',
    'prices-cache-v2-regular.json',
    'quests-cache-pve.json',
    'quests-cache-v1-pve.json',
    'quests-cache-v2-regular.json',
    'quests-cache-v3-regular.json',
    'quests-cache-v4-regular.json',
    'quests-cache-v5-regular.json',
    'quests-cache-v7-regular.json',
    'maps-cache-v3-pve.json',
    'maps-cache-v4-pve.json',
    'maps-cache-v8-pve.json',
    'changelog-cache-v1.json'
  ])
})
