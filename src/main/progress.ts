import { app } from 'electron'
import { join } from 'path'
import { readJson, writeJson } from './safejson'
import { addWarning } from './warnings'
import {
  emptyProgress,
  emptyQuestProgress,
  type GameMode,
  type Progress,
  type QuestProgress
} from '../shared/types'
import {
  emptyStoryProgress,
  normalizeStoryProgress,
  type StoryProgress
} from '../shared/story/model.ts'

/**
 * Lit un fichier de progression. Absent : valeur vide, sans bruit. Illisible : on restaure la copie
 * de secours si elle existe, sinon on repart de vide, mais l'original est mis de côté (jamais
 * écrasé) et le joueur est prévenu.
 */
async function load<T>(
  path: string,
  label: string,
  parse: (raw: unknown) => T,
  empty: () => T
): Promise<T> {
  const r = await readJson<unknown>(path)
  if (r.kind === 'ok') return parse(r.value)
  if (r.kind === 'missing') return empty()
  const kept = r.corruptCopy ? ` Le fichier abîmé est conservé : ${r.corruptCopy}.` : ''
  if (r.kind === 'recovered') {
    addWarning(`${label} : fichier illisible, dernière sauvegarde restaurée.${kept}`)
    return parse(r.value)
  }
  addWarning(`${label} : fichier illisible et aucune sauvegarde, progression remise à zéro.${kept}`)
  return empty()
}

async function save(path: string, label: string, data: unknown): Promise<void> {
  try {
    await writeJson(path, data)
  } catch (e) {
    addWarning(`${label} : sauvegarde impossible (${e instanceof Error ? e.message : String(e)}).`)
    throw e
  }
}

const progressPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `progress-${mode}.json`)

export const loadProgress = (mode: GameMode): Promise<Progress> =>
  load(
    progressPath(mode),
    'Progression de la planque',
    (raw) => ({ ...emptyProgress(), ...(raw as object) }),
    emptyProgress
  )

export const saveProgress = (mode: GameMode, p: Progress): Promise<void> =>
  save(progressPath(mode), 'Progression de la planque', p)

const questProgressPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `quests-progress-${mode}.json`)

export const loadQuestProgress = (mode: GameMode): Promise<QuestProgress> =>
  load(
    questProgressPath(mode),
    'Progression des quêtes',
    (raw) => ({ ...emptyQuestProgress(), ...(raw as object) }),
    emptyQuestProgress
  )

export const saveQuestProgress = (mode: GameMode, p: QuestProgress): Promise<void> =>
  save(questProgressPath(mode), 'Progression des quêtes', p)

const storyProgressPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `story-progress-${mode}.json`)

export const loadStoryProgress = (mode: GameMode): Promise<StoryProgress> =>
  load(
    storyProgressPath(mode),
    "Progression de l'histoire",
    normalizeStoryProgress,
    emptyStoryProgress
  )

export const saveStoryProgress = (mode: GameMode, p: StoryProgress): Promise<void> =>
  save(storyProgressPath(mode), "Progression de l'histoire", normalizeStoryProgress(p))
