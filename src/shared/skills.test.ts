import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HIDEOUT_MODIFIERS,
  LEVELING_SPEED,
  MASTERY_CATEGORIES,
  MASTERY_RULES,
  SKILL_CATEGORIES,
  SKILL_RULES,
  SKILLS
} from './skills.ts'
import { ELITE_LEVEL, pointsBetween, pointsForLevel, searchSkills } from './skillcalc.ts'

test('compétences : identifiants uniques, catégories connues, champs renseignés', () => {
  const ids = SKILLS.map((s) => s.id)
  assert.equal(new Set(ids).size, ids.length)
  const cats = new Set(SKILL_CATEGORIES.map((c) => c.id))
  for (const s of SKILLS) {
    assert.ok(cats.has(s.category), s.id)
    assert.ok(s.name && s.summary, s.id)
    assert.ok(s.effects.length > 0, `${s.id} : effets`)
    assert.match(s.wiki, /^https:\/\/escapefromtarkov\.fandom\.com\/wiki\//)
  }
  for (const c of SKILL_CATEGORIES)
    assert.ok(
      SKILLS.some((s) => s.category === c.id),
      c.id
    )
})

test('compétences : le métabolisme et la santé sont expliqués', () => {
  const m = SKILLS.find((s) => s.id === 'metabolism')!
  assert.match(m.summary, /manger et boire/i)
  assert.ok(SKILLS.find((s) => s.id === 'health'))
})

test('maîtrise d’armes : catégories liées à une compétence, EXP positives', () => {
  const skillIds = new Set(SKILLS.map((s) => s.id))
  const ids = MASTERY_CATEGORIES.map((c) => c.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const c of MASTERY_CATEGORIES) {
    assert.ok(skillIds.has(c.skillId), `${c.id} : compétence ${c.skillId}`)
    assert.ok(c.weapons.length > 0, c.id)
    for (const w of c.weapons) {
      assert.ok(w.name, c.id)
      assert.ok(w.level2 > 0 && w.level3 > 0, `${c.id} / ${w.name}`)
    }
  }
  assert.ok(MASTERY_CATEGORIES.reduce((n, c) => n + c.weapons.length, 0) >= 90)
  assert.ok(MASTERY_RULES.length > 0 && SKILL_RULES.length > 0 && HIDEOUT_MODIFIERS.length > 0)
})

test('vitesse de progression : 129 % puis décroissance', () => {
  assert.equal(LEVELING_SPEED[0].percent, 129)
  for (let i = 2; i < LEVELING_SPEED.length; i++)
    assert.ok(LEVELING_SPEED[i].percent < LEVELING_SPEED[i - 1].percent)
})

test('pointsForLevel : 10 par niveau, plafonné à 100', () => {
  assert.equal(pointsForLevel(0), 0)
  assert.equal(pointsForLevel(1.5), 0)
  assert.equal(pointsForLevel(1), 10)
  assert.equal(pointsForLevel(5), 50)
  assert.equal(pointsForLevel(10), 100)
  assert.equal(pointsForLevel(51), 100)
})

test('pointsBetween : somme des niveaux, bornes respectées', () => {
  assert.equal(pointsBetween(0, 1), 10)
  assert.equal(pointsBetween(0, 3), 60)
  assert.equal(pointsBetween(0, ELITE_LEVEL), 4650)
  assert.equal(pointsBetween(50, 51), 100)
  assert.equal(pointsBetween(10, 5), 0)
  assert.equal(pointsBetween(-5, 99), 4650)
})

test('searchSkills : texte sans accents, catégorie, vide = tout', () => {
  assert.equal(searchSkills('').length, SKILLS.length)
  assert.ok(searchSkills('metabolisme').some((s) => s.id === 'metabolism'))
  assert.ok(searchSkills('  FOUILLE  ').some((s) => s.id === 'search'))
  assert.ok(searchSkills('recul', 'combat').every((s) => s.category === 'combat'))
  assert.equal(searchSkills('recul', 'mental').length, 0)
  assert.equal(searchSkills('zzzzz').length, 0)
})
