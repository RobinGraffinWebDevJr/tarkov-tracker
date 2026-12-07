/* Script CommonJS lancé par Electron (npx electron …), hors du code TypeScript de l'appli */
/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/explicit-function-return-type */
/**
 * Génère build/icon.png (512), build/icon.ico (16 à 256) et build/icon.icns (macOS) à partir de
 * tools/icon/icon.svg, avec le moteur de rendu d'Electron (aucun autre outil d'image requis).
 * Usage : npx electron tools/icon/render.cjs   (icns : macOS seulement, via iconutil)
 */
const { app, BrowserWindow } = require('electron')
const { execFileSync } = require('child_process')
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('fs')
const { join } = require('path')
const { tmpdir } = require('os')

const root = join(__dirname, '..', '..')
const svg = readFileSync(join(__dirname, 'icon.svg'), 'utf8')

async function render(win, size) {
  const html = `<html><body style="margin:0;background:transparent">
    <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}"></body></html>`
  await win.loadURL(`data:text/html;base64,${Buffer.from(html).toString('base64')}`)
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size })
  return img.resize({ width: size, height: size, quality: 'best' }).toPNG()
}

/** Fichier .ico : en-tête, répertoire, puis une image PNG par taille (format Vista et suivants) */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length)
  head.writeUInt16LE(0, 0)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(pngs.length, 4)
  let offset = head.length
  pngs.forEach(([size, data], i) => {
    const e = 6 + 16 * i
    head.writeUInt8(size >= 256 ? 0 : size, e)
    head.writeUInt8(size >= 256 ? 0 : size, e + 1)
    head.writeUInt16LE(1, e + 4)
    head.writeUInt16LE(32, e + 6)
    head.writeUInt32LE(data.length, e + 8)
    head.writeUInt32LE(offset, e + 12)
    offset += data.length
  })
  return Buffer.concat([head, ...pngs.map(([, d]) => d)])
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 1100,
    height: 1100,
    transparent: true,
    frame: false,
    webPreferences: { offscreen: true }
  })
  win.webContents.setZoomFactor(1)
  const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024]
  const png = {}
  for (const s of sizes) png[s] = await render(win, s)

  writeFileSync(join(root, 'build', 'icon.png'), png[512])
  writeFileSync(join(root, 'resources', 'icon.png'), png[512])
  writeFileSync(
    join(root, 'build', 'icon.ico'),
    ico([16, 24, 32, 48, 64, 128, 256].map((s) => [s, png[s]]))
  )
  if (process.platform === 'darwin') {
    const dir = join(mkdtempSync(join(tmpdir(), 'icon-')), 'icon.iconset')
    mkdirSync(dir)
    for (const s of [16, 32, 128, 256, 512]) {
      writeFileSync(join(dir, `icon_${s}x${s}.png`), png[s])
      writeFileSync(join(dir, `icon_${s}x${s}@2x.png`), png[s * 2])
    }
    execFileSync('iconutil', ['-c', 'icns', dir, '-o', join(root, 'build', 'icon.icns')])
    rmSync(dir, { recursive: true, force: true })
  }
  console.log('icônes écrites dans build/ et resources/')
  app.quit()
})
