import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { DEFAULT_THEME, THEMES, isTheme, parseTheme } from './themes.ts'

const css = (name: string): string =>
  readFileSync(new URL(`../renderer/src/assets/${name}`, import.meta.url), 'utf8')
const themesCss = css('themes.css')
const mainCss = css('main.css')
const fontsCss = css('fonts.css')

/** Bloc de variables `:root[data-theme='id'] { … }` d'un thème */
function block(id: string): string | null {
  const m = new RegExp(`:root\\[data-theme='${id}'\\]\\s*\\{([^}]*)\\}`).exec(themesCss)
  return m ? m[1] : null
}

test('themes : identifiants uniques, libellés non vides, thème par défaut dans la liste', () => {
  const ids = THEMES.map((t) => t.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const t of THEMES) assert.ok(t.label.trim().length > 0, t.id)
  assert.ok(ids.includes(DEFAULT_THEME))
  assert.equal(DEFAULT_THEME, 'cyberpunk')
})

test('parseTheme : valeur valide conservée, le reste retombe sur le thème par défaut', () => {
  for (const t of THEMES) assert.equal(parseTheme(t.id), t.id)
  for (const bad of [null, undefined, '', 'inconnu', 'Cyberpunk', 42, {}, ['raid']])
    assert.equal(parseTheme(bad), DEFAULT_THEME, String(bad))
  assert.ok(isTheme('hud'))
  assert.ok(!isTheme('Hud'))
})

test('themes.css : chaque thème a son bloc, sauf « classique » (valeurs d’origine dans :root)', () => {
  for (const t of THEMES) {
    if (t.id === 'classique') assert.equal(block(t.id), null, 'classique ne doit rien surcharger')
    else assert.ok(block(t.id), `bloc manquant pour ${t.id}`)
  }
})

test('themes.css : aucun bloc pour un thème absent de la liste', () => {
  const ids = new Set<string>(THEMES.map((t) => t.id))
  for (const m of themesCss.matchAll(/:root\[data-theme='([a-z-]+)'\]/g))
    assert.ok(ids.has(m[1]), `thème « ${m[1]} » absent de THEMES`)
})

test('themes.css : chaque thème définit les variables de surface et de texte', () => {
  const required = [
    '--bg',
    '--panel',
    '--panel-2',
    '--border',
    '--text',
    '--muted',
    '--accent',
    '--on-accent',
    '--sidebar-bg',
    '--font-body'
  ]
  for (const t of THEMES) {
    const b = block(t.id)
    if (!b) continue
    for (const v of required) assert.match(b, new RegExp(`${v}:`), `${t.id} : ${v} manquant`)
  }
})

test('themes.css : les variables des thèmes existent toutes dans :root de main.css ou themes.css', () => {
  const root = /:root\s*\{([^}]*)\}/.exec(mainCss)![1] + /:root\s*\{([^}]*)\}/.exec(themesCss)![1]
  const known = new Set([...root.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]))
  // variables propres à un thème, lues seulement par les règles de ce thème
  const themeOnly = new Set(['--bg-image', '--accent-grad'])
  for (const t of THEMES) {
    for (const m of (block(t.id) ?? '').matchAll(/(--[a-z0-9-]+):/g))
      assert.ok(known.has(m[1]) || themeOnly.has(m[1]), `${t.id} : ${m[1]} inconnu de :root`)
  }
})

test('contraste : le texte posé sur la couleur d’accent reste lisible dans chaque thème', () => {
  const lum = (hex: string): number => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    const f = (x: number): number => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
  }
  const ratio = (a: string, b: string): number => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  const get = (src: string, v: string): string | null =>
    new RegExp(`${v}:\\s*(#[0-9a-fA-F]{6})`).exec(src)?.[1] ?? null
  for (const t of THEMES) {
    const src = t.id === 'classique' ? /:root\s*\{([^}]*)\}/.exec(mainCss)![1] : (block(t.id) ?? '')
    const accent = get(src, '--accent') ?? get(/:root\s*\{([^}]*)\}/.exec(mainCss)![1], '--accent')!
    const on =
      get(src, '--on-accent') ?? get(/:root\s*\{([^}]*)\}/.exec(mainCss)![1], '--on-accent')!
    assert.ok(
      ratio(accent, on) >= 4.5,
      `${t.id} : contraste accent/texte ${ratio(accent, on).toFixed(2)}`
    )
    const bg = get(src, '--bg')!
    const text = get(src, '--text') ?? '#e6e3d8'
    assert.ok(ratio(bg, text) >= 7, `${t.id} : contraste fond/texte ${ratio(bg, text).toFixed(2)}`)
    const muted = get(src, '--muted')
    if (muted)
      assert.ok(ratio(bg, muted) >= 4.5, `${t.id} : texte atténué ${ratio(bg, muted).toFixed(2)}`)
  }
})

test('polices : chaque police de tête des thèmes est importée depuis @fontsource et installée', () => {
  const slug = (family: string): string => family.toLowerCase().replace(/\s+/g, '-')
  const imported = new Set([...fontsCss.matchAll(/@fontsource\/([a-z-]+)\//g)].map((m) => m[1]))
  for (const t of THEMES) {
    const b = block(t.id) ?? ''
    for (const m of b.matchAll(/--font-[a-z]+:\s*'([^']+)'/g))
      assert.ok(imported.has(slug(m[1])), `${t.id} : police « ${m[1]} » non importée`)
  }
  for (const pkg of imported)
    assert.ok(
      existsSync(new URL(`../../node_modules/@fontsource/${pkg}/package.json`, import.meta.url)),
      `@fontsource/${pkg} non installé`
    )
})

test('polices : aucun appel réseau (CSP) dans les feuilles de style', () => {
  for (const src of [themesCss, mainCss, fontsCss]) assert.doesNotMatch(src, /https?:\/\//)
})
