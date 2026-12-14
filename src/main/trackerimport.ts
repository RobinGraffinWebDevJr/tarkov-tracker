import { app } from 'electron'
import { loadProgress, loadQuestProgress, saveProgress, saveQuestProgress } from './progress'
import {
  isTrackerProgress,
  mergeTrackerProgress,
  tokenMode,
  type TrackerImportResult
} from '../shared/trackerimport'

const URL = 'https://api.tarkovtracker.org/progress'

const httpError = (status: number): string =>
  status === 401
    ? 'Jeton refusé : vérifie qu’il est complet et toujours actif.'
    : status === 403
      ? 'Ce jeton n’a pas le droit de lire la progression (permission GP).'
      : status === 429
        ? 'Quota de TarkovTracker.org atteint : réessaie plus tard.'
        : `TarkovTracker.org a répondu avec l’erreur ${status}.`

/** Une seule lecture, à la demande du joueur. Le jeton n'est ni enregistré ni renvoyé. */
export async function importFromTracker(raw: unknown): Promise<TrackerImportResult> {
  const token = typeof raw === 'string' ? raw.trim() : ''
  const mode = tokenMode(token)
  if (!/^[\w-]+$/.test(token))
    throw new Error('Le jeton contient des caractères inattendus : recopie-le en entier.')
  const res = await fetch(URL, {
    // L'API exige que l'application se nomme
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': `tarkov-tracker/${app.getVersion()}`
    },
    signal: AbortSignal.timeout(20_000)
  }).catch(() => null)
  if (!res) throw new Error('TarkovTracker.org est injoignable : vérifie ta connexion.')
  if (!res.ok) throw new Error(httpError(res.status))
  const body = (await res.json().catch(() => null)) as { data?: unknown } | null
  if (!isTrackerProgress(body?.data))
    throw new Error('Réponse de TarkovTracker.org illisible : rien n’a été modifié.')

  const merged = mergeTrackerProgress(
    body.data,
    mode,
    await loadQuestProgress(mode),
    await loadProgress(mode)
  )
  await saveQuestProgress(mode, merged.quests)
  await saveProgress(mode, merged.hideout)
  return merged.result
}
