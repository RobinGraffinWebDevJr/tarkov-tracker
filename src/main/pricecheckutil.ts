import type { PriceCheckSettings } from '../shared/types'

/** Fonctions pures du raccourci prix (sans Electron, pour les tests). */

const MODIFIERS = new Set([
  'command',
  'cmd',
  'control',
  'ctrl',
  'commandorcontrol',
  'cmdorctrl',
  'alt',
  'option',
  'altgr',
  'shift',
  'super',
  'meta'
])
const NAMED_KEYS = new Set([
  'space',
  'tab',
  'capslock',
  'numlock',
  'scrolllock',
  'backspace',
  'delete',
  'insert',
  'return',
  'enter',
  'up',
  'down',
  'left',
  'right',
  'home',
  'end',
  'pageup',
  'pagedown',
  'escape',
  'esc',
  'printscreen',
  'plus'
])

/** Accélérateur Electron plausible : modificateurs éventuels puis une seule touche. */
export function isValidAccelerator(v: unknown): v is string {
  if (typeof v !== 'string' || v.length === 0 || v.length > 40) return false
  const parts = v.split('+')
  const key = parts.pop() ?? ''
  if (!parts.every((p) => MODIFIERS.has(p.toLowerCase()))) return false
  const k = key.toLowerCase()
  return (
    /^[a-z0-9]$/.test(k) ||
    /^f([1-9]|1\d|2[0-4])$/.test(k) ||
    /^num([0-9]|dec|add|sub|mult|div)$/.test(k) ||
    NAMED_KEYS.has(k) ||
    /^[-=[\];',./\\`]$/.test(k)
  )
}

/**
 * Réglages après un patch venu de l'interface : seules les clés connues sont lues, un accélérateur
 * invalide est refusé (le réglage précédent est gardé, l'erreur est renvoyée).
 */
export function mergeSettings(
  current: PriceCheckSettings,
  patch: unknown
): { settings: PriceCheckSettings; error: string | null } {
  const p = typeof patch === 'object' && patch !== null ? (patch as Record<string, unknown>) : {}
  const next = { ...current }
  let error: string | null = null
  if (typeof p.enabled === 'boolean') next.enabled = p.enabled
  if (p.mode === 'pve' || p.mode === 'regular') next.mode = p.mode
  if (p.accelerator !== undefined) {
    if (isValidAccelerator(p.accelerator)) next.accelerator = p.accelerator
    else error = `Touche invalide : ${String(p.accelerator).slice(0, 40)}`
  }
  return { settings: next, error }
}

/** Noms de captures d'écran entier d'avant : ils ne sont plus gardés (zone seule). */
export const isFullScreenCapture = (name: string): boolean => /-ecran\.png$/.test(name)

/** Captures à supprimer : tout écran entier, puis les plus anciennes au-delà de `keep` séries. */
export function capturesToDelete(names: string[], keep: number): string[] {
  const full = names.filter(isFullScreenCapture)
  const rest = names.filter((n) => !isFullScreenCapture(n))
  const stamps = [...new Set(rest.map((f) => f.slice(0, 19)))].sort()
  const old = new Set(stamps.slice(0, Math.max(0, stamps.length - keep)))
  return [...full, ...rest.filter((n) => old.has(n.slice(0, 19)))]
}
