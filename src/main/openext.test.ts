import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isInternalNavigation, safeExternalUrl } from './openext.ts'

test('https accepté, normalisé', () => {
  assert.equal(
    safeExternalUrl('https://escapefromtarkov.fandom.com/wiki/Debut'),
    'https://escapefromtarkov.fandom.com/wiki/Debut'
  )
})

test('tout le reste est refusé', () => {
  for (const bad of [
    'http://tarkov.dev',
    'file:///C:/Windows/System32/calc.exe',
    'ms-msdt:/id PCWDiagnostic',
    'x-apple.systempreferences:com.apple.preference.security',
    'javascript:alert(1)',
    'data:text/html,<script>1</script>',
    'https://user:mdp@tarkov.dev/',
    'tarkov.dev',
    '',
    'https://',
    null,
    undefined,
    42
  ])
    assert.equal(safeExternalUrl(bad), null, String(bad))
})

test('navigation interne : même fichier ou même serveur de développement, ancre comprise', () => {
  assert.ok(isInternalNavigation('file:///app/index.html#overlay', 'file:///app/index.html'))
  assert.ok(isInternalNavigation('http://localhost:5173/#x', 'http://localhost:5173/'))
})

test('navigation externe refusée', () => {
  assert.ok(!isInternalNavigation('https://example.com/', 'file:///app/index.html'))
  assert.ok(!isInternalNavigation('file:///etc/passwd', 'file:///app/index.html'))
  assert.ok(!isInternalNavigation('http://localhost:5174/', 'http://localhost:5173/'))
  assert.ok(!isInternalNavigation('pas une url', 'file:///app/index.html'))
})
