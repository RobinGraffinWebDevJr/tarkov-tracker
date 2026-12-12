/** Thèmes visuels : un attribut data-theme sur <html> pilote les variables CSS (assets/themes.css). */

export { THEMES, DEFAULT_THEME, type ThemeId } from '../../shared/themes'
import { parseTheme, type ThemeId } from '../../shared/themes'

const KEY = 'theme'

/** Thème enregistré, ou celui par défaut si absent ou inconnu */
export function storedTheme(): ThemeId {
  try {
    return parseTheme(localStorage.getItem(KEY))
  } catch {
    return parseTheme(null)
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
