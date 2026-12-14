import { contextBridge, ipcRenderer } from 'electron'
import type {
  CatalogData,
  GameMode,
  HideoutData,
  GameLogSettings,
  GameLogStatus,
  QuestMediaView,
  MapsData,
  MarketData,
  PriceAlertView,
  PriceCheckResult,
  PriceSearchItem,
  PriceCheckSettings,
  Progress,
  QuestProgress,
  QuestsData,
  ScanPage,
  ScanStatus,
  TasksData,
  UpdateState
} from '../shared/types'
import type { PriceHistoryData, SaleView } from '../shared/sales'
import type { StoryProgress } from '../shared/story/model.ts'
import type { KeepEntry, KeepFilters } from '../shared/keep'
import type { LogDataView } from '../shared/logdata'
import type { BossIcon } from '../shared/bossicons'
import type { ChangelogData } from '../shared/changelog'
import type { TrackerLogData } from '../shared/trackerlog'
import type { DeeplResult, DeeplStatus } from '../shared/deepl'
import type { ImportOutcome, ImportPreview } from '../shared/dataimport'
import type { IssueState } from '../shared/feedback'
import type { PlayerPosition, PositionState } from '../shared/screenshot'
import type { TrackerImportResult } from '../shared/trackerimport'

// Custom APIs for renderer
const api = {
  getHideout: (mode: GameMode, force = false): Promise<HideoutData> =>
    ipcRenderer.invoke('hideout:get', mode, force),
  getChangelog: (force = false): Promise<ChangelogData> =>
    ipcRenderer.invoke('changelog:get', force),
  getTrackerLog: (force = false): Promise<TrackerLogData> =>
    ipcRenderer.invoke('trackerlog:get', force),
  getDeeplStatus: (): Promise<DeeplStatus> => ipcRenderer.invoke('deepl:status'),
  setDeeplKey: (key: string): Promise<DeeplStatus> => ipcRenderer.invoke('deepl:set-key', key),
  clearDeeplKey: (): Promise<void> => ipcRenderer.invoke('deepl:clear-key'),
  translateChangelog: (): Promise<DeeplResult> => ipcRenderer.invoke('changelog:translate'),
  getMaps: (mode: GameMode, force = false): Promise<MapsData> =>
    ipcRenderer.invoke('maps:get', mode, force),
  getMapImage: (
    name: string,
    level = 0,
    detailed = false,
    layer: string | null = null
  ): Promise<string | null> => ipcRenderer.invoke('maps:image', name, level, detailed, layer),
  getQuests: (mode: GameMode, force = false): Promise<QuestsData> =>
    ipcRenderer.invoke('quests:get', mode, force),
  loadQuestProgress: (mode: GameMode): Promise<QuestProgress> =>
    ipcRenderer.invoke('quests:progress:load', mode),
  saveQuestProgress: (mode: GameMode, p: QuestProgress): Promise<void> =>
    ipcRenderer.invoke('quests:progress:save', mode, p),
  setQuestProfile: (
    mode: GameMode,
    patch: { level?: number; faction?: 'BEAR' | 'USEC' }
  ): Promise<void> => ipcRenderer.invoke('quests:profile:set', mode, patch),
  loadStoryProgress: (mode: GameMode): Promise<StoryProgress> =>
    ipcRenderer.invoke('story:progress:load', mode),
  saveStoryProgress: (mode: GameMode, p: StoryProgress): Promise<void> =>
    ipcRenderer.invoke('story:progress:save', mode, p),
  getMarket: (mode: GameMode, force = false): Promise<MarketData> =>
    ipcRenderer.invoke('market:get', mode, force),
  getCatalog: (mode: GameMode, force = false): Promise<CatalogData> =>
    ipcRenderer.invoke('recog:catalog', mode, force),
  getGrids: (wanted: { id: string; url: string }[]): Promise<{ id: string; bytes: Uint8Array }[]> =>
    ipcRenderer.invoke('recog:grids', wanted),
  getLastScanSession: (): Promise<{ dir: string; pages: ScanPage[] } | null> =>
    ipcRenderer.invoke('recog:session'),
  getScanPage: (dir: string, file: string): Promise<Uint8Array | null> =>
    ipcRenderer.invoke('recog:page', dir, file),
  saveAnalysis: (dir: string, json: string): Promise<boolean> =>
    ipcRenderer.invoke('recog:save-analysis', dir, json),
  readNames: (pngs: Uint8Array[], lang = 'fr-FR'): Promise<{ reads: string[]; error?: string }> =>
    ipcRenderer.invoke('recog:ocr', pngs, lang),
  getTasks: (mode: GameMode, force = false): Promise<TasksData> =>
    ipcRenderer.invoke('tasks:get', mode, force),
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
  getQuestMedia: (questId: string): Promise<QuestMediaView | null> =>
    ipcRenderer.invoke('questmedia:get', questId),
  openQuestMediaFolder: (questId: string): Promise<void> =>
    ipcRenderer.invoke('questmedia:open', questId),
  getKeepList: (mode: GameMode, filters: KeepFilters): Promise<KeepEntry[]> =>
    ipcRenderer.invoke('keep:get', mode, filters),
  getGameLog: (): Promise<{ settings: GameLogSettings; status: GameLogStatus }> =>
    ipcRenderer.invoke('gamelog:get'),
  saveGameLog: (patch: Partial<GameLogSettings>): Promise<GameLogSettings> =>
    ipcRenderer.invoke('gamelog:save', patch),
  pickGameLogDir: (): Promise<GameLogSettings> => ipcRenderer.invoke('gamelog:pick'),
  importGameLog: (): Promise<{ events: number; sessions: number }> =>
    ipcRenderer.invoke('gamelog:import'),
  onGameLog: (cb: (s: GameLogStatus) => void): (() => void) => {
    const handler = (_e: unknown, s: GameLogStatus): void => cb(s)
    ipcRenderer.on('gamelog:status', handler)
    return () => ipcRenderer.removeListener('gamelog:status', handler)
  },
  getBossIcons: (): Promise<BossIcon[]> => ipcRenderer.invoke('icon:bosses'),
  getBossPortrait: (url: string): Promise<string> => ipcRenderer.invoke('icon:portrait', url),
  getAppIcon: (): Promise<{ id: string; name: string } | null> => ipcRenderer.invoke('icon:get'),
  setAppIcon: (id: string | null, name: string | null, png: string | null): Promise<void> =>
    ipcRenderer.invoke('icon:set', id, name, png),
  getLogData: (mode: GameMode): Promise<LogDataView> => ipcRenderer.invoke('gamelog:data', mode),
  onLogData: (cb: (mode: GameMode) => void): (() => void) => {
    const handler = (_e: unknown, mode: GameMode): void => cb(mode)
    ipcRenderer.on('gamelog:data:changed', handler)
    return () => ipcRenderer.removeListener('gamelog:data:changed', handler)
  },
  onRaid: (cb: (r: { map: string; mode: GameMode | null }) => void): (() => void) => {
    const handler = (_e: unknown, r: { map: string; mode: GameMode | null }): void => cb(r)
    ipcRenderer.on('gamelog:raid', handler)
    return () => ipcRenderer.removeListener('gamelog:raid', handler)
  },
  onRaidEnd: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on('gamelog:raid-end', handler)
    return () => ipcRenderer.removeListener('gamelog:raid-end', handler)
  },
  onQuestProgressChanged: (cb: (mode: GameMode) => void): (() => void) => {
    const handler = (_e: unknown, mode: GameMode): void => cb(mode)
    ipcRenderer.on('quests:progress:changed', handler)
    return () => ipcRenderer.removeListener('quests:progress:changed', handler)
  },
  exportData: (local: Record<string, string | null>): Promise<string | null> =>
    ipcRenderer.invoke('data:export', local),
  openDataImport: (local: Record<string, string | null>): Promise<ImportPreview | null> =>
    ipcRenderer.invoke('data:import:open', local),
  applyDataImport: (
    modes: { pvp: boolean; pve: boolean },
    local: Record<string, string | null>
  ): Promise<ImportOutcome> => ipcRenderer.invoke('data:import:apply', modes, local),
  cancelDataImport: (): Promise<void> => ipcRenderer.invoke('data:import:cancel'),
  getIssue: (n: number): Promise<IssueState> => ipcRenderer.invoke('feedback:issue', n),
  getPosition: (): Promise<PositionState> => ipcRenderer.invoke('position:get'),
  enablePosition: (on: boolean): Promise<PositionState> =>
    ipcRenderer.invoke('position:enable', on),
  pickPositionFolder: (): Promise<PositionState> => ipcRenderer.invoke('position:folder'),
  onPosition: (cb: (p: PlayerPosition | null) => void): (() => void) => {
    const handler = (_e: unknown, p: PlayerPosition | null): void => cb(p)
    ipcRenderer.on('position:changed', handler)
    return () => ipcRenderer.removeListener('position:changed', handler)
  },
  importFromTracker: (token: string): Promise<TrackerImportResult> =>
    ipcRenderer.invoke('tracker:import', token),
  onProgressChanged: (cb: (mode: GameMode) => void): (() => void) => {
    const handler = (_e: unknown, mode: GameMode): void => cb(mode)
    ipcRenderer.on('progress:changed', handler)
    return () => ipcRenderer.removeListener('progress:changed', handler)
  },
  getPriceSettings: (): Promise<{ settings: PriceCheckSettings; error: string | null }> =>
    ipcRenderer.invoke('price:settings'),
  savePriceSettings: (
    patch: Partial<PriceCheckSettings>
  ): Promise<{ settings: PriceCheckSettings; error: string | null }> =>
    ipcRenderer.invoke('price:settings:save', patch),
  listPriceAlerts: (mode: GameMode): Promise<PriceAlertView[]> =>
    ipcRenderer.invoke('pricealerts:list', mode),
  searchPriceItems: (mode: GameMode, text: string): Promise<PriceSearchItem[]> =>
    ipcRenderer.invoke('pricealerts:search', mode, text),
  addPriceAlert: (
    mode: GameMode,
    a: { itemId: string; name: string; target: number | null; dropPercent: number | null }
  ): Promise<boolean> => ipcRenderer.invoke('pricealerts:add', mode, a),
  removePriceAlert: (mode: GameMode, id: string): Promise<void> =>
    ipcRenderer.invoke('pricealerts:remove', mode, id),
  checkPriceAlerts: (): Promise<void> => ipcRenderer.invoke('pricealerts:check'),
  onPriceAlertsChanged: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on('pricealerts:changed', handler)
    return () => ipcRenderer.removeListener('pricealerts:changed', handler)
  },
  listSales: (mode: GameMode): Promise<SaleView[]> => ipcRenderer.invoke('sales:list', mode),
  addSale: (
    mode: GameMode,
    s: { itemId: string; name: string; quantity: number; target: number }
  ): Promise<boolean> => ipcRenderer.invoke('sales:add', mode, s),
  removeSale: (mode: GameMode, id: string): Promise<void> =>
    ipcRenderer.invoke('sales:remove', mode, id),
  getPriceHistory: (mode: GameMode, itemId: string): Promise<PriceHistoryData> =>
    ipcRenderer.invoke('sales:history', mode, itemId),
  onSalesChanged: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on('sales:changed', handler)
    return () => ipcRenderer.removeListener('sales:changed', handler)
  },
  getLastPrice: (): Promise<PriceCheckResult | null> => ipcRenderer.invoke('price:last'),
  testPrice: (): Promise<void> => ipcRenderer.invoke('price:test'),
  openPriceDir: (): Promise<void> => ipcRenderer.invoke('price:open-dir'),
  onPrice: (cb: (r: PriceCheckResult) => void): (() => void) => {
    const handler = (_e: unknown, r: PriceCheckResult): void => cb(r)
    ipcRenderer.on('price:result', handler)
    return () => ipcRenderer.removeListener('price:result', handler)
  },
  getUpdateState: (): Promise<UpdateState> => ipcRenderer.invoke('update:get'),
  checkUpdate: (): Promise<UpdateState> => ipcRenderer.invoke('update:check'),
  installUpdate: (): Promise<void> => ipcRenderer.invoke('update:install'),
  onUpdate: (cb: (s: UpdateState) => void): (() => void) => {
    const handler = (_e: unknown, s: UpdateState): void => cb(s)
    ipcRenderer.on('update:changed', handler)
    return () => ipcRenderer.removeListener('update:changed', handler)
  },
  /** Une donnée en cache vient d'être mise à jour en arrière-plan (ou la mise à jour a échoué) */
  onDataUpdated: (
    cb: (u: { kind: string; mode: GameMode; error?: string }) => void
  ): (() => void) => {
    const handler = (_e: unknown, u: { kind: string; mode: GameMode; error?: string }): void =>
      cb(u)
    ipcRenderer.on('data:updated', handler)
    return () => ipcRenderer.removeListener('data:updated', handler)
  },
  /** Avertissements du processus principal (progression restaurée, sauvegarde impossible…) */
  getWarnings: (): Promise<string[]> => ipcRenderer.invoke('app:warnings'),
  onWarning: (cb: (message: string) => void): (() => void) => {
    const handler = (_e: unknown, m: string): void => cb(m)
    ipcRenderer.on('app:warning', handler)
    return () => ipcRenderer.removeListener('app:warning', handler)
  }
}
export type Api = typeof api

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.api = api
}
