import type { Quest } from './types'

/** Pour chaque quête, celles qui l'exigent directement */
export function unlocksOf(quests: Quest[]): Map<string, Quest[]> {
  const out = new Map<string, Quest[]>()
  for (const q of quests)
    for (const r of q.requires) {
      const list = out.get(r.id)
      if (list) list.push(q)
      else out.set(r.id, [q])
    }
  return out
}

/** Avancement d'un objectif (Kappa, Lightkeeper) */
export function goalProgress(
  quests: Quest[],
  done: Set<string>,
  goal: 'kappa' | 'lightkeeper'
): { done: number; total: number } {
  const wanted = quests.filter((q) => q[goal])
  return { done: wanted.filter((q) => done.has(q.id)).length, total: wanted.length }
}

export interface QuestNode {
  quest: Quest
  children: QuestNode[]
  /** Autres quêtes à faire avant, montrées ailleurs dans l'arbre */
  alsoAfter: Quest[]
}

/**
 * Les quêtes retenues par `include`, rangées en arbre de déblocage. Une quête n'apparaît qu'une
 * fois : sous celle de ses quêtes requises qui est la plus loin dans la chaîne. Les quêtes écartées
 * sont traversées, leurs suites se rattachent à la dernière retenue avant elles.
 */
export function questTree(quests: Quest[], include: (q: Quest) => boolean): QuestNode[] {
  const byId = new Map(quests.map((q) => [q.id, q]))
  const kept = new Set(quests.filter(include).map((q) => q.id))

  // Parents retenus les plus proches. Mémorisé, sinon des chaînes qui se recroisent font exploser
  // le calcul ; un résultat obtenu en coupant une boucle est partiel et n'est pas gardé.
  const memo = new Map<string, string[]>()
  const visiting = new Set<string>()
  const parentsOf = (id: string): { list: string[]; partial: boolean } => {
    const known = memo.get(id)
    if (known) return { list: known, partial: false }
    const found = new Set<string>()
    let partial = false
    visiting.add(id)
    for (const r of byId.get(id)?.requires ?? []) {
      if (!byId.has(r.id)) continue
      if (visiting.has(r.id)) partial = true
      else if (kept.has(r.id)) found.add(r.id)
      else {
        const above = parentsOf(r.id)
        partial ||= above.partial
        for (const p of above.list) found.add(p)
      }
    }
    visiting.delete(id)
    const list = [...found]
    if (!partial) memo.set(id, list)
    return { list, partial }
  }
  const parents = new Map([...kept].map((id) => [id, parentsOf(id).list]))

  const depths = new Map<string, number>()
  const depth = (id: string, seen: Set<string>): number => {
    const known = depths.get(id)
    if (known !== undefined) return known
    if (seen.has(id)) return 0
    seen.add(id)
    const d = Math.max(0, ...(parents.get(id) ?? []).map((p) => depth(p, seen) + 1))
    seen.delete(id)
    depths.set(id, d)
    return d
  }

  const nodes = new Map<string, QuestNode>(
    [...kept].map((id) => [id, { quest: byId.get(id)!, children: [], alsoAfter: [] }])
  )
  const main = new Map<string, string>()
  for (const [id, node] of nodes) {
    const sorted = [...parents.get(id)!].sort((a, b) => depth(b, new Set()) - depth(a, new Set()))
    // Jamais de boucle : on refuse le parent qui descend déjà de cette quête
    const under = (p: string | undefined): boolean => {
      for (let cur = p; cur; cur = main.get(cur)) if (cur === id) return true
      return false
    }
    const first = sorted.find((p) => !under(p))
    if (first) {
      main.set(id, first)
      nodes.get(first)!.children.push(node)
    }
    node.alsoAfter = sorted.filter((p) => p !== first).map((p) => byId.get(p)!)
  }

  const order = (list: QuestNode[]): QuestNode[] => {
    list.sort(
      (a, b) =>
        a.quest.minLevel - b.quest.minLevel || a.quest.name.localeCompare(b.quest.name, 'fr')
    )
    for (const n of list) order(n.children)
    return list
  }
  return order([...nodes.values()].filter((n) => !main.has(n.quest.id)))
}
