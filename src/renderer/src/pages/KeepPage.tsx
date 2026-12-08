import { sharedMaps } from '../shared'
import { emptyMaps, errorText, useRefreshed } from '../ipc'
import { useEffect, useMemo, useState } from 'react'
import { TierBadge, TierLegend } from '../components/TierBadge'
import { DEFAULT_KEEP_FILTERS, type KeepEntry, type KeepFilters } from '../../../shared/keep'
import type { GameMode, MapsData } from '../../../shared/types'

const SOURCE_LABEL = { quests: 'Quête', hideout: 'Planque', story: 'Histoire' } as const

function loadFilters(): KeepFilters {
  try {
    return { ...DEFAULT_KEEP_FILTERS, ...JSON.parse(localStorage.getItem('keepFilters') ?? '{}') }
  } catch {
    return DEFAULT_KEEP_FILTERS
  }
}

/** Objets à ne pas vendre : le joueur choisit les sources (quêtes, planque, histoire) et la map */
export default function KeepPage(): React.JSX.Element {
  const [mode, setMode] = useState<GameMode>(
    () => (localStorage.getItem('gameMode') as GameMode | null) ?? 'regular'
  )
  const [f, setF] = useState<KeepFilters>(loadFilters)
  const [list, setList] = useState<KeepEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [maps, setMaps] = useState<MapsData | null>(null)
  const [onlyFir, setOnlyFir] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    localStorage.setItem('gameMode', mode)
    sharedMaps(mode)
      .then(setMaps)
      .catch((e) => setMaps(emptyMaps(mode, errorText(e))))
  }, [mode])
  useRefreshed('maps', mode, setMaps, () => sharedMaps(mode))

  useEffect(() => {
    localStorage.setItem('keepFilters', JSON.stringify(f))
    let alive = true
    window.api
      .getKeepList(mode, f)
      .then((l) => {
        if (!alive) return
        setList(l)
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [mode, f])

  const set = (patch: Partial<KeepFilters>): void => setF((x) => ({ ...x, ...patch }))
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (list ?? []).filter(
      (e) => (!onlyFir || e.fir) && (!q || e.name.toLowerCase().includes(q))
    )
  }, [list, onlyFir, search])

  return (
    <>
      <div className="topbar">
        <h2>À garder</h2>
        <button className={mode === 'regular' ? 'active' : ''} onClick={() => setMode('regular')}>
          PvP
        </button>
        <button className={mode === 'pve' ? 'active' : ''} onClick={() => setMode('pve')}>
          PvE
        </button>
      </div>

      <div className="keep-filters">
        <label>
          Quêtes
          <select
            value={f.quests}
            onChange={(e) => set({ quests: e.target.value as KeepFilters['quests'] })}
          >
            <option value="active">en cours</option>
            <option value="available">en cours et disponibles</option>
            <option value="off">non</option>
          </select>
        </label>
        <label>
          Planque
          <select
            value={f.hideout}
            onChange={(e) => set({ hideout: e.target.value as KeepFilters['hideout'] })}
          >
            <option value="next">prochain niveau</option>
            <option value="all">jusqu&apos;au bout</option>
            <option value="off">non</option>
          </select>
        </label>
        <label>
          Histoire
          <select
            value={f.story}
            onChange={(e) => set({ story: e.target.value as KeepFilters['story'] })}
          >
            <option value="started">chapitres commencés</option>
            <option value="all">tous les chapitres pas finis</option>
            <option value="off">non</option>
          </select>
        </label>
        <label>
          Map
          <select value={f.map ?? ''} onChange={(e) => set({ map: e.target.value || null })}>
            <option value="">toutes</option>
            {(maps?.maps ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={onlyFir} onChange={(e) => setOnlyFir(e.target.checked)} />{' '}
          trouvés en raid seulement
        </label>
        <input
          className="keep-search"
          placeholder="Chercher un objet"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {f.map && (
        <p className="muted">
          Avec une map choisie, seules les quêtes et étapes de cette map comptent ; la planque reste
          entière.
        </p>
      )}
      {error && <div className="warn">{error}</div>}

      {!list ? (
        <p className="muted">Chargement…</p>
      ) : shown.length === 0 ? (
        <p className="muted">
          Rien à garder avec ces filtres. Les quêtes comptent quand elles sont « en cours » dans
          l&apos;onglet Quêtes, l&apos;histoire quand un chapitre est commencé.
        </p>
      ) : (
        <div className="keep-list">
          <TierLegend />
          {shown.map((e) => (
            <div key={e.key} className="keep-row">
              <div className="keep-icon">{e.iconLink && <img src={e.iconLink} alt="" />}</div>
              <div className="keep-main">
                <div className="keep-name">
                  {e.name} <TierBadge tier={e.tier} />
                  {e.anyOf > 1 && <span className="muted"> (un parmi {e.anyOf} objets)</span>}
                </div>
                {e.reasons.map((r, i) => (
                  <div key={i} className="keep-reason">
                    <span className={`keep-src ${r.source}`}>{SOURCE_LABEL[r.source]}</span>
                    {r.count}× {r.action}
                    {r.fir ? ' · trouvé en raid' : ''} — {r.label}
                  </div>
                ))}
              </div>
              <div className="keep-count">
                {e.count}
                {e.fir && <span className="keep-fir">FIR</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
