import { app, shell, BrowserWindow, ipcMain, session } from 'electron'
import { join } from 'path'
import { readdir, rm } from 'fs/promises'
import { obsoleteCaches } from '../shared/caches'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { getHideout } from './tarkov'
import { getChangelog } from './changelog'
import { getTrackerLog } from './trackerlog'
import { initPosition } from './position'
import { exportData } from './dataexport'
import { applyImport, cancelImport, openImport } from './dataimport'
import { getIssue } from './feedback'
import { importFromTracker } from './trackerimport'
import { clearDeeplKey, deeplStatus, setDeeplKey, translateChangelog } from './deepl'
import { getMapImage, getMaps } from './maps'
import { getQuests } from './quests'
import {
  loadProgress,
  loadQuestProgress,
  loadStoryProgress,
  saveProgress,
  saveQuestProgress,
  saveStoryProgress
} from './progress'
import { initUpdater } from './updater'
import { initWarnings } from './warnings'
import { setNotifier } from './swr'
import { isInternalNavigation, safeExternalUrl } from './openext'
import { initScan } from './scan'
import { closeOverlay, initPriceCheck } from './pricecheck'
import { getKeepList } from './keep'
import { initQuestMedia } from './questmedia'
import { initGameLog } from './gamelog'
import { initPriceAlerts } from './pricealerts'
import { initSales } from './sales'
import { DEFAULT_KEEP_FILTERS, type KeepFilters } from '../shared/keep'
import { getMarket } from './market'
import { getTasks } from './tasks'
import { initRecognition } from './recognition'
import { initOcr } from './ocr'
import { applyAppIcon, initAppIcon } from './appicon'
import type { GameMode } from '../shared/types'
import type { StoryProgress } from '../shared/story/model.ts'
import {
  asMode,
  validateProgress,
  validateQuestProgress,
  validateStoryProgress
} from './ipcvalidate'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    show: false,
    autoHideMenuBar: true,
    // Icône par défaut (dessin original) ; celle choisie par le joueur la remplace ensuite
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      // Le jeu passe devant : les minuteurs doivent continuer à sonner à l'heure
      backgroundThrottling: false
    }
  })

  mainWindow.on('closed', closeOverlay)
  applyAppIcon(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    const url = safeExternalUrl(details.url)
    if (url) void shell.openExternal(url)
    return { action: 'deny' }
  })
  // Un lien sans target="_blank" ne doit pas faire quitter l'application à la fenêtre
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (isInternalNavigation(url, mainWindow.webContents.getURL())) return
    e.preventDefault()
    const ext = safeExternalUrl(url)
    if (ext) void shell.openExternal(ext)
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Anciens caches laissés par les changements de format : on les supprime en arrière-plan
  const dir = app.getPath('userData')
  void readdir(dir)
    .then((names) =>
      Promise.all(obsoleteCaches(names).map((n) => rm(join(dir, n), { force: true })))
    )
    .catch(() => {})

  // Aucune permission web (caméra, micro, géolocalisation, notifications web…) : l'appli n'en a pas besoin
  // Seules exceptions : le plein écran de la carte et la copie dans le presse-papiers
  const ALLOWED_PERMISSIONS = new Set(['fullscreen', 'clipboard-sanitized-write'])
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) =>
    callback(ALLOWED_PERMISSIONS.has(permission))
  )
  session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
    ALLOWED_PERMISSIONS.has(permission)
  )

  // Set app user model id for windows
  electronApp.setAppUserModelId('dev.tarkov-tracker.app')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.handle('market:get', (_e, mode: GameMode, force?: boolean) =>
    getMarket(asMode(mode), !!force)
  )
  ipcMain.handle('tasks:get', (_e, mode: GameMode, force?: boolean) =>
    getTasks(asMode(mode), !!force)
  )
  ipcMain.handle('hideout:get', (_e, mode: GameMode, force?: boolean) =>
    getHideout(asMode(mode), !!force)
  )
  ipcMain.handle('changelog:get', (_e, force?: boolean) => getChangelog(!!force))
  ipcMain.handle('trackerlog:get', (_e, force?: boolean) => getTrackerLog(!!force))
  ipcMain.handle('deepl:status', () => deeplStatus())
  ipcMain.handle('deepl:set-key', (_e, key: unknown) => setDeeplKey(key))
  ipcMain.handle('deepl:clear-key', () => clearDeeplKey())
  ipcMain.handle('changelog:translate', () => translateChangelog())
  ipcMain.handle('maps:get', (_e, mode: GameMode, force?: boolean) =>
    getMaps(asMode(mode), !!force)
  )
  ipcMain.handle(
    'maps:image',
    (_e, name: string, level?: number, detailed?: boolean, layer?: string) =>
      getMapImage(
        String(name),
        Number(level) || 0,
        detailed === true,
        typeof layer === 'string' ? layer : null
      )
  )
  ipcMain.handle('quests:get', (_e, mode: GameMode, force?: boolean) =>
    getQuests(asMode(mode), !!force)
  )
  ipcMain.handle('quests:progress:load', (_e, mode: GameMode) => loadQuestProgress(asMode(mode)))
  // Niveau et faction du joueur : modifiés depuis la barre latérale, lus partout dans les quêtes
  ipcMain.handle(
    'quests:profile:set',
    async (_e, mode: GameMode, patch: { level?: unknown; faction?: unknown }) => {
      const m = asMode(mode)
      const p = await loadQuestProgress(m)
      const level = Number(patch?.level)
      if (Number.isInteger(level) && level >= 1 && level <= 79) p.level = level
      if (patch?.faction === 'BEAR' || patch?.faction === 'USEC') p.faction = patch.faction
      await saveQuestProgress(m, p)
      for (const w of BrowserWindow.getAllWindows())
        w.webContents.send('quests:progress:changed', m)
    }
  )
  ipcMain.handle('quests:progress:save', (_e, mode: GameMode, p: unknown) =>
    saveQuestProgress(asMode(mode), validateQuestProgress(p))
  )
  ipcMain.handle('data:export', (e, local: unknown) =>
    exportData(local, BrowserWindow.fromWebContents(e.sender))
  )
  ipcMain.handle('data:import:open', (e, local: unknown) =>
    openImport(local, BrowserWindow.fromWebContents(e.sender))
  )
  ipcMain.handle('data:import:apply', (_e, modes: unknown, local: unknown) =>
    applyImport(modes, local)
  )
  ipcMain.handle('data:import:cancel', () => cancelImport())
  ipcMain.handle('feedback:issue', (_e, n: unknown) => getIssue(n))
  ipcMain.handle('tracker:import', async (_e, token: unknown) => {
    const result = await importFromTracker(token)
    for (const w of BrowserWindow.getAllWindows()) {
      w.webContents.send('quests:progress:changed', result.mode)
      w.webContents.send('progress:changed', result.mode)
    }
    return result
  })
  ipcMain.handle('story:progress:load', (_e, mode: GameMode) => loadStoryProgress(asMode(mode)))
  ipcMain.handle('story:progress:save', (_e, mode: GameMode, p: unknown) =>
    saveStoryProgress(asMode(mode), validateStoryProgress(p) as unknown as StoryProgress)
  )
  initQuestMedia()
  ipcMain.handle('keep:get', (_e, mode: GameMode, f: Partial<KeepFilters>) =>
    getKeepList(asMode(mode), { ...DEFAULT_KEEP_FILTERS, ...f })
  )
  ipcMain.handle('progress:load', (_e, mode: GameMode) => loadProgress(asMode(mode)))
  ipcMain.handle('progress:save', (_e, mode: GameMode, p: unknown) =>
    saveProgress(asMode(mode), validateProgress(p))
  )

  initWarnings()
  // Mise à jour de données en arrière-plan terminée (ou échouée) : les pages ouvertes se rafraîchissent
  setNotifier((u) => {
    for (const w of BrowserWindow.getAllWindows()) w.webContents.send('data:updated', u)
  })
  initUpdater()
  initScan()
  void initPriceCheck()
  void initGameLog()
  void initPosition()
  void initPriceAlerts()
  void initSales()
  initRecognition()
  initOcr()
  initAppIcon(icon)
  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
