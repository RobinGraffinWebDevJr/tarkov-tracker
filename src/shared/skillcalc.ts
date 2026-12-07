/**
 * Calculs sur la progression des compétences et recherche dans leur liste.
 * Logique pure, testée sans Electron.
 */
import { SKILLS, type Skill, type SkillCategory } from './skills.ts'

/** Niveau maximum d'une compétence : le niveau Élite */
export const ELITE_LEVEL = 51

/** Points à gagner pour passer au niveau n : 10 pour le niveau 1, +10 par niveau, plafonné à 100 */
export function pointsForLevel(n: number): number {
  if (!Number.isInteger(n) || n < 1) return 0
  return Math.min(100, 10 * n)
}

/** Points restants pour passer du niveau `from` au niveau `to` (bornés entre 0 et 51) */
export function pointsBetween(from: number, to: number): number {
  const a = Math.max(0, Math.min(ELITE_LEVEL, Math.floor(from)))
  const b = Math.max(0, Math.min(ELITE_LEVEL, Math.floor(to)))
  let total = 0
  for (let n = a + 1; n <= b; n++) total += pointsForLevel(n)
  return total
}

const fold = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Compétences dont le nom, le résumé ou les effets contiennent le texte, dans une catégorie */
export function searchSkills(text: string, category: SkillCategory | 'all' = 'all'): Skill[] {
  const q = fold(text.trim())
  return SKILLS.filter((s) => {
    if (category !== 'all' && s.category !== category) return false
    if (!q) return true
    return fold([s.name, s.summary, ...s.effects, ...s.elite].join(' ')).includes(q)
  })
}
