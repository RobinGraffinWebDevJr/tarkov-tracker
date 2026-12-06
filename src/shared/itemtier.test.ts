import { test } from 'node:test'
import assert from 'node:assert/strict'
import { armorLevel, itemTier, penetrationLevel } from './itemtier.ts'

test('armorLevel : 1 à 6 seulement, y compris en texte', () => {
  assert.equal(armorLevel(4), 4)
  assert.equal(armorLevel('5'), 5)
  assert.equal(armorLevel(0), null)
  assert.equal(armorLevel('0'), null)
  assert.equal(armorLevel(7), null)
  assert.equal(armorLevel(undefined), null)
  assert.equal(armorLevel(null), null)
})

test('penetrationLevel : paliers par dizaine, plafonné à 6', () => {
  assert.equal(penetrationLevel(9), null)
  assert.equal(penetrationLevel(10), 1)
  assert.equal(penetrationLevel(31), 3)
  assert.equal(penetrationLevel(59), 5)
  assert.equal(penetrationLevel(60), 6)
  assert.equal(penetrationLevel(110), 6)
  assert.equal(penetrationLevel(null), null)
})

test('itemTier : armure, munition, rien', () => {
  assert.deepEqual(itemTier({ armorClass: 6 })?.label, 'Cl. 6')
  const ammo = itemTier({ penetration: 44, damage: 60 })
  assert.equal(ammo?.kind, 'ammo')
  assert.equal(ammo?.label, 'P4')
  assert.match(ammo?.title ?? '', /60 dégâts/)
  assert.match(itemTier({ penetration: 20, damage: 8, projectileCount: 8 })?.title ?? '', /×8/)
  assert.equal(itemTier({ armorClass: 0 }), null)
  assert.equal(itemTier({}), null)
})
