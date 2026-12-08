import type { HideoutLevel, HideoutStation, Progress } from './types'

export interface Prereq {
  kind: 'zone' | 'trader' | 'skill'
  label: string
  /** true/false pour une zone (le tracker connaît son niveau) ; null pour marchand et compétence (inconnus) */
  met: boolean | null
}

/** Prérequis d'un niveau de zone : autres zones, niveaux de marchand et compétences. */
export function levelPrereqs(
  level: HideoutLevel,
  stations: HideoutStation[],
  progress: Progress
): Prereq[] {
  const nameOf = new Map(stations.map((s) => [s.id, s.name]))
  return [
    ...(level.stationReqs ?? []).map((r) => ({
      kind: 'zone' as const,
      label: `${nameOf.get(r.stationId) ?? r.stationId} niveau ${r.level}`,
      met: (progress.stationLevels[r.stationId] ?? 0) >= r.level
    })),
    ...(level.traderReqs ?? []).map((r) => ({
      kind: 'trader' as const,
      label: `${r.trader} niveau ${r.level}`,
      met: null
    })),
    ...(level.skillReqs ?? []).map((r) => ({
      kind: 'skill' as const,
      label: `${r.skill} niveau ${r.level}`,
      met: null
    }))
  ]
}
