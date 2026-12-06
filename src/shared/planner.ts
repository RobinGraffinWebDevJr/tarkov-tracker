/**
 * Planificateur de raids : regroupe les objectifs restants des quêtes choisies par map, puis
 * enchaîne les maps reliées par un transit pour en faire le moins de raids possible.
 * Logique pure, testée sans Electron.
 */
import type { Quest, QuestObjective } from './types'

/** Une map et les maps où un transit y mène */
export interface PlannerMap {
  id: string
  name: string
  /** Maps atteignables par un transit : id de map et nom du transit */
  transits: { toId: string; name: string }[]
}

export interface PlanTask {
  quest: Quest
  objective: QuestObjective
}

export interface PlanLeg {
  mapId: string
  mapName: string
  /** Transit pris pour arriver ici (absent pour la première map du raid) */
  via?: string
  tasks: PlanTask[]
  /** Prérequis des quêtes et objectifs de l'étape (clés, tenue…), sans doublon */
  needs: string[]
}

export interface PlanRaid {
  legs: PlanLeg[]
}

export interface Plan {
  raids: PlanRaid[]
  /** Objectifs sans map précise : à faire pendant n'importe quel raid */
  anywhere: PlanTask[]
  /** Nombre de quêtes servies et d'objectifs à faire */
  questCount: number
  objectiveCount: number
  /** Raids qu'il faudrait sans enchaîner les maps : une map par raid */
  naiveRaids: number
}

/** Maps où se fait un objectif : celles qu'il indique, sinon celles de ses zones et repères */
export function objectiveMaps(o: QuestObjective): string[] {
  if (o.maps?.length) return o.maps
  const ids = new Set<string>()
  for (const z of o.zones) ids.add(z.map)
  for (const p of o.points) ids.add(p.map)
  return [...ids]
}

const uniq = (xs: string[]): string[] => [...new Set(xs)]

export function planRaids(quests: Quest[], maps: PlannerMap[]): Plan {
  const byId = new Map(maps.map((m) => [m.id, m]))
  const remaining: { task: PlanTask; maps: string[] }[] = []
  const anywhere: PlanTask[] = []
  for (const quest of quests)
    for (const objective of quest.objectives) {
      if (objective.optional) continue
      // Une map inconnue de la liste (cachée) ne peut pas être planifiée : le reste du raid reste
      const ms = objectiveMaps(objective).filter((id) => byId.has(id))
      if (ms.length) remaining.push({ task: { quest, objective }, maps: ms })
      else if (objectiveMaps(objective).length === 0) anywhere.push({ quest, objective })
    }

  const count = (id: string): number => remaining.filter((r) => r.maps.includes(id)).length
  const take = (id: string): PlanTask[] => {
    const tasks: PlanTask[] = []
    for (let i = remaining.length - 1; i >= 0; i--)
      if (remaining[i].maps.includes(id)) tasks.unshift(remaining.splice(i, 1)[0].task)
    return tasks
  }
  const leg = (id: string, via?: string): PlanLeg => {
    const tasks = take(id)
    return {
      mapId: id,
      mapName: byId.get(id)!.name,
      ...(via ? { via } : {}),
      tasks,
      needs: uniq(tasks.flatMap((t) => [...(t.quest.needs ?? []), ...(t.objective.needs ?? [])]))
    }
  }
  /** La map qui a le plus d'objectifs restants ; à égalité, la première par nom */
  const best = (ids: string[]): string | null => {
    let pick: string | null = null
    let top = 0
    for (const id of [...ids].sort((a, b) => byId.get(a)!.name.localeCompare(byId.get(b)!.name))) {
      const n = count(id)
      if (n > top) {
        top = n
        pick = id
      }
    }
    return pick
  }

  const naiveRaids = new Set(remaining.flatMap((r) => r.maps)).size
  const raids: PlanRaid[] = []
  for (let start = best(maps.map((m) => m.id)); start; start = best(maps.map((m) => m.id))) {
    const legs = [leg(start)]
    const visited = new Set([start])
    for (;;) {
      const here = byId.get(legs[legs.length - 1].mapId)!
      const options = here.transits.filter((t) => !visited.has(t.toId) && byId.has(t.toId))
      const next = best(options.map((t) => t.toId))
      if (!next) break
      visited.add(next)
      legs.push(leg(next, options.find((t) => t.toId === next)!.name))
    }
    raids.push({ legs })
  }

  const served = new Set<string>()
  for (const r of raids) for (const l of r.legs) for (const t of l.tasks) served.add(t.quest.id)
  for (const t of anywhere) served.add(t.quest.id)
  return {
    raids,
    anywhere,
    questCount: served.size,
    objectiveCount:
      raids.reduce((n, r) => n + r.legs.reduce((m, l) => m + l.tasks.length, 0), 0) +
      anywhere.length,
    naiveRaids
  }
}
