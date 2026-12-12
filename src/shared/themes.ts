/** Thèmes visuels du tracker : liste et validation, sans dépendance au DOM (les styles sont dans assets/themes.css). */

export const THEMES = [
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'raid', label: 'Raid Terminal' },
  { id: 'dossier', label: 'Dossier Prapor' },
  { id: 'hud', label: 'HUD nocturne' },
  { id: 'affiche', label: 'Affiche' },
  { id: 'classique', label: 'Classique' }
] as const

export type ThemeId = (typeof THEMES)[number]['id']

export const DEFAULT_THEME: ThemeId = 'cyberpunk'

export function isTheme(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v)
}

/** Valeur enregistrée → thème ; absente, inconnue ou corrompue : celui par défaut */
export function parseTheme(raw: unknown): ThemeId {
  return isTheme(raw) ? raw : DEFAULT_THEME
}
