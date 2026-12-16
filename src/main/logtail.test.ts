import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newTail, rewindIfTruncated } from './logtail.ts'

test('fichier qui grandit : rien n’est réinitialisé', () => {
  const f = newTail(100)
  f.rest = 'ligne en cours'
  assert.equal(rewindIfTruncated(f, 100), false)
  assert.equal(rewindIfTruncated(f, 150), false)
  assert.equal(f.pos, 100)
  assert.equal(f.rest, 'ligne en cours')
})

test('troncature : retour au début, reste de ligne et octet coupé oubliés', () => {
  const f = newTail(100)
  f.rest = 'début de ligne'
  // premier octet d'un « é » (UTF-8 sur deux octets) laissé en attente dans le décodeur
  assert.equal(f.decoder.write(Buffer.from([0xc3])), '')
  const before = f.decoder
  assert.equal(rewindIfTruncated(f, 10), true)
  assert.equal(f.pos, 0)
  assert.equal(f.rest, '')
  assert.notEqual(f.decoder, before)
  // le nouveau décodeur ne recolle pas l'octet orphelin au nouveau contenu
  assert.equal(f.decoder.write(Buffer.from('abc')), 'abc')
})
