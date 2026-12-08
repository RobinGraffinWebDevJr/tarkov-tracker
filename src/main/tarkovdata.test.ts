import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toRewards, type RawRewards } from '../shared/questrewards.ts'
import { SKILL_FR } from '../shared/skillnames.ts'

/**
 * Surveille la forme des données de json.tarkov.dev dont dépendent les clés, le loot et les
 * récompenses : si l'API change, ce test le dit avant que l'appli n'affiche des vides.
 * Sans réseau, il est ignoré plutôt que de casser la suite.
 */
const BASE = 'https://json.tarkov.dev'
const get = async <T>(path: string): Promise<T | null> => {
  try {
    const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
    return res.ok ? ((await res.json()) as { data: T }).data : null
  } catch {
    return null
  }
}

interface Item {
  id: string
  normalizedName: string
  types?: string[]
}
interface RawMapData {
  normalizedName: string
  locks?: { key: string; position: { x: number; y: number; z: number } }[]
  lootLoose?: { position: object; items: string[] }[]
  lootContainers?: { lootContainer: string; position: object }[]
}
interface Task {
  experience?: number
  finishRewards?: RawRewards & { skillLevelReward?: { skill: string }[] }
}

for (const mode of ['regular', 'pve']) {
  test(`${mode} : cartes, clés et loot ont la forme attendue`, async (t) => {
    const [maps, items] = await Promise.all([
      get<{ maps: Record<string, RawMapData> } | Record<string, RawMapData>>(`${mode}/maps`),
      get<{ items: Record<string, Item> }>(`${mode}/items`)
    ])
    if (!maps || !items) return t.skip('tarkov.dev injoignable')
    const list = Object.values('maps' in maps ? (maps.maps as Record<string, RawMapData>) : maps)
    assert.ok(list.length >= 10, `${list.length} cartes seulement`)
    for (const m of list) {
      for (const f of ['locks', 'lootLoose', 'lootContainers'] as const)
        assert.ok(Array.isArray(m[f]), `${m.normalizedName} : champ ${f} absent`)
    }
    assert.ok(
      list.some((m) => (m.lootLoose ?? []).length > 100),
      'plus aucun loot au sol'
    )

    const keys = Object.values(items.items).filter((i) => i.types?.includes('keys'))
    assert.ok(keys.length >= 200, `${keys.length} clés seulement`)
    const marked = keys.filter((k) => k.normalizedName.includes('marked'))
    assert.ok(marked.length >= 7, `${marked.length} clés marquées seulement`)
    const locked = new Set(list.flatMap((m) => (m.locks ?? []).map((l) => l.key)))
    const sansPorte = marked.filter((k) => !locked.has(k.id)).map((k) => k.normalizedName)
    assert.deepEqual(sansPorte, [], 'clés marquées sans porte connue')
    assert.ok(
      Object.values(items.items).some((i) => i.types?.includes('markedOnly')),
      'plus aucun objet « markedOnly »'
    )
  })

  test(`${mode} : récompenses de quêtes converties et compétences traduites`, async (t) => {
    const [tasksData, itemsFr, traders, tradersFr] = await Promise.all([
      get<{ tasks: Record<string, Task> }>(`${mode}/tasks`),
      get<Record<string, string>>(`${mode}/items_fr`),
      get<Record<string, { name: string }>>(`${mode}/traders`),
      get<Record<string, string>>(`${mode}/traders_fr`)
    ])
    if (!tasksData || !itemsFr || !traders || !tradersFr) return t.skip('tarkov.dev injoignable')
    const names = {
      item: (id: string): string => itemsFr[`${id} Name`] ?? '',
      trader: (id: string): string => (traders[id] ? (tradersFr[traders[id].name] ?? '') : '')
    }
    const tasks = Object.values(tasksData.tasks)
    const lost: number[] = []
    const unknownSkills = new Set<string>()
    tasks.forEach((q, i) => {
      const f = q.finishRewards ?? {}
      const has =
        q.experience ||
        [
          'items',
          'traderStanding',
          'skillLevelReward',
          'offerUnlock',
          'craftUnlock',
          'traderUnlock'
        ].some((k) => ((f as Record<string, unknown[]>)[k] ?? []).length)
      if (has && !toRewards(q.finishRewards, q.experience, names)) lost.push(i)
      for (const s of f.skillLevelReward ?? []) if (!SKILL_FR[s.skill]) unknownSkills.add(s.skill)
    })
    assert.deepEqual(lost, [], 'quêtes avec récompenses perdues à la conversion')
    assert.deepEqual([...unknownSkills], [], 'compétences sans nom français')
    assert.ok(tasks.filter((q) => q.experience).length > tasks.length * 0.8)
  })
}
