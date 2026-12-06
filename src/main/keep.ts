import { buildKeepList, type KeepEntry, type KeepFilters } from '../shared/keep'
import { itemTier } from '../shared/itemtier'
import { normalizeName, similarity } from '../shared/pricecheck'
import { CHAPTERS } from '../shared/story'
import type { GameMode } from '../shared/types'
import { getPriceIndex } from './prices'
import { getQuests } from './quests'
import { getHideout } from './tarkov'
import { loadProgress, loadQuestProgress, loadStoryProgress } from './progress'

/** Un nom de l'histoire n'est relié à un objet que si la ressemblance est quasi parfaite */
const STORY_MATCH = 0.9

export async function getKeepList(mode: GameMode, filters: KeepFilters): Promise<KeepEntry[]> {
  const [quests, questProgress, hideout, hideoutProgress, storyProgress, prices] =
    await Promise.all([
      getQuests(mode),
      loadQuestProgress(mode),
      getHideout(mode),
      loadProgress(mode),
      loadStoryProgress(mode),
      getPriceIndex(mode).catch(() => null)
    ])
  const byId = new Map(prices?.index.items.map((i) => [i.id, i]) ?? [])
  return buildKeepList(
    {
      quests: quests.quests,
      questProgress,
      stations: hideout.stations,
      hideoutProgress,
      chapters: CHAPTERS,
      storyProgress,
      item: (id) => {
        const it = byId.get(id)
        return it ? { name: it.name, iconLink: it.iconLink, tier: itemTier(it) } : null
      },
      resolve: (name) => {
        if (!prices) return null
        // Nom complet seulement : un mot isolé (« armes ») ressemblerait à un nom court
        const n = normalizeName(name)
        if (n.length < 6) return null
        let best: { id: string; score: number } | null = null
        prices.index.keys.forEach((k, i) => {
          const s = similarity(n, k.name)
          if (s >= STORY_MATCH && (!best || s > best.score))
            best = { id: prices.index.items[i].id, score: s }
        })
        return (best as { id: string } | null)?.id ?? null
      }
    },
    filters
  )
}
