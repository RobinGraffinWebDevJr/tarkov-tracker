import { MAX_RESTRICTIVE_MAPS } from './objectiveinfo.ts'
import type { Quest, QuestObjective, QuestProgress, QuestZone } from './types'

export type QuestStatus = 'done' | 'active' | 'available' | 'locked'

/** Ce qui bloque une quête verrouillée : niveau, faction, ou quêtes à faire avant. */
export interface Lock {
  level: number | null
  faction: boolean
  quests: string[]
}

const forFaction = (q: Quest, p: QuestProgress): boolean =>
  q.faction === 'Any' || q.faction === p.faction

/**
 * Une condition « quête X à l'état S » est remplie si X est terminée (pour complete ou failed :
 * l'app ne distingue pas une quête ratée d'une terminée), ou en cours quand S accepte active.
 */
function requirementMet(
  status: string[],
  id: string,
  done: Set<string>,
  active: Set<string>
): boolean {
  if (done.has(id)) return true
  return status.includes('active') && active.has(id)
}

export function lockOf(
  q: Quest,
  p: QuestProgress,
  done = new Set(p.done),
  active = new Set(p.active)
): Lock {
  return {
    level: p.level < q.minLevel ? q.minLevel : null,
    faction: !forFaction(q, p),
    quests: q.requires.filter((r) => !requirementMet(r.status, r.id, done, active)).map((r) => r.id)
  }
}

export function questStatus(
  q: Quest,
  p: QuestProgress,
  done = new Set(p.done),
  active = new Set(p.active)
): QuestStatus {
  if (done.has(q.id)) return 'done'
  if (active.has(q.id)) return 'active'
  const lock = lockOf(q, p, done, active)
  return lock.level == null && !lock.faction && lock.quests.length === 0 ? 'available' : 'locked'
}

/**
 * Quêtes qu'il a fallu terminer avant q (récursif), sans q. Une condition qui accepte une
 * quête seulement en cours ou ratée ne prouve pas qu'elle est terminée : on ne la suit pas.
 */
const mustComplete = (q: Quest): string[] =>
  q.requires.filter((r) => r.status.includes('complete')).map((r) => r.id)

export function ancestors(q: Quest, byId: Map<string, Quest>): Set<string> {
  const seen = new Set<string>()
  const stack = mustComplete(q)
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id) || id === q.id) continue
    seen.add(id)
    const parent = byId.get(id)
    if (parent) stack.push(...mustComplete(parent))
  }
  return seen
}

/**
 * Terminer une quête termine aussi tout ce qu'il fallait faire avant : pratique pour saisir
 * sa progression d'un coup. Les quêtes terminées ne sont plus « en cours ».
 */
export function markDone(q: Quest, p: QuestProgress, byId: Map<string, Quest>): QuestProgress {
  const done = new Set(p.done)
  done.add(q.id)
  for (const id of ancestors(q, byId)) done.add(id)
  return { ...p, done: [...done], active: p.active.filter((id) => !done.has(id)) }
}

export function unmarkDone(q: Quest, p: QuestProgress): QuestProgress {
  return { ...p, done: p.done.filter((id) => id !== q.id) }
}

export function setActive(q: Quest, p: QuestProgress, on: boolean): QuestProgress {
  const active = p.active.filter((id) => id !== q.id)
  return { ...p, active: on ? [...active, q.id] : active }
}

/** Un objectif de quête avec ce qu'il a de positionné sur une map donnée. */
export interface MapObjective {
  quest: Quest
  objective: QuestObjective
  zones: QuestZone[]
  points: QuestObjective['points']
}

/** Objectifs des quêtes `questIds` qui ont une zone ou un emplacement sur la map `mapId`. */
export function objectivesOnMap(
  quests: Quest[],
  questIds: string[],
  mapId: string
): MapObjective[] {
  const wanted = new Set(questIds)
  const out: MapObjective[] = []
  for (const quest of quests) {
    if (!wanted.has(quest.id)) continue
    for (const objective of quest.objectives) {
      const zones = objective.zones.filter((z) => z.map === mapId)
      const points = objective.points.filter((p) => p.map === mapId)
      if (zones.length || points.length) out.push({ quest, objective, zones, points })
    }
  }
  return out
}

/** Maps (ids) où une quête a quelque chose à montrer. */
export function questMaps(q: Quest): string[] {
  const ids = new Set<string>()
  for (const o of q.objectives) {
    for (const z of o.zones) ids.add(z.map)
    for (const p of o.points) ids.add(p.map)
    // Une élimination limitée à quelques maps compte aussi (pas celles valables presque partout)
    if (o.maps && o.maps.length <= MAX_RESTRICTIVE_MAPS) for (const m of o.maps) ids.add(m)
  }
  return [...ids]
}
