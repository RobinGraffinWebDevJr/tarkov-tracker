import { app } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import { swr } from './swr'
import {
  CHANGELOG_PAGE,
  emptyChangelog,
  parseVersionSection,
  versionSections,
  type ChangelogData,
  type ChangelogEntry
} from '../shared/changelog'

/**
 * Changelog du jeu, lu sur la page « Changelog » du wiki par l'API MediaWiki (les pages HTML du wiki
 * sont refusées aux robots, l'API répond). Une requête pour la liste des sections, puis une par
 * version récente. Vérifié souvent : un nouveau build est le signal « données fixes à revérifier ».
 */
const API = 'https://escapefromtarkov.fandom.com/api.php'
/** Entre deux vérifications ; les versions arrivent au plus quelques fois par semaine. */
const TTL_MS = 3 * 60 * 60 * 1000
/** Versions gardées : de quoi couvrir un mois de correctifs sans télécharger l'historique entier. */
const KEEP = 8

const cachePath = (): string => join(app.getPath('userData'), 'changelog-cache-v1.json')

async function api<T>(params: Record<string, string>): Promise<T> {
  const url = `${API}?${new URLSearchParams({ ...params, format: 'json' })}`
  const res = await fetch(url, {
    headers: { 'User-Agent': `tarkov-tracker/${app.getVersion()}` },
    signal: AbortSignal.timeout(30_000)
  })
  if (!res.ok) throw new Error(`Wiki : HTTP ${res.status}`)
  return (await res.json()) as T
}

async function fetchChangelog(): Promise<ChangelogData> {
  const list = await api<{
    parse?: { sections?: { index: string; level: string; line: string }[] }
  }>({ action: 'parse', page: CHANGELOG_PAGE, prop: 'sections' })
  const refs = versionSections(list.parse?.sections ?? []).slice(0, KEEP)
  if (refs.length === 0) throw new Error('Wiki : aucune version trouvée dans le changelog')

  const settled = await Promise.allSettled(
    refs.map((r) =>
      api<{ parse?: { wikitext?: { '*'?: string } } }>({
        action: 'parse',
        page: CHANGELOG_PAGE,
        section: r.index,
        prop: 'wikitext'
      }).then((j) => parseVersionSection(j.parse?.wikitext?.['*'] ?? ''))
    )
  )
  const entries = settled
    .map((s) => (s.status === 'fulfilled' ? s.value : null))
    .filter((e): e is ChangelogEntry => e !== null)
  if (entries.length === 0) throw new Error('Wiki : changelog illisible')

  const data: ChangelogData = {
    entries,
    latestBuild: entries[0].build,
    fetchedAt: Date.now(),
    fromCache: false
  }
  await writeFile(cachePath(), JSON.stringify(data))
  return data
}

async function readCache(): Promise<ChangelogData | null> {
  try {
    const data = JSON.parse(await readFile(cachePath(), 'utf-8')) as ChangelogData
    return Array.isArray(data.entries) ? data : null
  } catch {
    return null
  }
}

/** Le changelog ne dépend pas du mode de jeu : on le range sous « regular » pour le cache et les notifications. */
export const getChangelog = (force = false): Promise<ChangelogData> =>
  swr({
    kind: 'changelog',
    mode: 'regular',
    force,
    ttl: TTL_MS,
    read: readCache,
    fetch: fetchChangelog,
    empty: emptyChangelog
  })
