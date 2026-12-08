import { SKILL_FR } from './skillnames.ts'
import type { QuestRewards } from './types.ts'

/** Récompenses telles que les donne tarkov.dev (seulement les champs utilisés) */
export interface RawRewards {
  traderStanding?: { standing: number; trader: string }[]
  items?: { item: string; count: number }[]
  offerUnlock?: { level: number; item: string; trader: string }[]
  skillLevelReward?: { level: number; skill: string }[]
  craftUnlock?: { level: number; item: string; station?: string }[]
  traderUnlock?: string[]
}

export interface RewardNames {
  item: (id: string) => string
  trader: (id: string) => string
  /** Nom français d'une zone de la planque ('' si inconnue) */
  station?: (id: string) => string
}

/** Récompenses d'une quête en français ; undefined s'il n'y en a aucune à montrer. */
export function toRewards(
  raw: RawRewards | undefined,
  experience: number | undefined,
  names: RewardNames
): QuestRewards | undefined {
  if (!raw)
    return experience
      ? { xp: experience, items: [], standing: [], skills: [], unlocks: [] }
      : undefined
  const items = (raw.items ?? [])
    .map((i) => ({ name: names.item(i.item), count: i.count }))
    .filter((i) => i.name)
  const standing = (raw.traderStanding ?? [])
    .filter((s) => s.standing !== 0)
    .map((s) => ({ trader: names.trader(s.trader), value: s.standing }))
    .filter((s) => s.trader)
  const skills = (raw.skillLevelReward ?? []).map((s) => ({
    skill: SKILL_FR[s.skill] ?? s.skill,
    level: s.level
  }))
  const unlocks = [
    ...(raw.offerUnlock ?? []).map(
      (o) => `${names.item(o.item)} chez ${names.trader(o.trader)} (niveau ${o.level})`
    ),
    ...(raw.craftUnlock ?? []).map((c) => {
      const zone = c.station ? (names.station?.(c.station) ?? '') : ''
      return `Recette : ${names.item(c.item)}${zone ? ` (${zone} niveau ${c.level})` : ''}`
    }),
    ...(raw.traderUnlock ?? []).map((t) => `Accès au marchand ${names.trader(t)}`)
  ].filter((u) => !u.includes('undefined'))
  if (!experience && !items.length && !standing.length && !skills.length && !unlocks.length)
    return undefined
  return { ...(experience ? { xp: experience } : {}), items, standing, skills, unlocks }
}
