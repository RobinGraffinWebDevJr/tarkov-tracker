import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bossIcons, isPortraitUrl } from './bossicons.ts'

test('bossIcons : un boss par nom, gardes et infectés écartés, noms français', () => {
  const A = 'https://assets.tarkov.dev/'
  const list = bossIcons(
    [
      { name: 'k', normalizedName: 'knight', imagePortraitLink: `${A}knight-portrait.png` },
      { name: 'k', normalizedName: 'knight', imagePortraitLink: `${A}knight-portrait.png` },
      {
        name: 'g',
        normalizedName: 'reshala-guard',
        imagePortraitLink: `${A}reshala-guard-portrait.webp`
      },
      { name: 'i', normalizedName: 'infected', imagePortraitLink: `${A}unknown-npc-portrait.webp` },
      { name: 'a', normalizedName: 'af', imagePortraitLink: `${A}af-portrait.webp` },
      { name: 'r', normalizedName: 'reshala', imagePortraitLink: `${A}reshala-portrait.webp` },
      { name: 't', normalizedName: 'tagilla', imagePortraitLink: 'https://ailleurs.example/t.png' },
      { name: 'x', normalizedName: 'sans-image', imagePortraitLink: null }
    ],
    { k: 'Knight', r: 'Reshala' }
  )
  assert.deepEqual(
    list.map((b) => [b.id, b.name]),
    [
      ['knight', 'Knight'],
      ['reshala', 'Reshala']
    ]
  )
})

test('isPortraitUrl : seulement des images de assets.tarkov.dev', () => {
  assert.ok(isPortraitUrl('https://assets.tarkov.dev/knight-portrait.png'))
  assert.ok(isPortraitUrl('https://assets.tarkov.dev/reshala-portrait.webp'))
  for (const bad of [
    'http://assets.tarkov.dev/knight-portrait.png',
    'https://assets.tarkov.dev.evil.com/x.png',
    'https://assets.tarkov.dev/../x.png',
    'https://assets.tarkov.dev/x.svg',
    'file:///C:/x.png'
  ])
    assert.ok(!isPortraitUrl(bad), bad)
})

test('bossIcons : nom anglais gardé quand la traduction manque', () => {
  const list = bossIcons(
    [
      {
        name: 'k',
        normalizedName: 'kaban',
        imagePortraitLink: 'https://assets.tarkov.dev/kaban-portrait.png'
      }
    ],
    {}
  )
  assert.deepEqual(list, [
    { id: 'kaban', name: 'k', portrait: 'https://assets.tarkov.dev/kaban-portrait.png' }
  ])
})
