import { app, safeStorage } from 'electron'
import { join } from 'path'
import { readFile, rm } from 'fs/promises'
import { writeFileAtomic } from './safejson'
import { getChangelog } from './changelog'
import {
  FREE_MONTHLY_CHARS,
  batches,
  canAfford,
  charCount,
  deeplError,
  deeplHost,
  isPlausibleKey,
  textsOf,
  trimCache,
  type DeeplResult,
  type DeeplStatus,
  type DeeplUsage
} from '../shared/deepl'

/**
 * Traduction du changelog du jeu par DeepL, avec la clé du joueur (compte gratuit : 500 000
 * caractères par mois). La clé reste dans ce processus : chiffrée sur disque quand le système le
 * permet, jamais envoyée à l'interface. Seul le texte public du changelog part chez DeepL, une seule
 * fois par texte (cache disque), et jamais sans avoir vérifié le quota restant.
 */
const keyPath = (): string => join(app.getPath('userData'), 'deepl-key.json')
const cachePath = (): string => join(app.getPath('userData'), 'deepl-cache-v1.json')
const userAgent = (): string => `tarkov-tracker/${app.getVersion()}`

async function readKey(): Promise<string | null> {
  try {
    const raw = JSON.parse(await readFile(keyPath(), 'utf-8')) as { enc?: string; plain?: string }
    if (raw.enc && safeStorage.isEncryptionAvailable())
      return safeStorage.decryptString(Buffer.from(raw.enc, 'base64'))
    return raw.plain ?? null
  } catch {
    return null
  }
}

async function usageOf(key: string): Promise<DeeplUsage> {
  const res = await fetch(`${deeplHost(key)}/v2/usage`, {
    headers: { Authorization: `DeepL-Auth-Key ${key}`, 'User-Agent': userAgent() },
    signal: AbortSignal.timeout(20_000)
  }).catch(() => null)
  if (!res) throw new Error(deeplError(0))
  if (!res.ok) throw new Error(deeplError(res.status))
  const j = (await res.json()) as { character_count?: number; character_limit?: number }
  return { used: j.character_count ?? 0, limit: j.character_limit ?? FREE_MONTHLY_CHARS }
}

const text = (e: unknown): string => (e instanceof Error ? e.message : String(e))

export async function deeplStatus(): Promise<DeeplStatus> {
  const key = await readKey()
  const plainStorage = !safeStorage.isEncryptionAvailable()
  if (!key) return { hasKey: false, plainStorage, usage: null }
  try {
    return { hasKey: true, plainStorage, usage: await usageOf(key) }
  } catch (e) {
    return { hasKey: true, plainStorage, usage: null, error: text(e) }
  }
}

/** Enregistre la clé après l'avoir fait vérifier par DeepL (la consultation du quota ne coûte rien). */
export async function setDeeplKey(raw: unknown): Promise<DeeplStatus> {
  const key = typeof raw === 'string' ? raw.trim() : ''
  if (!isPlausibleKey(key)) throw new Error('Cette clé n’a pas la forme d’une clé DeepL.')
  await usageOf(key)
  const stored = safeStorage.isEncryptionAvailable()
    ? { enc: safeStorage.encryptString(key).toString('base64') }
    : { plain: key }
  await writeFileAtomic(keyPath(), JSON.stringify(stored), 0o600)
  return deeplStatus()
}

export async function clearDeeplKey(): Promise<void> {
  await rm(keyPath(), { force: true })
}

async function readCache(): Promise<Record<string, string>> {
  try {
    return JSON.parse(await readFile(cachePath(), 'utf-8')) as Record<string, string>
  } catch {
    return {}
  }
}

/**
 * Traduit les textes du changelog actuellement en cache. Les textes déjà traduits viennent du cache
 * disque ; les autres partent par lots, seulement si le quota restant le permet.
 */
export async function translateChangelog(): Promise<DeeplResult> {
  const key = await readKey()
  if (!key)
    return { translations: {}, usage: null, sent: 0, error: 'Aucune clé DeepL enregistrée.' }
  const entries = (await getChangelog(false)).entries
  const wanted = textsOf(entries)
  const cache = await readCache()
  const missing = wanted.filter((t) => !(t in cache))
  const pick = (): Record<string, string> =>
    Object.fromEntries(wanted.filter((t) => t in cache).map((t) => [t, cache[t]]))
  if (missing.length === 0) return { translations: pick(), usage: null, sent: 0 }

  let usage: DeeplUsage
  try {
    usage = await usageOf(key)
  } catch (e) {
    return { translations: pick(), usage: null, sent: 0, error: text(e) }
  }
  const need = charCount(missing)
  if (!canAfford(need, usage))
    return {
      translations: pick(),
      usage,
      sent: 0,
      error: `Quota DeepL insuffisant pour ce changelog (${need} caractères à traduire, ${Math.max(0, usage.limit - usage.used)} restants).`
    }

  let sent = 0
  let error: string | undefined
  try {
    for (const lot of batches(missing)) {
      const res = await fetch(`${deeplHost(key)}/v2/translate`, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${key}`,
          'Content-Type': 'application/json',
          'User-Agent': userAgent()
        },
        body: JSON.stringify({ text: lot, source_lang: 'EN', target_lang: 'FR' }),
        signal: AbortSignal.timeout(60_000)
      }).catch(() => null)
      if (!res) throw new Error(deeplError(0))
      if (!res.ok) throw new Error(deeplError(res.status))
      const j = (await res.json()) as { translations?: { text?: string }[] }
      lot.forEach((src, i) => {
        const fr = j.translations?.[i]?.text
        if (fr) cache[src] = fr
      })
      sent += charCount(lot)
    }
  } catch (e) {
    error = text(e)
  }
  // Ce qui a été traduit avant une éventuelle erreur est gardé : on ne paie jamais deux fois
  if (sent > 0) await writeFileAtomic(cachePath(), JSON.stringify(trimCache(cache)))
  return { translations: pick(), usage: { ...usage, used: usage.used + sent }, sent, error }
}
