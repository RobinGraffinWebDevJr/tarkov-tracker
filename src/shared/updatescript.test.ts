import { test } from 'node:test'
import assert from 'node:assert/strict'
import { UPDATE_SCRIPT, updateScriptArgs } from './updatescript.ts'

test('updateScriptArgs : script sans profil ni fenêtre, chemins passés tels quels', () => {
  const args = updateScriptArgs(
    'C:\\Temp\\u.ps1',
    'D:\\Jeux é [x]\\t.exe',
    'D:\\Jeux é [x]\\t.exe.new',
    'C:\\log.txt'
  )
  assert.deepEqual(args.slice(0, 8), [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    'C:\\Temp\\u.ps1'
  ])
  assert.deepEqual(args.slice(8), [
    '-Target',
    'D:\\Jeux é [x]\\t.exe',
    '-Staged',
    'D:\\Jeux é [x]\\t.exe.new',
    '-Log',
    'C:\\log.txt'
  ])
})

test('UPDATE_SCRIPT : paramètres attendus, chemins toujours littéraux', () => {
  for (const p of ['$Target', '$Staged', '$Log', '$WaitSeconds', '$Retries', '$NoRelaunch'])
    assert.ok(UPDATE_SCRIPT.includes(p), p)
  // -Path interpréterait les crochets d'un dossier comme un motif : seulement -LiteralPath
  assert.ok(!/\s-Path\b/.test(UPDATE_SCRIPT))
  assert.ok(!UPDATE_SCRIPT.includes('`'), 'pas de caractère d’échappement PowerShell')
  assert.ok(
    UPDATE_SCRIPT.includes('Move-Item -LiteralPath $Old -Destination $Target'),
    'retour arrière'
  )
})
