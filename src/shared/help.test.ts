import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseInline, parseMarkdown } from './markdown.ts'
import { NAV } from './nav.ts'

const guide = readFileSync(new URL('../../docs/utilisation.md', import.meta.url), 'utf-8')
const titles = parseMarkdown(guide).flatMap((b) => (b.kind === 'heading' ? [b.text] : []))

test('le guide a une section pour chaque onglet', () => {
  const missing = NAV.flatMap((g) => g.items)
    .filter(([id]) => id !== 'help')
    .map(([, label]) => label)
    .filter((label) => !titles.some((t) => t.toLowerCase().includes(label.toLowerCase())))
  assert.deepEqual(missing, [])
})

test('parseMarkdown : titres, listes sur plusieurs lignes, tableaux, code', () => {
  assert.deepEqual(
    parseMarkdown(
      '## T\n\nun\ndeux\n\n- a\n  suite\n- b\n\n| x | y |\n| - | - |\n| 1 | 2 |\n\n```\nz\n```'
    ),
    [
      { kind: 'heading', level: 2, text: 'T' },
      { kind: 'paragraph', text: 'un deux' },
      { kind: 'list', ordered: false, items: ['a suite', 'b'] },
      { kind: 'table', head: ['x', 'y'], rows: [['1', '2']] },
      { kind: 'code', text: 'z' }
    ]
  )
})

test('parseInline : gras, code, liens ; un nom_de_fichier reste entier', () => {
  assert.deepEqual(
    parseInline('a **b** `c` [d](https://e) f_g_h').map((i) => `${i.kind}:${i.text}`),
    ['text:a ', 'bold:b', 'text: ', 'code:c', 'text: ', 'link:d', 'text: f_g_h']
  )
})
