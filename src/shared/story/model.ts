/**
 * Histoire principale d'Escape from Tarkov : 10 chapitres. L'appli ne garde que le squelette
 * (identifiant, nom officiel français de tarkov.dev, ordre, maps, lieux mesurés par nos soins) et
 * renvoie vers le wiki pour le détail. La progression est un simple fait / pas fait par chapitre.
 */

export interface StoryChapter {
  /** Identifiant stable : sert de clé dans la progression sauvegardée, ne jamais le changer */
  id: string
  /** Nom officiel français */
  name: string
  /** Nom anglais (recherche, wiki) */
  nameEn: string
  /** Ordre de l'histoire (1 à 10) */
  order: number
  maps: string[]
  /** Clés de lieux de PLACES (positions mesurées) liés au chapitre */
  places: string[]
  wiki: string
}

export interface StoryPin {
  map: string
  x: number
  z: number
}

export interface StoryProgress {
  /**
   * Chapitres faits (ids de chapitre). Les anciens ids d'étapes d'une version précédente peuvent
   * rester dans le fichier : ils sont ignorés.
   */
  done: string[]
  /** Hérité des versions précédentes : conservé tel quel dans la sauvegarde, plus utilisé */
  choices: Record<string, string>
  pins: Record<string, StoryPin>
}

export const emptyStoryProgress = (): StoryProgress => ({ done: [], choices: {}, pins: {} })

/** Un chapitre est-il fait ? */
export const isChapterDone = (chapter: StoryChapter, p: StoryProgress): boolean =>
  p.done.includes(chapter.id)

/** Coche ou décoche un chapitre */
export function toggleChapter(p: StoryProgress, chapterId: string, on: boolean): StoryProgress {
  const done = new Set(p.done)
  if (on) done.add(chapterId)
  else done.delete(chapterId)
  return { ...p, done: [...done] }
}

/** Chapitres faits / total, en ignorant les ids inconnus (anciennes étapes) */
export function storyCount(
  chapters: StoryChapter[],
  p: StoryProgress
): { done: number; total: number } {
  return { done: chapters.filter((c) => isChapterDone(c, p)).length, total: chapters.length }
}

/** Nettoie une progression lue sur disque (fichier ancien ou modifié à la main) */
export function normalizeStoryProgress(raw: unknown): StoryProgress {
  const r = (raw ?? {}) as Partial<StoryProgress>
  const done = Array.isArray(r.done) ? r.done.filter((x): x is string => typeof x === 'string') : []
  const choices: Record<string, string> = {}
  for (const [k, v] of Object.entries(r.choices ?? {})) if (typeof v === 'string') choices[k] = v
  const pins: Record<string, StoryPin> = {}
  for (const [k, v] of Object.entries(r.pins ?? {})) {
    const pin = v as Partial<StoryPin>
    if (typeof pin?.map === 'string' && Number.isFinite(pin.x) && Number.isFinite(pin.z))
      pins[k] = { map: pin.map, x: Number(pin.x), z: Number(pin.z) }
  }
  return { done, choices, pins }
}
