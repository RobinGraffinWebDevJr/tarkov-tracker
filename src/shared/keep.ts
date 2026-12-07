/**
 * Liste « à garder » : les objets dont le joueur a besoin pour ses quêtes, sa planque et
 * l'histoire, selon les sources qu'il choisit. Logique pure, testée sans Electron.
 */
import { computeMissing } from './compute.ts'
import type { ItemTier } from './itemtier.ts'
import { questStatus } from './quests.ts'
import { chapterProgress, pathSteps } from './story/model.ts'
import type { StoryChapter, StoryProgress } from './story/model.ts'
import type { HideoutStation, Progress, Quest, QuestProgress } from './types.ts'

export type KeepSource = 'quests' | 'hideout' | 'story'

export interface KeepFilters {
  /** Quêtes en cours seulement, ou aussi celles qu'on peut prendre maintenant */
  quests: 'off' | 'active' | 'available'
  /** Planque : prochain niveau de chaque zone, ou jusqu'au bout */
  hideout: 'off' | 'next' | 'all'
  /** Histoire : chapitres commencés, ou tous ceux pas finis */
  story: 'off' | 'started' | 'all'
  /** Quêtes et histoire limitées à une map (id tarkov.dev), null = toutes */
  map: string | null
}

export const DEFAULT_KEEP_FILTERS: KeepFilters = {
  quests: 'active',
  hideout: 'next',
  story: 'started',
  map: null
}

export interface KeepReason {
  source: KeepSource
  /** Quête, zones de la planque ou étape de l'histoire */
  label: string
  count: number
  fir: boolean
  /** Ce qu'on en fait : remettre, poser, marquer, construire… */
  action: string
}

export interface KeepEntry {
  /** Classe de protection ou palier de pénétration, si l'objet en a un */
  tier?: ItemTier | null
  /** Objet, groupe d'objets ou texte de l'histoire non reconnu */
  key: string
  itemId: string | null
  name: string
  iconLink: string | null
  /** Nombre d'objets interchangeables (un seul parmi la liste suffit) */
  anyOf: number
  count: number
  fir: boolean
  reasons: KeepReason[]
}

export interface ItemInfo {
  name: string
  iconLink: string | null
  tier?: ItemTier | null
}

export interface KeepInput {
  quests: Quest[]
  questProgress: QuestProgress
  stations: HideoutStation[]
  hideoutProgress: Progress
  chapters: StoryChapter[]
  storyProgress: StoryProgress
  /** Nom et icône d'un objet par son id */
  item: (id: string) => ItemInfo | null
  /** Id de l'objet nommé dans un texte de l'histoire, null si aucun ne correspond sûrement */
  resolve: (name: string) => string | null
}

const ACTION: Record<string, string> = {
  giveItem: 'à remettre',
  plantItem: 'à poser',
  mark: 'pour marquer'
}

/** « 3 disques durs du compartiment C-1 (trouvés en raid) » → quantité, nom, trouvé en raid */
export function parseStoryItem(text: string): { count: number; name: string; fir: boolean } {
  const fir = /trouv[ée]e?s? en raid/i.test(text)
  const m = /^(\d+)\s+(.*)$/.exec(text.trim())
  const rest = m ? m[2] : text.trim()
  const name = rest.replace(/\s*\([^)]*\)\s*/g, ' ').trim()
  return { count: m ? Number(m[1]) : 1, name, fir }
}

/** L'argent demandé par l'histoire n'est pas un objet à ramasser */
const isMoney = (text: string): boolean => /\b(roubles|dollars|euros)\b|₽|\$|€/i.test(text)

export function buildKeepList(input: KeepInput, f: KeepFilters): KeepEntry[] {
  const acc = new Map<string, KeepEntry>()
  const add = (
    key: string,
    base: Omit<KeepEntry, 'key' | 'count' | 'fir' | 'reasons' | 'tier'>,
    r: KeepReason
  ): void => {
    let e = acc.get(key)
    if (!e) {
      const tier = base.itemId ? (input.item(base.itemId)?.tier ?? null) : null
      e = { key, ...base, tier, count: 0, fir: false, reasons: [] }
      acc.set(key, e)
    }
    e.count += r.count
    e.fir ||= r.fir
    e.reasons.push(r)
  }

  if (f.quests !== 'off') {
    const p = input.questProgress
    const done = new Set(p.done)
    const active = new Set(p.active)
    for (const q of input.quests) {
      const st = questStatus(q, p, done, active)
      if (st !== 'active' && !(f.quests === 'available' && st === 'available')) continue
      for (const o of q.objectives) {
        if (o.optional || !o.items?.length) continue
        const maps = o.maps?.length ? o.maps : q.map ? [q.map] : []
        if (f.map && !maps.includes(f.map)) continue
        const reason: KeepReason = {
          source: 'quests',
          label: q.name,
          count: o.count ?? 1,
          fir: !!o.foundInRaid,
          action: ACTION[o.type] ?? 'pour la quête'
        }
        if (o.items.length === 1) {
          const info = input.item(o.items[0])
          add(
            o.items[0],
            {
              itemId: o.items[0],
              name: info?.name ?? o.text,
              iconLink: info?.iconLink ?? null,
              anyOf: 1
            },
            reason
          )
        } else {
          // Plusieurs objets possibles : une ligne pour le groupe, nommée d'après l'objectif
          add(
            `group:${o.id}`,
            { itemId: null, name: o.text, iconLink: null, anyOf: o.items.length },
            reason
          )
        }
      }
    }
  }

  if (f.hideout !== 'off') {
    for (const m of computeMissing(input.stations, input.hideoutProgress, {
      onlyNextLevel: f.hideout === 'next'
    })) {
      if (m.missing <= 0 || m.kind === 'currency') continue
      add(
        m.itemId,
        { itemId: m.itemId, name: m.name, iconLink: m.iconLink, anyOf: 1 },
        {
          source: 'hideout',
          label: m.stations.join(', '),
          count: m.missing,
          fir: m.kind === 'fir',
          action: 'à construire'
        }
      )
    }
  }

  if (f.story !== 'off') {
    const sp = input.storyProgress
    const done = new Set(sp.done)
    for (const c of input.chapters) {
      const status = chapterProgress(c, sp).status
      if (status === 'done' || (f.story === 'started' && status !== 'started')) continue
      for (const s of pathSteps(c, sp.choices)) {
        if (done.has(s.id) || !s.items?.length) continue
        if (f.map && s.map !== f.map) continue
        for (const text of s.items) {
          if (isMoney(text)) continue
          const { count, name, fir } = parseStoryItem(text)
          const id = input.resolve(name)
          const info = id ? input.item(id) : null
          add(
            id ?? `story:${normalizeKey(name)}`,
            {
              itemId: id,
              name: info?.name ?? name.charAt(0).toUpperCase() + name.slice(1),
              iconLink: info?.iconLink ?? null,
              anyOf: 1
            },
            {
              source: 'story',
              label: `${c.name} : ${s.text}`,
              count,
              fir,
              action: 'pour l’histoire'
            }
          )
        }
      }
    }
  }

  const order: Record<KeepSource, number> = { quests: 0, story: 1, hideout: 2 }
  return [...acc.values()].sort(
    (a, b) =>
      Number(b.fir) - Number(a.fir) ||
      Math.min(...a.reasons.map((r) => order[r.source])) -
        Math.min(...b.reasons.map((r) => order[r.source])) ||
      a.name.localeCompare(b.name, 'fr')
  )
}

const normalizeKey = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')

/** Raisons de garder un objet précis (pour le raccourci prix) */
export function keepReasonsFor(list: KeepEntry[], itemId: string): KeepReason[] {
  return list.find((e) => e.itemId === itemId)?.reasons ?? []
}
