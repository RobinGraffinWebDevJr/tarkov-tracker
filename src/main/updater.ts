import { app, BrowserWindow, ipcMain } from 'electron'
import { createHash } from 'crypto'
import { createWriteStream } from 'fs'
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { spawn } from 'child_process'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import { isNewer } from '../shared/version'
import { REPO } from '../shared/feedback'
import { UPDATE_SCRIPT, isTrustedAssetUrl, updateScriptArgs } from '../shared/updatescript'
import type { UpdateState } from '../shared/types'

/**
 * Mise à jour depuis les Releases GitHub (même principe que poe2-tracker) :
 * vérification au lancement puis toutes les 15 minutes, téléchargement SEULEMENT sur clic,
 * contrôle de l'empreinte SHA-256 publiée avec la release, puis remplacement de l'exe par un
 * script détaché une fois l'appli fermée (voir shared/updatescript.ts) et relance.
 * Actif uniquement pour l'exe portable Windows (variable PORTABLE_EXECUTABLE_FILE posée par
 * electron-builder) ; en développement, rien ne se passe.
 */
const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`
const ASSET = 'tarkov-tracker-windows-x64.exe'
/** Bien sous la limite de l'API GitHub sans compte (60 requêtes par heure, partagées par IP). */
const EVERY_MS = 15 * 60 * 1000
/** Délai maximal d'une requête de contrôle, d'un téléchargement de l'exe (connexion lente) */
const CHECK_TIMEOUT_MS = 20_000
const SHA_TIMEOUT_MS = 20_000
const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000
/** Préfixe du dossier temporaire qui contient le script de remplacement */
const SCRIPT_DIR_PREFIX = 'tarkov-tracker-update-'
const USER_AGENT = `tarkov-tracker/${app.getVersion()}`

interface Release {
  tag_name: string
  assets: { name: string; browser_download_url: string }[]
}

let state: UpdateState = { kind: 'disabled', version: app.getVersion() }
let pending: { latest: string; exeUrl: string; shaUrl: string } | null = null

const exePath = (): string | undefined => process.env['PORTABLE_EXECUTABLE_FILE']
/** Message laissé par le script de remplacement quand il échoue */
const errorLog = (): string => join(app.getPath('userData'), 'update-error.txt')

/** Échec de la dernière mise à jour, affiché tant qu'une nouvelle tentative n'a pas eu lieu */
let lastFailure: string | null = null

function set(next: UpdateState): void {
  state = {
    ...next,
    checkedAt: next.checkedAt ?? state.checkedAt,
    message: next.message ?? lastFailure ?? undefined
  }
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('update:changed', state)
}

async function check(): Promise<void> {
  if (state.kind === 'downloading' || state.kind === 'disabled') return
  try {
    const res = await fetch(LATEST, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
    })
    if (!res.ok) throw new Error(`GitHub : HTTP ${res.status}`)
    const rel = (await res.json()) as Release
    const latest = rel.tag_name.replace(/^v/, '')
    const exe = rel.assets.find((a) => a.name === ASSET)
    const sha = rel.assets.find((a) => a.name === `${ASSET}.sha256`)
    if (!isNewer(latest, app.getVersion()) || !exe || !sha) {
      const why =
        isNewer(latest, app.getVersion()) && (!exe || !sha)
          ? `v${latest} publiée mais sans exe ou empreinte`
          : undefined
      set({
        kind: 'up-to-date',
        version: app.getVersion(),
        latest,
        message: why,
        checkedAt: Date.now()
      })
      return
    }
    if (
      !isTrustedAssetUrl(exe.browser_download_url, REPO) ||
      !isTrustedAssetUrl(sha.browser_download_url, REPO)
    )
      throw new Error('adresse de téléchargement inattendue (hors des releases du dépôt)')
    pending = { latest, exeUrl: exe.browser_download_url, shaUrl: sha.browser_download_url }
    set({ kind: 'available', version: app.getVersion(), latest, checkedAt: Date.now() })
  } catch (e) {
    // Hors ligne ou limite GitHub : on garde le type d'état, on réessaiera dans 15 minutes,
    // mais l'erreur reste visible dans l'interface.
    set({
      ...state,
      message: `Vérification impossible : ${e instanceof Error ? e.message : String(e)}`,
      checkedAt: Date.now()
    })
  }
}

async function install(): Promise<void> {
  const target = exePath()
  if (!pending || !target || state.kind !== 'available') return
  const { latest, exeUrl, shaUrl } = pending
  const staged = `${target}.new`
  try {
    set({ kind: 'downloading', version: app.getVersion(), latest })

    // Adresses revérifiées ici : ce sont elles qui partent sur le réseau
    if (!isTrustedAssetUrl(exeUrl, REPO) || !isTrustedAssetUrl(shaUrl, REPO))
      throw new Error('adresse de téléchargement inattendue')
    const shaRes = await fetch(shaUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(SHA_TIMEOUT_MS)
    })
    if (!shaRes.ok) throw new Error(`empreinte : HTTP ${shaRes.status}`)
    const shaText = await shaRes.text()
    const expected = shaText.trim().split(/\s+/)[0]?.toLowerCase()
    if (!expected || !/^[0-9a-f]{64}$/.test(expected))
      throw new Error('empreinte SHA-256 illisible')

    const res = await fetch(exeUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)
    })
    if (!res.ok || !res.body) throw new Error(`téléchargement : HTTP ${res.status}`)
    const hash = createHash('sha256')
    const out = createWriteStream(staged)
    const source = Readable.fromWeb(res.body as never)
    source.on('data', (chunk: Buffer) => hash.update(chunk))
    await pipeline(source, out)
    if (hash.digest('hex') !== expected)
      throw new Error('empreinte SHA-256 incorrecte, mise à jour refusée')

    // L'exe portable reste verrouillé tant que l'appli tourne (EBUSY au renommage, issue #5) :
    // un script détaché fait le remplacement après la fermeture, puis relance l'appli.
    // Dossier à nom aléatoire (mkdtemp) : pas de script à un emplacement prévisible et partagé
    const script = join(await mkdtemp(join(tmpdir(), SCRIPT_DIR_PREFIX)), 'update.ps1')
    // BOM : Windows PowerShell 5.1 lit sinon le script en ANSI (accents des messages)
    await writeFile(script, `\uFEFF${UPDATE_SCRIPT}`, 'utf8')
    await rm(errorLog(), { force: true })
    // Chemin absolu (pas de powershell.exe pris dans le dossier courant) et dossier temporaire
    // comme dossier courant (le script ne bloque pas le dossier de l'appli)
    const powershell = join(
      process.env['SystemRoot'] ?? 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    )
    const child = spawn(powershell, updateScriptArgs(script, target, staged, errorLog()), {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      cwd: app.getPath('temp')
    })
    // On ne ferme l'appli qu'une fois le script lancé : sinon l'erreur reste affichée
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', resolve)
      child.once('error', reject)
    })
    child.unref()
    lastFailure = null
    app.quit()
  } catch (e) {
    await rm(staged, { force: true }).catch(() => undefined)
    set({
      kind: 'failed',
      version: app.getVersion(),
      message: e instanceof Error ? e.message : String(e)
    })
  }
}

/** Dossiers de scripts laissés par les mises à jour précédentes (le script ne supprime que lui-même) */
async function cleanScriptDirs(): Promise<void> {
  const names = await readdir(tmpdir()).catch(() => [] as string[])
  await Promise.all(
    names
      .filter((n) => n.startsWith(SCRIPT_DIR_PREFIX))
      .map(async (n) => {
        const dir = join(tmpdir(), n)
        // Pas le dossier d'une mise à jour qui vient de démarrer : son script tourne peut-être encore
        const age = await stat(dir).then(
          (s) => Date.now() - s.mtimeMs,
          () => 0
        )
        if (age > 60 * 60 * 1000)
          await rm(dir, { recursive: true, force: true }).catch(() => undefined)
      })
  )
}

export function initUpdater(): void {
  ipcMain.handle('update:get', () => state)
  ipcMain.handle('update:install', () => install())
  ipcMain.handle('update:check', async () => {
    await check()
    return state
  })

  const target = exePath()
  const reason = !app.isPackaged
    ? 'mode développement'
    : process.platform !== 'win32'
      ? 'Windows uniquement'
      : !target
        ? 'exe non portable (PORTABLE_EXECUTABLE_FILE absente)'
        : null
  if (reason) {
    set({
      kind: 'disabled',
      version: app.getVersion(),
      message: `Mises à jour désactivées : ${reason}`
    })
    return
  }
  // Restes de la mise à jour précédente : l'ancien exe mis de côté, un téléchargement interrompu
  void rm(`${target}.old`, { force: true }).catch(() => undefined)
  void rm(`${target}.new`, { force: true }).catch(() => undefined)
  void cleanScriptDirs()
  set({ kind: 'up-to-date', version: app.getVersion(), message: 'Vérification en cours…' })
  void (async () => {
    // Échec signalé par le script de remplacement lors de la dernière mise à jour
    const failure = await readFile(errorLog(), 'utf8').catch(() => null)
    if (failure !== null) {
      await rm(errorLog(), { force: true }).catch(() => undefined)
      lastFailure = `la dernière mise à jour a échoué : ${failure.replace(/^\uFEFF/, '').trim()}`
    }
    await check()
    // Mise à jour toujours proposée : le bouton reste, avec le message ; sinon état d'échec
    if (lastFailure && state.kind !== 'available')
      set({ kind: 'failed', version: app.getVersion(), message: lastFailure })
  })()
  setInterval(() => void check(), EVERY_MS)
}
