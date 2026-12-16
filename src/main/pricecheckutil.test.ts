import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capturesToDelete, isValidAccelerator, mergeSettings } from './pricecheckutil.ts'
import type { PriceCheckSettings } from '../shared/types.ts'

const base: PriceCheckSettings = { enabled: false, accelerator: 'F7', mode: 'regular' }

test('accélérateurs valides et invalides', () => {
  for (const ok of ['F7', 'Alt+Q', 'CommandOrControl+Shift+P', 'F12', 'Ctrl+Space', 'Alt+1'])
    assert.equal(isValidAccelerator(ok), true, ok)
  for (const bad of ['', 'Alt+', 'Foo+Q', 'QQ', 'F25', 'Alt+Q+W', 42, null, 'x'.repeat(50)])
    assert.equal(isValidAccelerator(bad), false, String(bad))
})

test('mergeSettings : clés connues seulement, accélérateur invalide refusé', () => {
  const r = mergeSettings(base, { enabled: true, mode: 'pve', accelerator: 'Alt+Q', evil: 1 })
  assert.deepEqual(r, {
    settings: { enabled: true, accelerator: 'Alt+Q', mode: 'pve' },
    error: null
  })
  const bad = mergeSettings(base, { enabled: true, accelerator: 'n’importe quoi' })
  assert.equal(bad.settings.accelerator, 'F7')
  assert.equal(bad.settings.enabled, true)
  assert.match(bad.error ?? '', /invalide/)
})

test('mergeSettings : types faux ignorés, patch absent toléré', () => {
  assert.deepEqual(mergeSettings(base, { enabled: 'oui', mode: 'x' }).settings, base)
  assert.deepEqual(mergeSettings(base, null), { settings: base, error: null })
  assert.deepEqual(mergeSettings(base, 'F8'), { settings: base, error: null })
})

test('capturesToDelete : écrans entiers toujours supprimés, anciennes séries au-delà de la limite', () => {
  const s = (n: number): string => `2026-12-0${n}T10-00-00`
  const names = [1, 2, 3].flatMap((n) => [`${s(n)}-ecran.png`, `${s(n)}-zone.png`, `${s(n)}.json`])
  const del = capturesToDelete(names, 2).sort()
  assert.deepEqual(
    del,
    [
      `${s(1)}-ecran.png`,
      `${s(1)}-zone.png`,
      `${s(1)}.json`,
      `${s(2)}-ecran.png`,
      `${s(3)}-ecran.png`
    ].sort()
  )
  assert.deepEqual(capturesToDelete([`${s(1)}-zone.png`, `${s(1)}.json`], 20), [])
})
