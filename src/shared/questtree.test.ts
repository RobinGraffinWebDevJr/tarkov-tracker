import { test } from 'node:test'
import assert from 'node:assert/strict'
import { goalProgress, questTree, unlocksOf, type QuestNode } from './questtree.ts'
import type { Quest } from './types'

const q = (id: string, after: string[] = [], kappa = false, minLevel = 1): Quest => ({
  id,
  name: id,
  traderId: 't',
  minLevel,
  faction: 'Any',
  kappa,
  lightkeeper: false,
  wiki: null,
  map: null,
  requires: after.map((a) => ({ id: a, status: ['complete'] })),
  objectives: []
})

const shape = (nodes: QuestNode[]): unknown[] =>
  nodes.map((n) => [n.quest.id, shape(n.children), ...n.alsoAfter.map((a) => a.id)])
const count = (nodes: QuestNode[]): number => nodes.reduce((n, x) => n + 1 + count(x.children), 0)

test('unlocksOf : les quêtes que chacune débloque', () => {
  const map = unlocksOf([q('a'), q('b', ['a']), q('c', ['a'])])
  assert.deepEqual(
    map.get('a')!.map((x) => x.id),
    ['b', 'c']
  )
  assert.equal(map.get('c'), undefined)
})

test('goalProgress : seules les quêtes de l’objectif comptent', () => {
  const quests = [q('a', [], true), q('b', [], true), q('c')]
  assert.deepEqual(goalProgress(quests, new Set(['a', 'c']), 'kappa'), { done: 1, total: 2 })
  assert.deepEqual(goalProgress(quests, new Set(), 'lightkeeper'), { done: 0, total: 0 })
})

test('questTree : sous la quête requise la plus avancée, les autres notées à part', () => {
  const tree = questTree([q('a'), q('x'), q('b', ['a']), q('c', ['x', 'b'])], () => true)
  assert.deepEqual(shape(tree), [
    ['a', [['b', [['c', [], 'x']]]]],
    ['x', []]
  ])
})

test('questTree : une quête écartée est traversée', () => {
  const tree = questTree([q('a', [], true), q('b', ['a']), q('c', ['b'], true)], (x) => x.kappa)
  assert.deepEqual(shape(tree), [['a', [['c', []]]]])
})

test('questTree : rangé par niveau puis nom', () => {
  const tree = questTree([q('z', [], false, 1), q('a', [], false, 10)], () => true)
  assert.deepEqual(
    tree.map((n) => n.quest.id),
    ['z', 'a']
  )
})

test('questTree : un cycle ou une quête inconnue ne fait disparaître personne', () => {
  assert.equal(count(questTree([q('a', ['b']), q('b', ['a'])], () => true)), 2)
  assert.equal(count(questTree([q('a', ['c']), q('b', ['a']), q('c', ['b'])], () => true)), 3)
  assert.equal(count(questTree([q('a', ['fantome'])], () => true)), 1)
})

test('questTree : des chaînes qui se recroisent restent rapides', () => {
  // 40 étages de deux quêtes, chacune exigeant les deux d'avant : 2^40 chemins sans mémorisation
  const quests = [q('a0'), q('b0')]
  for (let i = 1; i <= 40; i++)
    for (const side of ['a', 'b']) quests.push(q(`${side}${i}`, [`a${i - 1}`, `b${i - 1}`]))
  const started = Date.now()
  const tree = questTree(quests, (x) => x.id === 'a0' || x.id === 'a40')
  assert.deepEqual(shape(tree), [['a0', [['a40', []]]]])
  assert.ok(Date.now() - started < 500)
})
