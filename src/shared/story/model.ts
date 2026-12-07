/**
 * Histoire principale d'Escape from Tarkov : 10 chapitres, dont « Le ticket » et ses 4 fins.
 *
 * Données écrites à la main en français : tarkov.dev ne publie pas encore les chapitres (seulement
 * en version de développement, incomplète). Sources : wiki Escape from Tarkov (Fandom, CC BY-NC-SA),
 * noms officiels français de tarkov.dev, positions recoupées (voir places.ts).
 */

/** Fins du jeu */
export type Ending = 'savior' | 'debtor' | 'survivor' | 'fallen'

export const ENDING_LABEL: Record<Ending, string> = {
  savior: 'Sauveur',
  debtor: 'Débiteur',
  survivor: 'Survivant',
  fallen: 'Sombré'
}

export interface StoryStep {
  /** Identifiant stable : sert de clé dans la progression sauvegardée, ne jamais le changer */
  id: string
  text: string
  optional?: boolean
  /** Marchand ou personnage à qui parler / remettre quelque chose */
  npc?: string
  /** Map (normalizedName tarkov.dev) où se fait l'étape */
  map?: string
  /** Clé d'un lieu de PLACES (position vérifiée ou secteur) */
  place?: string
  /** Où exactement, en clair */
  where?: string
  /** Objets demandés ou utiles */
  items?: string[]
  /** Délai d'attente avant la suite */
  wait?: string
  rewards?: string[]
  /** Conseil, piège, précision */
  tip?: string
}

export interface StoryOption {
  id: string
  label: string
  /** Ce que ce choix entraîne */
  consequences: string[]
  rewards?: string[]
  /** Fin vers laquelle mène ce choix */
  ending?: Ending
  /** Suite propre à ce choix */
  blocks: StoryBlock[]
}

/** Condition sur un choix déjà fait (dans ce chapitre ou un autre) */
export type StoryCond =
  { choice: string; is: string } | { choice: string; undecided: true } | { any: StoryCond[] }

export type StoryBlock =
  | { kind: 'steps'; id: string; title?: string; steps: StoryStep[] }
  | {
      kind: 'choice'
      /** Identifiant du choix dans la progression (ex. fs.case) */
      id: string
      question: string
      /** Définitif dans le jeu */
      irreversible: boolean
      /** Pas un choix mais un résultat (ex. délai tenu ou non) */
      outcome?: boolean
      note?: string
      options: StoryOption[]
    }
  | { kind: 'when'; id: string; title: string; when: StoryCond; blocks: StoryBlock[] }

export interface StoryChapter {
  id: string
  /** Nom officiel français */
  name: string
  /** Nom anglais (recherche, wiki) */
  nameEn: string
  /** Ordre de l'histoire (1 à 10) */
  order: number
  summary: string
  /** Comment le chapitre se débloque */
  start: string
  maps: string[]
  blocks: StoryBlock[]
  /** Récompenses de fin de chapitre */
  rewards?: string[]
  wiki: string
}

export interface StoryPin {
  map: string
  x: number
  z: number
}

export interface StoryProgress {
  /** Étapes faites */
  done: string[]
  /** Choix faits : id du choix → id de l'option */
  choices: Record<string, string>
  /** Positions posées à la main sur la carte : id d'étape → position */
  pins: Record<string, StoryPin>
}

export const emptyStoryProgress = (): StoryProgress => ({ done: [], choices: {}, pins: {} })

/** Une condition est-elle remplie par les choix faits ? */
export function condMet(c: StoryCond, choices: Record<string, string>): boolean {
  if ('any' in c) return c.any.some((x) => condMet(x, choices))
  if ('undecided' in c) return choices[c.choice] === undefined
  return choices[c.choice] === c.is
}

export interface VisibleStep {
  step: StoryStep
  chapter: StoryChapter
}

/**
 * Étapes sur le chemin du joueur : branches choisies et conditions remplies. Les branches d'un choix
 * pas encore fait ne comptent pas (on ne sait pas encore lequel sera pris).
 */
export function pathSteps(chapter: StoryChapter, choices: Record<string, string>): StoryStep[] {
  const out: StoryStep[] = []
  const walk = (blocks: StoryBlock[]): void => {
    for (const b of blocks) {
      if (b.kind === 'steps') out.push(...b.steps)
      else if (b.kind === 'when') {
        if (condMet(b.when, choices)) walk(b.blocks)
      } else {
        const picked = b.options.find((o) => o.id === choices[b.id])
        if (picked) walk(picked.blocks)
      }
    }
  }
  walk(chapter.blocks)
  return out
}

/** Choix du chapitre encore à faire sur le chemin du joueur */
export function pendingChoices(chapter: StoryChapter, choices: Record<string, string>): string[] {
  const out: string[] = []
  const walk = (blocks: StoryBlock[]): void => {
    for (const b of blocks) {
      if (b.kind === 'when') {
        if (condMet(b.when, choices)) walk(b.blocks)
      } else if (b.kind === 'choice') {
        const picked = b.options.find((o) => o.id === choices[b.id])
        if (picked) walk(picked.blocks)
        else out.push(b.id)
      }
    }
  }
  walk(chapter.blocks)
  return out
}

export interface ChapterProgress {
  /** Étapes obligatoires faites / à faire sur le chemin connu */
  done: number
  total: number
  /** Choix encore à faire : la suite du chapitre en dépend */
  pending: number
  status: 'todo' | 'started' | 'done'
  /** Première étape obligatoire pas faite */
  next: StoryStep | null
}

export function chapterProgress(chapter: StoryChapter, p: StoryProgress): ChapterProgress {
  const done = new Set(p.done)
  const steps = pathSteps(chapter, p.choices).filter((s) => !s.optional)
  const n = steps.filter((s) => done.has(s.id)).length
  const pending = pendingChoices(chapter, p.choices).length
  const anyDone = pathSteps(chapter, p.choices).some((s) => done.has(s.id))
  return {
    done: n,
    total: steps.length,
    pending,
    status:
      n === steps.length && pending === 0 && steps.length > 0
        ? 'done'
        : anyDone || Object.keys(p.choices).some((c) => c.startsWith(`${chapter.id}.`))
          ? 'started'
          : 'todo',
    next: steps.find((s) => !done.has(s.id)) ?? null
  }
}

/** Toutes les étapes du chapitre, toutes branches confondues (contrôle des données, recherche) */
export function allSteps(chapter: StoryChapter): StoryStep[] {
  const out: StoryStep[] = []
  const walk = (blocks: StoryBlock[]): void => {
    for (const b of blocks) {
      if (b.kind === 'steps') out.push(...b.steps)
      else if (b.kind === 'when') walk(b.blocks)
      else for (const o of b.options) walk(o.blocks)
    }
  }
  walk(chapter.blocks)
  return out
}

/** Tous les choix du chapitre (contrôle des données) */
export function allChoices(chapter: StoryChapter): Extract<StoryBlock, { kind: 'choice' }>[] {
  const out: Extract<StoryBlock, { kind: 'choice' }>[] = []
  const walk = (blocks: StoryBlock[]): void => {
    for (const b of blocks) {
      if (b.kind === 'when') walk(b.blocks)
      else if (b.kind === 'choice') {
        out.push(b)
        for (const o of b.options) walk(o.blocks)
      }
    }
  }
  walk(chapter.blocks)
  return out
}

/** Fins encore possibles vu les choix faits (toutes si aucun choix) */
export function reachableEndings(chapter: StoryChapter, choices: Record<string, string>): Ending[] {
  const out = new Set<Ending>()
  const walk = (blocks: StoryBlock[], ending?: Ending): void => {
    for (const b of blocks) {
      if (b.kind === 'when') {
        if (condMet(b.when, choices)) walk(b.blocks, ending)
      } else if (b.kind === 'choice') {
        const picked = b.options.find((o) => o.id === choices[b.id])
        for (const o of picked ? [picked] : b.options) {
          if (o.ending) out.add(o.ending)
          walk(o.blocks, o.ending ?? ending)
        }
      }
    }
  }
  walk(chapter.blocks)
  return (['savior', 'debtor', 'survivor', 'fallen'] as Ending[]).filter((e) => out.has(e))
}

/** Coche toutes les étapes obligatoires du chemin jusqu'à celle-ci (incluse) */
export function checkUpTo(chapter: StoryChapter, p: StoryProgress, stepId: string): StoryProgress {
  const steps = pathSteps(chapter, p.choices)
  const i = steps.findIndex((s) => s.id === stepId)
  if (i < 0) return p
  const done = new Set(p.done)
  for (const s of steps.slice(0, i + 1)) if (!s.optional || s.id === stepId) done.add(s.id)
  return { ...p, done: [...done] }
}

/**
 * Cocher ou décocher une étape. Changer un choix ne décoche rien dans les branches abandonnées :
 * revenir sur le choix retrouve ce qui était coché.
 */
export function toggleStep(p: StoryProgress, id: string, on: boolean): StoryProgress {
  const done = new Set(p.done)
  if (on) done.add(id)
  else done.delete(id)
  return { ...p, done: [...done] }
}

export function setChoice(
  p: StoryProgress,
  choiceId: string,
  option: string | null
): StoryProgress {
  const choices = { ...p.choices }
  if (option === null) delete choices[choiceId]
  else choices[choiceId] = option
  return { ...p, choices }
}

export function setPin(p: StoryProgress, stepId: string, pin: StoryPin | null): StoryProgress {
  const pins = { ...p.pins }
  if (pin === null) delete pins[stepId]
  else pins[stepId] = pin
  return { ...p, pins }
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
