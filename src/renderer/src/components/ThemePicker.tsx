import { useState } from 'react'
import { THEMES, saveTheme, storedTheme, type ThemeId } from '../theme'

/** Choix du thème visuel de l'appli, retenu d'une session à l'autre */
export default function ThemePicker(): React.JSX.Element {
  const [theme, setTheme] = useState<ThemeId>(storedTheme)
  return (
    <label className="theme-picker">
      <span className="muted">Thème</span>
      <select
        value={theme}
        onChange={(e) => {
          const id = e.target.value as ThemeId
          setTheme(id)
          saveTheme(id)
        }}
      >
        {THEMES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  )
}
