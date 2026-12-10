/** Thèmes visuels : un attribut data-theme sur <html> pilote les variables CSS (assets/themes.css). */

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
const KEY = 'theme'

function isTheme(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v)
}

/** Thème enregistré, ou celui par défaut si absent ou inconnu */
export function storedTheme(): ThemeId {
  try {
    const v = localStorage.getItem(KEY)
    return isTheme(v) ? v : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function applyTheme(id: ThemeId): void {
  document.documentElement.dataset.theme = id
}

export function saveTheme(id: ThemeId): void {
  applyTheme(id)
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* stockage indisponible : le thème vaut pour cette session seulement */
  }
}

/** Applique le thème au démarrage, et suit les changements faits dans une autre fenêtre (overlay) */
export function initTheme(): void {
  applyTheme(storedTheme())
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) applyTheme(storedTheme())
  })
}
