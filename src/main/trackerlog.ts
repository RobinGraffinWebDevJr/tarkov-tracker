import { app } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import { swr } from './swr'
import { REPO } from '../shared/feedback'
import {
  emptyTrackerLog,
  toRelease,
  type RawRelease,
  type TrackerLogData,
  type TrackerRelease
} from '../shared/trackerlog'

/** Historique des versions du tracker : Releases GitHub (une requête, sous la limite sans compte). */
const URL = `https://api.github.com/repos/${REPO}/releases?per_page=15`
const TTL_MS = 3 * 60 * 60 * 1000

const cachePath = (): string => join(app.getPath('userData'), 'trackerlog-cache-v1.json')

async function fetchReleases(): Promise<TrackerLogData> {
  const res = await fetch(URL, {
    headers: {
      'User-Agent': `tarkov-tracker/${app.getVersion()}`,
      Accept: 'application/vnd.github+json'
    },
    signal: AbortSignal.timeout(20_000)
  })
  if (!res.ok) throw new Error(`GitHub : HTTP ${res.status}`)
  const raw = (await res.json()) as RawRelease[]
  const releases = raw.map(toRelease).filter((r): r is TrackerRelease => r !== null)
  const data: TrackerLogData = { releases, fetchedAt: Date.now(), fromCache: false }
  await writeFile(cachePath(), JSON.stringify(data))
  return data
}

async function readCache(): Promise<TrackerLogData | null> {
  try {
    const data = JSON.parse(await readFile(cachePath(), 'utf-8')) as TrackerLogData
    return Array.isArray(data.releases) ? data : null
  } catch {
    return null
  }
}

export const getTrackerLog = (force = false): Promise<TrackerLogData> =>
  swr({
    kind: 'trackerlog',
    mode: 'regular',
    force,
    ttl: TTL_MS,
    read: readCache,
    fetch: fetchReleases,
    empty: emptyTrackerLog
  })
