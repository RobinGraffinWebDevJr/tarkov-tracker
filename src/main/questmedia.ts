import { app, ipcMain, shell } from 'electron'
import { join } from 'path'
import { mkdir, readdir, readFile } from 'fs/promises'
import { QUEST_MEDIA } from '../shared/questmedia'
import type { QuestMediaView } from '../shared/types'

const EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif'
}

/** `Object.hasOwn` : un identifiant comme « __proto__ » ou « constructor » n'est pas une entrée */
const mediaSet = (id: string): (typeof QUEST_MEDIA)[string] | undefined =>
  Object.hasOwn(QUEST_MEDIA, id) ? QUEST_MEDIA[id] : undefined

const rootDir = (): string => join(app.getPath('documents'), 'Tarkov Tracker', 'images-quetes')

async function load(questId: string): Promise<QuestMediaView | null> {
  const set = mediaSet(questId)
  if (!set) return null
  const dir = join(rootDir(), set.folder)
  await mkdir(dir, { recursive: true }).catch(() => {})
  const names = await readdir(dir).catch(() => [] as string[])
  const images = await Promise.all(
    set.images.map(async (img) => {
      const name = names.find((n) => {
        const [base, ext] = [n.replace(/\.[^.]+$/, ''), n.split('.').pop()?.toLowerCase() ?? '']
        return base.toLowerCase() === img.file && ext in EXT
      })
      if (!name) return { ...img, src: null }
      const ext = name.split('.').pop()!.toLowerCase()
      const data = await readFile(join(dir, name)).catch(() => null)
      return { ...img, src: data ? `data:${EXT[ext]};base64,${data.toString('base64')}` : null }
    })
  )
  return { folder: dir, wikiUrl: set.wikiUrl, images }
}

export function initQuestMedia(): void {
  ipcMain.handle('questmedia:get', (_e, questId: string) => load(String(questId)))
  ipcMain.handle('questmedia:open', async (_e, questId: string) => {
    const set = mediaSet(String(questId))
    if (!set) return
    const dir = join(rootDir(), set.folder)
    await mkdir(dir, { recursive: true })
    await shell.openPath(dir)
  })
}
