import { contextBridge, ipcRenderer } from 'electron'
import type {
  GameMode,
  HideoutData,
  MapsData,
  Progress,
  QuestProgress,
  QuestsData,
  ScanStatus,
  UpdateState
} from '../shared/types'
import type { StoryProgress } from '../shared/story/model.ts'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  getHideout: (mode: GameMode, force = false): Promise<HideoutData> =>
    ipcRenderer.invoke('hideout:get', mode, force),
  getMaps: (mode: GameMode, force = false): Promise<MapsData> =>
    ipcRenderer.invoke('maps:get', mode, force),
  getMapImage: (name: string, level = 0): Promise<string | null> =>
    ipcRenderer.invoke('maps:image', name, level),
  getQuests: (mode: GameMode, force = false): Promise<QuestsData> =>
    ipcRenderer.invoke('quests:get', mode, force),
  loadQuestProgress: (mode: GameMode): Promise<QuestProgress> =>
    ipcRenderer.invoke('quests:progress:load', mode),
  saveQuestProgress: (mode: GameMode, p: QuestProgress): Promise<void> =>
    ipcRenderer.invoke('quests:progress:save', mode, p),
  loadStoryProgress: (mode: GameMode): Promise<StoryProgress> =>
    ipcRenderer.invoke('story:progress:load', mode),
  saveStoryProgress: (mode: GameMode, p: StoryProgress): Promise<void> =>
    ipcRenderer.invoke('story:progress:save', mode, p),
  loadProgress: (mode: GameMode): Promise<Progress> => ipcRenderer.invoke('progress:load', mode),
  saveProgress: (mode: GameMode, p: Progress): Promise<void> =>
    ipcRenderer.invoke('progress:save', mode, p),
  getScan: (): Promise<ScanStatus> => ipcRenderer.invoke('scan:get'),
  startScan: (): Promise<void> => ipcRenderer.invoke('scan:start'),
  stopScan: (): Promise<void> => ipcRenderer.invoke('scan:stop'),
  openScanDir: (): Promise<void> => ipcRenderer.invoke('scan:open-dir'),
  onScan: (cb: (s: ScanStatus) => void): (() => void) => {
    const handler = (_e: unknown, s: ScanStatus): void => cb(s)
    ipcRenderer.on('scan:changed', handler)
    return () => ipcRenderer.removeListener('scan:changed', handler)
  },
  getUpdateState: (): Promise<UpdateState> => ipcRenderer.invoke('update:get'),
  checkUpdate: (): Promise<UpdateState> => ipcRenderer.invoke('update:check'),
  installUpdate: (): Promise<void> => ipcRenderer.invoke('update:install'),
  onUpdate: (cb: (s: UpdateState) => void): (() => void) => {
    const handler = (_e: unknown, s: UpdateState): void => cb(s)
    ipcRenderer.on('update:changed', handler)
    return () => ipcRenderer.removeListener('update:changed', handler)
  }
}
export type Api = typeof api

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
