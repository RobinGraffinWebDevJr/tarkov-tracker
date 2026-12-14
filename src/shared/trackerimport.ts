import type { GameMode, Progress, QuestProgress } from './types'

/**
 * Import de la progression tenue sur TarkovTracker.org (GET /progress de son API). La fusion
 * n'efface rien : une quête terminée ou un niveau de zone déjà cochés ici le restent.
 *
 * Le champ `active` des quêtes n'est pas repris : en lecture, il veut dire « disponible selon le
 * site », pas « acceptée par le joueur ».
 */
export interface TrackerProgress {
  tasksProgress: { id: string; complete: boolean; failed?: boolean; invalid?: boolean }[]
  hideoutModulesProgress: { id: string; complete: boolean }[]
  playerLevel: number
  pmcFaction: string
}

export interface TrackerImportResult {
  mode: GameMode
  questsAdded: number
  stationsRaised: number
  level: number
  faction: 'BEAR' | 'USEC'
}

/** Le préfixe du jeton dit à quelle progression il donne accès. */
export function tokenMode(token: string): GameMode {
  if (token.startsWith('PVP_')) return 'regular'
  if (token.startsWith('PVE_')) return 'pve'
  if (token.startsWith('SZN_'))
    throw new Error('Jeton de saison : seules les progressions PvP et PvE sont gérées.')
  throw new Error(
    'Jeton non reconnu : il doit venir de tarkovtracker.org et commencer par PVP_ ou PVE_.'
  )
}

export function isTrackerProgress(v: unknown): v is TrackerProgress {
  const p = v as Partial<TrackerProgress> | null
  return Array.isArray(p?.tasksProgress) && Array.isArray(p?.hideoutModulesProgress)
}

export function mergeTrackerProgress(
  remote: TrackerProgress,
  mode: GameMode,
  quests: QuestProgress,
  hideout: Progress
): { quests: QuestProgress; hideout: Progress; result: TrackerImportResult } {
  const done = new Set(quests.done)
  const failed = new Set<string>()
  let questsAdded = 0
  for (const t of remote.tasksProgress) {
    if (t.invalid) continue
    if (t.failed) failed.add(t.id)
    else if (t.complete && !done.has(t.id)) {
      done.add(t.id)
      questsAdded++
    }
  }

  // Identifiant d'un module chez tarkov.dev : « <zone>-<niveau> »
  const stationLevels = { ...hideout.stationLevels }
  const raised = new Set<string>()
  for (const m of remote.hideoutModulesProgress) {
    const match = m.complete ? /^(.+)-(\d+)$/.exec(m.id) : null
    if (!match) continue
    const [, station, level] = match
    if (Number(level) > (stationLevels[station] ?? 0)) {
      stationLevels[station] = Number(level)
      raised.add(station)
    }
  }

  const n = remote.playerLevel
  const level = Number.isInteger(n) && n >= 1 && n <= 79 ? n : quests.level
  const faction =
    remote.pmcFaction === 'BEAR' || remote.pmcFaction === 'USEC'
      ? remote.pmcFaction
      : quests.faction

  return {
    quests: {
      level,
      faction,
      done: [...done],
      active: quests.active.filter((id) => !done.has(id) && !failed.has(id))
    },
    hideout: { ...hideout, stationLevels },
    result: { mode, questsAdded, stationsRaised: raised.size, level, faction }
  }
}
