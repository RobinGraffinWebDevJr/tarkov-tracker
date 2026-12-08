import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseOcrOutput } from './ocrparse.ts'

test('sortie complète', () => {
  const r = parseOcrOutput('00000\tGPU\n00001\tCâble rouge\n', 2)
  assert.deepEqual(r, { reads: ['GPU', 'Câble rouge'], done: 2 })
})

test('sortie coupée au milieu : les lectures déjà faites sont gardées, le reste est vide', () => {
  const r = parseOcrOutput('00000\tGPU\n00001\tCâble rouge\n00002\tVis', 5)
  assert.deepEqual(r.reads, ['GPU', 'Câble rouge', 'Vis', '', ''])
  assert.equal(r.done, 3)
})

test('lignes invalides ou hors limites ignorées, fins de ligne Windows acceptées', () => {
  const r = parseOcrOutput('abc\r\n00001\tX\r\n99999\tY\r\nsans tabulation\r\n', 3)
  assert.deepEqual(r, { reads: ['', 'X', ''], done: 1 })
})

test('image sans texte lu : ligne vide mais comptée comme faite', () => {
  assert.deepEqual(parseOcrOutput('00000\t\n', 1), { reads: [''], done: 1 })
})
