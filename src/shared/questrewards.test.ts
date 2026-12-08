import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toRewards } from './questrewards.ts'

const names = {
  item: (id: string) => ({ a: 'Roubles', b: 'Gilet', c: 'MP-133' })[id] ?? '',
  trader: (id: string) => ({ t1: 'Mécano', t2: 'Skier' })[id] ?? '',
  station: (id: string) => ({ s1: 'Établi' })[id] ?? ''
}

test('toRewards : XP, objets, réputation, compétence et déblocages en français', () => {
  const r = toRewards(
    {
      items: [
        { item: 'a', count: 80000 },
        { item: 'zz', count: 1 }
      ],
      traderStanding: [
        { trader: 't1', standing: 0.02 },
        { trader: 't2', standing: 0 }
      ],
      skillLevelReward: [{ skill: 'Endurance', level: 2 }],
      offerUnlock: [{ item: 'c', trader: 't1', level: 2 }],
      craftUnlock: [
        { item: 'b', level: 1, station: 's1' },
        { item: 'c', level: 2, station: 'inconnue' }
      ]
    },
    4000,
    names
  )
  assert.deepEqual(r, {
    xp: 4000,
    items: [{ name: 'Roubles', count: 80000 }],
    standing: [{ trader: 'Mécano', value: 0.02 }],
    skills: [{ skill: 'Endurance', level: 2 }],
    unlocks: [
      'MP-133 chez Mécano (niveau 2)',
      'Recette : Gilet (Établi niveau 1)',
      'Recette : MP-133'
    ]
  })
})

test('toRewards : rien à montrer → undefined', () => {
  assert.equal(toRewards({ items: [], traderStanding: [] }, 0, names), undefined)
  assert.equal(toRewards(undefined, undefined, names), undefined)
})
