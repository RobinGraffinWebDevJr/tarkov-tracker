import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmod, mkdtemp, readFile, readdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isTransientIoError, readJson, writeFileAtomic, writeJson } from './safejson.ts'

const tmp = (): Promise<string> => mkdtemp(join(tmpdir(), 'safejson-'))

test('fichier absent : missing, rien n’est créé', async () => {
  const d = await tmp()
  assert.deepEqual(await readJson(join(d, 'a.json')), { kind: 'missing' })
  assert.deepEqual(await readdir(d), [])
  await rm(d, { recursive: true })
})

test('écriture puis lecture, sans fichier temporaire restant', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeJson(f, { n: 1 })
  assert.deepEqual(await readJson(f), { kind: 'ok', value: { n: 1 } })
  assert.deepEqual(await readdir(d), ['a.json'])
  await rm(d, { recursive: true })
})

test('la deuxième écriture garde la première dans .bak', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeJson(f, { n: 1 })
  await writeJson(f, { n: 2 })
  assert.deepEqual(JSON.parse(await readFile(`${f}.bak`, 'utf-8')), { n: 1 })
  assert.deepEqual(JSON.parse(await readFile(f, 'utf-8')), { n: 2 })
  await rm(d, { recursive: true })
})

test('fichier tronqué : restauré depuis .bak, original conservé à part', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeJson(f, { n: 1 })
  await writeJson(f, { n: 2 })
  await writeFile(f, '{"n": 3, "liste": [1, 2') // coupure en cours d'écriture
  const r = await readJson<{ n: number }>(f)
  assert.equal(r.kind, 'recovered')
  assert.ok(r.kind === 'recovered' && r.value.n === 1 && r.corruptCopy)
  assert.ok(
    r.kind === 'recovered' && (await readFile(r.corruptCopy!, 'utf-8')).startsWith('{"n": 3')
  )
  await rm(d, { recursive: true })
})

test('fichier tronqué sans sauvegarde : corrupt, original mis de côté et non perdu', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeFile(f, '{"n"')
  const r = await readJson(f)
  assert.equal(r.kind, 'corrupt')
  assert.ok(
    r.kind === 'corrupt' && r.corruptCopy && (await readFile(r.corruptCopy, 'utf-8')) === '{"n"'
  )
  assert.deepEqual(await readJson(f), { kind: 'missing' })
  await rm(d, { recursive: true })
})

test('un fichier illisible n’écrase pas une bonne copie .bak', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeJson(f, { n: 1 })
  await writeJson(f, { n: 2 })
  await writeFile(f, 'abîmé')
  await writeJson(f, { n: 3 })
  assert.deepEqual(JSON.parse(await readFile(`${f}.bak`, 'utf-8')), { n: 1 })
  assert.deepEqual(JSON.parse(await readFile(f, 'utf-8')), { n: 3 })
  await rm(d, { recursive: true })
})

test('écritures concurrentes : sérialisées, la dernière gagne, fichier toujours valide', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await Promise.all(
    Array.from({ length: 40 }, (_, i) => writeJson(f, { n: i, pad: 'x'.repeat(5000) }))
  )
  const r = await readJson<{ n: number }>(f)
  assert.ok(r.kind === 'ok' && r.value.n === 39)
  assert.ok((await readdir(d)).every((n) => !n.endsWith('.tmp')))
  await rm(d, { recursive: true })
})

test('échec d’écriture : l’erreur remonte, l’ancien fichier est intact, la file continue', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeJson(f, { n: 1 })
  const circular: Record<string, unknown> = {}
  circular.self = circular
  await assert.rejects(writeJson(f, circular))
  assert.deepEqual(await readJson(f), { kind: 'ok', value: { n: 1 } })
  await writeJson(f, { n: 2 })
  assert.deepEqual(await readJson(f), { kind: 'ok', value: { n: 2 } })
  await rm(d, { recursive: true })
})

test('erreurs d’E/S passagères reconnues (EBUSY, EPERM, EACCES), pas les autres', () => {
  for (const code of ['EBUSY', 'EPERM', 'EACCES'])
    assert.equal(isTransientIoError(Object.assign(new Error('x'), { code })), true)
  for (const code of ['ENOENT', 'EISDIR', undefined])
    assert.equal(isTransientIoError(Object.assign(new Error('x'), { code })), false)
  assert.equal(isTransientIoError(null), false)
})

test(
  'fichier illisible par erreur d’E/S (droits) : erreur remontée, pas de quarantaine',
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  async () => {
    const d = await tmp()
    const f = join(d, 'a.json')
    await writeFile(f, '{"n":1}')
    await chmod(f, 0o000)
    try {
      await assert.rejects(readJson(f))
    } finally {
      await chmod(f, 0o600)
    }
    // Le fichier est toujours là, intact, sans copie « corrupt »
    assert.deepEqual(await readdir(d), ['a.json'])
    assert.deepEqual(await readJson(f), { kind: 'ok', value: { n: 1 } })
    await rm(d, { recursive: true })
  }
)

test('JSON valide mais inattendu (null) : ok, pas de quarantaine', async () => {
  const d = await tmp()
  const f = join(d, 'a.json')
  await writeFile(f, 'null')
  assert.deepEqual(await readJson(f), { kind: 'ok', value: null })
  await rm(d, { recursive: true })
})

test('writeFileAtomic : contenu binaire écrit, pas de .tmp, ancien contenu remplacé', async () => {
  const d = await tmp()
  const f = join(d, 'sous', 'img.bin')
  await writeFileAtomic(f, new Uint8Array([1, 2, 3]))
  await writeFileAtomic(f, new Uint8Array([9, 8]))
  assert.deepEqual([...(await readFile(f))], [9, 8])
  assert.deepEqual(await readdir(join(d, 'sous')), ['img.bin'])
  await rm(d, { recursive: true })
})

test('writeFileAtomic : écritures concurrentes sérialisées, fichier toujours entier', async () => {
  const d = await tmp()
  const f = join(d, 'k.bin')
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => writeFileAtomic(f, String(i).repeat(10_000)))
  )
  assert.equal(await readFile(f, 'utf-8'), '19'.repeat(10_000))
  await rm(d, { recursive: true })
})
