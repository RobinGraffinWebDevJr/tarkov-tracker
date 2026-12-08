import { useEffect, useState } from 'react'
import { useGameMode } from '../gameMode'
import { emptyQuestProgress, type QuestProgress } from '../../../shared/types'

/**
 * Mode de jeu, niveau et faction : réglages du joueur qui valent pour toutes les pages. Niveau et
 * faction sont propres à chaque mode (PvP et PvE ont chacun leur progression) et suivent le profil
 * lu dans les logs du jeu quand il est connu.
 */
export default function ProfileBar(): React.JSX.Element {
  const { mode, setMode } = useGameMode()
  const [progress, setProgress] = useState<QuestProgress>(emptyQuestProgress())
  // Saisie du niveau en cours : on n'enregistre qu'une valeur valide, à la fin de la frappe
  const [levelText, setLevelText] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const load = (): void => {
      void window.api
        .loadQuestProgress(mode)
        .then((p) => alive && setProgress(p))
        .catch(() => undefined)
    }
    load()
    const off = window.api.onQuestProgressChanged((m) => m === mode && load())
    return () => {
      alive = false
      off()
    }
  }, [mode])

  const commitLevel = (): void => {
    const n = Math.round(Number(levelText))
    setLevelText(null)
    if (Number.isFinite(n) && n >= 1 && n <= 79 && n !== progress.level)
      void window.api.setQuestProfile(mode, { level: n }).catch(() => undefined)
  }

  return (
    <div className="profile">
      <div className="seg" role="group" aria-label="Mode de jeu">
        <button
          className={mode === 'regular' ? 'active' : ''}
          aria-pressed={mode === 'regular'}
          onClick={() => setMode('regular')}
        >
          PvP
        </button>
        <button
          className={mode === 'pve' ? 'active' : ''}
          aria-pressed={mode === 'pve'}
          onClick={() => setMode('pve')}
        >
          PvE
        </button>
      </div>
      <label className="muted">
        Niveau{' '}
        <input
          type="number"
          min={1}
          max={79}
          value={levelText ?? progress.level}
          onChange={(e) => setLevelText(e.target.value)}
          onBlur={commitLevel}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
      <select
        aria-label="Faction"
        value={progress.faction}
        onChange={(e) =>
          void window.api
            .setQuestProfile(mode, { faction: e.target.value as 'BEAR' | 'USEC' })
            .catch(() => undefined)
        }
      >
        <option value="USEC">USEC</option>
        <option value="BEAR">BEAR</option>
      </select>
    </div>
  )
}
