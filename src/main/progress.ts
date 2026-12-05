import { app } from 'electron'
import { join } from 'path'
import { readFile, writeFile } from 'fs/promises'
import {
  emptyProgress,
  emptyQuestProgress,
  type GameMode,
  type Progress,
  type QuestProgress
} from '../shared/types'

const progressPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `progress-${mode}.json`)

export async function loadProgress(mode: GameMode): Promise<Progress> {
  try {
    return { ...emptyProgress(), ...JSON.parse(await readFile(progressPath(mode), 'utf-8')) }
  } catch {
    return emptyProgress()
  }
}

export async function saveProgress(mode: GameMode, p: Progress): Promise<void> {
  await writeFile(progressPath(mode), JSON.stringify(p, null, 2))
}

const questProgressPath = (mode: GameMode): string =>
  join(app.getPath('userData'), `quests-progress-${mode}.json`)

export async function loadQuestProgress(mode: GameMode): Promise<QuestProgress> {
  try {
    return {
      ...emptyQuestProgress(),
      ...JSON.parse(await readFile(questProgressPath(mode), 'utf-8'))
    }
  } catch {
    return emptyQuestProgress()
  }
}

export async function saveQuestProgress(mode: GameMode, p: QuestProgress): Promise<void> {
  await writeFile(questProgressPath(mode), JSON.stringify(p, null, 2))
}
