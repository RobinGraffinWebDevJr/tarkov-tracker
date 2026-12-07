import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  allChoices,
  allSteps,
  CHAPTERS,
  checkUpTo,
  chapterProgress,
  emptyStoryProgress,
  normalizeStoryProgress,
  pathSteps,
  PLACES,
  pendingChoices,
  reachableEndings,
  placeOf,
  setChoice,
  toggleStep
} from './index.ts'
import { setPin } from './model.ts'
import type { StoryBlock, StoryCond } from './model.ts'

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

const ticket = CHAPTERS.find((c) => c.id === 'ticket')!

test('10 chapitres, ordre 1 à 10', () => {
  assert.equal(CHAPTERS.length, 10)
  assert.deepEqual(
    CHAPTERS.map((c) => c.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  )
})

test('ids uniques : étapes, blocs et choix (ils servent de clés de sauvegarde)', () => {
  const ids = new Map<string, string>()
  const add = (id: string, where: string): void => {
    assert.ok(!ids.has(id), `id en double : ${id} (${ids.get(id)} et ${where})`)
    ids.set(id, where)
  }
  for (const c of CHAPTERS) {
    add(c.id, 'chapitre')
    for (const s of allSteps(c)) add(s.id, `étape de ${c.id}`)
    const walk = (blocks: StoryBlock[]): void => {
      for (const b of blocks) {
        add(b.id, `bloc ${b.kind} de ${c.id}`)
        if (b.kind === 'when') walk(b.blocks)
        if (b.kind === 'choice') for (const o of b.options) walk(o.blocks)
      }
    }
    walk(c.blocks)
  }
})

test('chaque id commence par le préfixe de son chapitre', () => {
  for (const c of CHAPTERS) {
    for (const s of allSteps(c)) assert.ok(s.id.startsWith(`${c.id}.`), s.id)
    for (const ch of allChoices(c)) assert.ok(ch.id.startsWith(`${c.id}.`), ch.id)
  }
})

test('lieux : clés connues, et même map que l’étape', () => {
  for (const c of CHAPTERS)
    for (const s of allSteps(c)) {
      if (s.map) assert.ok(MAPS.has(s.map), `${s.id} : map inconnue ${s.map}`)
      if (!s.place) continue
      const place = PLACES[s.place as keyof typeof PLACES]
      assert.ok(place, `${s.id} : lieu inconnu ${s.place}`)
      if (s.map) assert.equal(place.map, s.map, `${s.id} : ${s.place} n'est pas sur ${s.map}`)
    }
  for (const [k, p] of Object.entries(PLACES)) assert.ok(MAPS.has(p.map), k)
})

test('les conditions désignent des choix et options qui existent', () => {
  const choices = new Map<string, Set<string>>()
  for (const c of CHAPTERS)
    for (const ch of allChoices(c)) choices.set(ch.id, new Set(ch.options.map((o) => o.id)))
  const check = (cond: StoryCond, where: string): void => {
    if ('any' in cond) return cond.any.forEach((x) => check(x, where))
    assert.ok(choices.has(cond.choice), `${where} : choix inconnu ${cond.choice}`)
    if ('is' in cond)
      assert.ok(choices.get(cond.choice)!.has(cond.is), `${where} : option ${cond.is}`)
  }
  for (const c of CHAPTERS) {
    const walk = (blocks: StoryBlock[]): void => {
      for (const b of blocks) {
        if (b.kind === 'when') {
          check(b.when, b.id)
          walk(b.blocks)
        } else if (b.kind === 'choice') for (const o of b.options) walk(o.blocks)
      }
    }
    walk(c.blocks)
  }
})

test('Le ticket mène aux 4 fins', () => {
  const endings = new Set(
    allChoices(ticket).flatMap((ch) => ch.options.map((o) => o.ending).filter(Boolean))
  )
  assert.deepEqual([...endings].sort(), ['debtor', 'fallen', 'savior', 'survivor'])
})

test('pathSteps suit les choix : sans choix, aucune branche', () => {
  const ids = pathSteps(ticket, {}).map((s) => s.id)
  assert.ok(ids.includes('ticket.ic1'))
  assert.ok(ids.includes('ticket.escape'))
  assert.ok(!ids.includes('ticket.master-pass'))
  assert.ok(!ids.includes('ticket.lk-access'), 'branche mallette remise : choix fs.case pas fait')
  assert.deepEqual(pendingChoices(ticket, {}), ['ticket.kerman'])
})

test('chemin Sauveur avec mallette remise', () => {
  const choices = {
    'fs.case': 'give',
    'ticket.kerman': 'accept',
    'ticket.dirt': 'agree',
    'ticket.majors': 'all'
  }
  const ids = pathSteps(ticket, choices).map((s) => s.id)
  for (const id of [
    'ticket.lk-access',
    'ticket.master-pass',
    'ticket.ic3',
    'ticket.fence-woods',
    'ticket.escape'
  ])
    assert.ok(ids.includes(id), id)
  for (const id of ['ticket.fallen-electronics', 'ticket.pay-500m', 'ticket.100-tags'])
    assert.ok(!ids.includes(id), id)
  assert.deepEqual(pendingChoices(ticket, choices), [])
})

test('chemin Survivant avec mallette gardée : 500 M et le délai de 72 h reste à renseigner', () => {
  const choices = { 'fs.case': 'keep', 'ticket.kerman': 'refuse' }
  const ids = pathSteps(ticket, choices).map((s) => s.id)
  assert.ok(ids.includes('ticket.pay-500m'))
  assert.ok(!ids.includes('ticket.pay-300m'))
  assert.ok(!ids.includes('ticket.lk-access'))
  assert.deepEqual(pendingChoices(ticket, choices), ['ticket.prapor72'])
})

test('Boreas : la branche Prapor dépend de Tombé du ciel', () => {
  const boreas = CHAPTERS.find((c) => c.id === 'boreas')!
  const none = pathSteps(boreas, {}).map((s) => s.id)
  assert.ok(none.includes('boreas.reserve-30'))
  const kept = pathSteps(boreas, { 'fs.case': 'keep' }).map((s) => s.id)
  assert.ok(kept.includes('boreas.filters'))
  assert.ok(!kept.includes('boreas.reserve-30'))
})

test('progression : statut, prochaine étape, étapes facultatives exclues', () => {
  const fs = CHAPTERS.find((c) => c.id === 'fs')!
  let p = emptyStoryProgress()
  let pr = chapterProgress(fs, p)
  assert.equal(pr.status, 'todo')
  assert.equal(pr.next?.id, 'fs.locate-plane')
  assert.equal(pr.pending, 1)
  p = toggleStep(p, 'fs.locate-plane', true)
  p = toggleStep(p, 'fs.pay-therapist', true)
  pr = chapterProgress(fs, p)
  assert.equal(pr.status, 'started')
  assert.equal(pr.done, 1)
  for (const s of pathSteps(fs, {})) if (!s.optional) p = toggleStep(p, s.id, true)
  assert.equal(chapterProgress(fs, p).status, 'started', 'le choix final reste à faire')
  p = setChoice(p, 'fs.case', 'keep')
  assert.equal(chapterProgress(fs, p).status, 'started')
  p = toggleStep(p, 'fs.keep-case', true)
  assert.equal(chapterProgress(fs, p).status, 'done')
  p = setChoice(p, 'fs.case', null)
  assert.equal(chapterProgress(fs, p).status, 'started')
  assert.ok(p.done.includes('fs.keep-case'), 'effacer un choix ne décoche rien')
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

test('reachableEndings : les fins se ferment au fil des choix', () => {
  assert.deepEqual(reachableEndings(ticket, {}), ['savior', 'debtor', 'survivor', 'fallen'])
  assert.deepEqual(reachableEndings(ticket, { 'ticket.kerman': 'refuse' }), ['survivor'])
  assert.deepEqual(reachableEndings(ticket, { 'ticket.kerman': 'accept' }), [
    'savior',
    'debtor',
    'fallen'
  ])
  assert.deepEqual(
    reachableEndings(ticket, {
      'ticket.kerman': 'accept',
      'ticket.dirt': 'agree',
      'ticket.majors': 'stop2'
    }),
    ['debtor']
  )
})

test('checkUpTo coche le chemin jusqu’à l’étape, sans les facultatives d’avant', () => {
  const fs = CHAPTERS.find((c) => c.id === 'fs')!
  const p = checkUpTo(fs, emptyStoryProgress(), 'fs.get-gwagon-usb')
  assert.deepEqual(p.done, [
    'fs.locate-plane',
    'fs.ask-prapor',
    'fs.prapor-ll2',
    'fs.ask-traders',
    'fs.get-gwagon-usb'
  ])
  assert.equal(checkUpTo(fs, p, 'inconnue'), p)
})

test('toggleStep, setChoice : décocher et effacer un choix', () => {
  let p = toggleStep(emptyStoryProgress(), 'a', true)
  p = toggleStep(p, 'a', false)
  assert.deepEqual(p.done, [])
  p = setChoice(p, 'c', 'x')
  assert.equal(p.choices.c, 'x')
  p = setChoice(p, 'c', null)
  assert.equal('c' in p.choices, false)
})

test('setPin : poser puis retirer une épingle', () => {
  let p = setPin(emptyStoryProgress(), 's1', { map: 'customs', x: 1, z: 2 })
  assert.deepEqual(p.pins.s1, { map: 'customs', x: 1, z: 2 })
  p = setPin(p, 's1', null)
  assert.equal('s1' in p.pins, false)
})

test('placeOf : lieu connu, inconnu ou absent', () => {
  assert.ok(placeOf('labyrinth:torture'))
  assert.equal(placeOf('nope'), null)
  assert.equal(placeOf('constructor'), null)
  assert.equal(placeOf(undefined), null)
})
