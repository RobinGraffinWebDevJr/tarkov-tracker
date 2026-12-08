import { copyFile, mkdir, open, readFile, rename, rm } from 'fs/promises'
import { dirname } from 'path'

/**
 * Fichiers JSON de progression : écriture atomique (fichier temporaire puis renommage), copie de
 * secours `.bak` de la dernière version lisible, écritures sérialisées par fichier. Une lecture
 * distingue « fichier absent » (légitime) de « fichier illisible » (jamais écrasé en silence).
 */

export type ReadResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'missing' }
  /** Fichier illisible, restauré depuis la copie de secours */
  | { kind: 'recovered'; value: T; corruptCopy: string | null }
  /** Fichier illisible et pas de copie de secours utilisable : l'original est mis de côté */
  | { kind: 'corrupt'; corruptCopy: string | null }

const isMissing = (e: unknown): boolean => (e as NodeJS.ErrnoException)?.code === 'ENOENT'

async function tryParse(
  path: string
): Promise<{ ok: true; value: unknown } | { ok: false; missing: boolean }> {
  let text: string
  try {
    text = await readFile(path, 'utf-8')
  } catch (e) {
    return { ok: false, missing: isMissing(e) }
  }
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false, missing: false }
  }
}

/** Met le fichier illisible de côté (jamais supprimé) et renvoie le nom de la copie. */
async function quarantine(path: string): Promise<string | null> {
  const to = `${path}.corrupt-${Date.now()}`
  try {
    await rename(path, to)
    return to
  } catch {
    return null
  }
}

export async function readJson<T>(path: string): Promise<ReadResult<T>> {
  const main = await tryParse(path)
  if (main.ok) return { kind: 'ok', value: main.value as T }
  if (main.missing) return { kind: 'missing' }
  const corruptCopy = await quarantine(path)
  const bak = await tryParse(`${path}.bak`)
  if (bak.ok) return { kind: 'recovered', value: bak.value as T, corruptCopy }
  return { kind: 'corrupt', corruptCopy }
}

const queues = new Map<string, Promise<unknown>>()

/** Une écriture à la fois par fichier, dans l'ordre des appels (une erreur ne bloque pas la suite). */
function serialized<R>(path: string, job: () => Promise<R>): Promise<R> {
  const run = (queues.get(path) ?? Promise.resolve()).then(job, job)
  const tail = run.catch(() => undefined)
  queues.set(path, tail)
  void tail.then(() => {
    if (queues.get(path) === tail) queues.delete(path)
  })
  return run
}

async function renameWithRetry(from: string, to: string): Promise<void> {
  // Sous Windows, un antivirus ou l'indexeur peut tenir le fichier une fraction de seconde
  for (let i = 0; ; i++) {
    try {
      return await rename(from, to)
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code
      if (i >= 4 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) throw e
      await new Promise((r) => setTimeout(r, 40 * (i + 1)))
    }
  }
}

export function writeJson(path: string, data: unknown): Promise<void> {
  return serialized(path, async () => {
    const text = JSON.stringify(data, null, 2)
    await mkdir(dirname(path), { recursive: true })
    const tmp = `${path}.tmp`
    try {
      const f = await open(tmp, 'w')
      try {
        await f.writeFile(text, 'utf-8')
        await f.sync()
      } finally {
        await f.close()
      }
      // Copie de secours : seulement si la version actuelle est lisible (sinon on garderait du vide)
      if ((await tryParse(path)).ok) await copyFile(path, `${path}.bak`).catch(() => undefined)
      await renameWithRetry(tmp, path)
    } catch (e) {
      await rm(tmp, { force: true }).catch(() => undefined)
      throw e
    }
  })
}
