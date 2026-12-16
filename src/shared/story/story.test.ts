import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CHAPTERS,
  emptyStoryProgress,
  isChapterDone,
  normalizeStoryProgress,
  PLACES,
  placeOf,
  storyCount,
  toggleChapter
} from './index.ts'

const MAPS = new Set([
  'customs',
  'factory',
  'ground-zero',
  'interchange',
  'lighthouse',
  'reserve',
  'shoreline',
  'streets-of-tarkov',
  'terminal',
  'the-lab',
  'the-labyrinth',
  'icebreaker',
  'woods'
])

test('10 chapitres, ordre 1 à 10, ids uniques', () => {
  assert.equal(CHAPTERS.length, 10)
  assert.deepEqual(
    CHAPTERS.map((c) => c.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  )
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 10)
})

test('chapitres : nom, lien wiki, maps et lieux connus', () => {
  for (const c of CHAPTERS) {
    assert.ok(c.name && c.nameEn, c.id)
    assert.match(c.wiki, /^https:\/\/escapefromtarkov\.fandom\.com\/wiki\//)
    for (const m of c.maps) assert.ok(MAPS.has(m), `${c.id} : map inconnue ${m}`)
    for (const k of c.places) {
      const place = PLACES[k as keyof typeof PLACES]
      assert.ok(place, `${c.id} : lieu inconnu ${k}`)
      assert.ok(c.maps.includes(place.map), `${c.id} : ${k} n'est pas sur une map du chapitre`)
    }
  }
  for (const [k, p] of Object.entries(PLACES)) assert.ok(MAPS.has(p.map), k)
})

test('progression par chapitre : cocher, décocher, ids inconnus ignorés', () => {
  let p = emptyStoryProgress()
  assert.deepEqual(storyCount(CHAPTERS, p), { done: 0, total: 10 })
  p = toggleChapter(p, 'fs', true)
  assert.ok(
    isChapterDone(
      CHAPTERS.find((c) => c.id === 'fs')!,
      p
    )
  )
  // anciens ids d'étapes d'une version précédente : ignorés
  p = { ...p, done: [...p.done, 'fs.locate-plane', 'ticket.ic1'] }
  assert.deepEqual(storyCount(CHAPTERS, p), { done: 1, total: 10 })
  p = toggleChapter(p, 'fs', false)
  assert.deepEqual(storyCount(CHAPTERS, p), { done: 0, total: 10 })
})

test('normalizeStoryProgress écarte les valeurs invalides', () => {
  const p = normalizeStoryProgress({
    done: ['a', 3, null],
    choices: { x: 'y', z: 4 },
    pins: { ok: { map: 'woods', x: 1, z: 2 }, bad: { map: 'woods', x: 'n' }, nul: null }
  })
  assert.deepEqual(p, {
    done: ['a'],
    choices: { x: 'y' },
    pins: { ok: { map: 'woods', x: 1, z: 2 } }
  })
  assert.deepEqual(normalizeStoryProgress(undefined), emptyStoryProgress())
})

test('placeOf : lieu connu, inconnu ou absent', () => {
  assert.ok(placeOf('labyrinth:torture'))
  assert.equal(placeOf('nope'), null)
  assert.equal(placeOf('constructor'), null)
  assert.equal(placeOf(undefined), null)
})
