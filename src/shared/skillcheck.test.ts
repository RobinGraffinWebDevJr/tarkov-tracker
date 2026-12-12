import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MASTERY_CATEGORIES, SKILLS } from './skills.ts'
import {
  SKILLS_NOT_LISTED,
  SKILL_API_ALIAS,
  compareMastery,
  compareSkills,
  type ApiMastery
} from './skillcheck.ts'

const sk = (n: string): { id: string; normalizedName: string } => ({ id: n, normalizedName: n })

test('compareSkills : alias, compétences écartées connues, nouvelle compétence, compétence disparue', () => {
  const api = [
    sk('endurance'),
    sk('smgs-x'),
    sk('submachine-guns'),
    sk('lockpicking'),
    sk('inedite')
  ]
  const d = compareSkills(['endurance', 'smgs', 'vieille'], api)
  assert.deepEqual(d.newInApi, ['smgs-x', 'inedite'])
  assert.deepEqual(d.goneFromApi, ['vieille'])
})

test('compareSkills : tout concordant → aucun écart', () => {
  assert.deepEqual(compareSkills(['bolt-action'], [sk('bolt-action-rifles')]), {
    newInApi: [],
    goneFromApi: []
  })
})

test('alias et écartées : pas de doublon ni de recoupement avec nos identifiants', () => {
  const ours = new Set(SKILLS.map((s) => s.id))
  for (const n of SKILLS_NOT_LISTED) assert.ok(!ours.has(n), n)
  for (const target of Object.values(SKILL_API_ALIAS)) assert.ok(!ours.has(target), target)
  assert.equal(new Set(SKILLS_NOT_LISTED).size, SKILLS_NOT_LISTED.length)
})

const api: ApiMastery[] = [
  { id: 'SR25', weapons: ['w1'], level2: 350, level3: 500 },
  { id: 'M4', weapons: ['w2'], level2: 1600, level3: 2000 }
]
const names = { 'w1 ShortName': 'SR-25', 'w2 ShortName': 'M4A1', 'w2 Name': 'Colt M4A1 5.56x45' }

test('compareMastery : seuils différents signalés, association par identifiant ou nom court', () => {
  const r = compareMastery(
    [
      { name: 'SR-25', level2: 350, level3: 300 },
      { name: 'M4A1', level2: 1600, level3: 2000 },
      { name: 'Inconnue', level2: 1, level3: 2 }
    ],
    api,
    names
  )
  assert.deepEqual(r.diffs, ['SR-25 : ici 350/300, API 350/500'])
  assert.deepEqual(r.unmatched, ['Inconnue'])
})

test('compareMastery : association par l’identifiant du groupe sans noms d’objets', () => {
  assert.deepEqual(compareMastery([{ name: 'SR25', level2: 350, level3: 500 }], api, {}), {
    diffs: [],
    unmatched: []
  })
})

test('maîtrise d’armes : le niveau 3 demande toujours plus d’EXP que le niveau 2', () => {
  for (const c of MASTERY_CATEGORIES)
    for (const w of c.weapons) assert.ok(w.level3 > w.level2, `${c.id} / ${w.name}`)
})
