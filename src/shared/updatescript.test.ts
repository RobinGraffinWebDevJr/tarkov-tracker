import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  UPDATE_SCRIPT,
  VERIFY_SIGNATURE,
  isTrustedAssetUrl,
  updateScriptArgs
} from './updatescript.ts'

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

test('vérification de signature : désactivée par défaut, options ajoutées quand activée', () => {
  assert.equal(VERIFY_SIGNATURE, false, 'à activer avec la signature des releases')
  const base = updateScriptArgs('s.ps1', 't.exe', 't.exe.new', 'l.txt')
  assert.ok(!base.includes('-VerifySignature'))
  const on = updateScriptArgs('s.ps1', 't.exe', 't.exe.new', 'l.txt', {
    verifySignature: true,
    signer: 'Mon Éditeur'
  })
  assert.deepEqual(on.slice(base.length), ['-VerifySignature', '-Signer', 'Mon Éditeur'])
  const noSigner = updateScriptArgs('s.ps1', 't.exe', 't.exe.new', 'l.txt', {
    verifySignature: true
  })
  assert.deepEqual(noSigner.slice(base.length), ['-VerifySignature'])
})

test('UPDATE_SCRIPT : contrôle Authenticode avant de toucher à l’exe', () => {
  assert.ok(UPDATE_SCRIPT.includes('Get-AuthenticodeSignature -LiteralPath $Staged'))
  assert.ok(UPDATE_SCRIPT.includes('[switch]$VerifySignature'))
  assert.ok(
    UPDATE_SCRIPT.indexOf('Get-AuthenticodeSignature') <
      UPDATE_SCRIPT.indexOf('Move-Item -LiteralPath $Target'),
    'signature vérifiée avant le remplacement'
  )
})

test('isTrustedAssetUrl : seulement les pièces jointes de release du dépôt, en HTTPS', () => {
  const repo = 'Owner/app'
  const ok = 'https://github.com/Owner/app/releases/download/v1.0.0/app.exe'
  assert.equal(isTrustedAssetUrl(ok, repo), true)
  assert.equal(isTrustedAssetUrl(ok.replace('https', 'http'), repo), false)
  assert.equal(isTrustedAssetUrl('https://evil.example/Owner/app/releases/download/x', repo), false)
  assert.equal(
    isTrustedAssetUrl('https://github.com.evil.example/Owner/app/releases/download/x', repo),
    false
  )
  assert.equal(
    isTrustedAssetUrl('https://github.com@evil.example/Owner/app/releases/download/x', repo),
    false
  )
  assert.equal(isTrustedAssetUrl('https://github.com/Other/app/releases/download/x', repo), false)
  assert.equal(isTrustedAssetUrl('https://github.com/Owner/app2/releases/download/x', repo), false)
  assert.equal(
    isTrustedAssetUrl('https://github.com/Owner/app/releases/download/../../x', repo),
    false
  )
  assert.equal(isTrustedAssetUrl('pas une adresse', repo), false)
})
