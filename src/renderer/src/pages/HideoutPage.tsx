import HelpHint from '../components/HelpHint'
import { useGameMode } from '../gameMode'
import { levelPrereqs } from '../../../shared/prereqs'
import { canAutoSave } from '../../../shared/loadguard'
import { Card, Seg, StationIcon } from '../components/ui'
import { emptyHideout, errorText, keepWithError, useRefreshed } from '../ipc'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  computeMissing,
  formatRub,
  remainingLevels,
  type MissingItem
} from '../../../shared/compute'
import { computeUpgrades, type Upgrade } from '../../../shared/priorities'
import { LevelsEditor, Priorities } from './HideoutPriorities'
import {
  emptyProgress,
  type GameMode,
  type HideoutData,
  type Progress,
  type ReqKind
} from '../../../shared/types'

type View = 'priorities' | 'items' | 'zones'
type KindFilter = 'all' | ReqKind

const KIND_LABEL: Record<ReqKind, string> = {
  flea: 'Flea',
  trader: 'Marchand',
  currency: 'Argent',
  fir: 'Trouvé en raid'
}

export default function HideoutPage(): React.JSX.Element {
  const [data, setData] = useState<HideoutData | null>(null)
  const [progress, setProgress] = useState<Progress>(emptyProgress())
  // Mode dont la progression en mémoire a été lue (null : lecture en cours)
  const [loadedFor, setLoadedFor] = useState<GameMode | null>(null)
  const [loading, setLoading] = useState(false)
  const { mode } = useGameMode()
  const [view, setView] = useState<View>('priorities')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [nextOnly, setNextOnly] = useState(false)
  const [hideDone, setHideDone] = useState(true)

  const refresh = useCallback(
    async (force: boolean) => {
      setLoading(true)
      try {
        setData(await window.api.getHideout(mode, force))
      } catch (e) {
        setData((d) => keepWithError(d, emptyHideout(mode, errorText(e))))
      } finally {
        setLoading(false)
      }
    },
    [mode]
  )

  useRefreshed('hideout', mode, setData, () => window.api.getHideout(mode))

  // Changement de mode : on recharge la progression de ce mode (fichier séparé) et ses prix
  useEffect(() => {
    let alive = true
    const load = (): void => {
      setLoadedFor(null)
      void window.api.loadProgress(mode).then((p) => {
        if (!alive) return
        setProgress(p)
        setLoadedFor(mode)
      })
    }
    load()
    // Progression réécrite hors de la page (import) : on la relit
    const off = window.api.onProgressChanged((m) => m === mode && load())
    void refresh(false)
    return () => {
      alive = false
      off()
      // Page masquée : au retour, ne rien enregistrer avant d'avoir relu le fichier
      setLoadedFor(null)
    }
  }, [mode, refresh])

  // Sauvegarde auto (après chargement seulement, pour ne pas écraser le fichier du mode)
  useEffect(() => {
    if (canAutoSave(loadedFor, mode)) window.api.saveProgress(mode, progress).catch(() => undefined) // échec signalé par la bannière
  }, [progress, loadedFor, mode])

  const stations = data?.stations ?? []
  const missing = useMemo(
    () => computeMissing(stations, progress, { onlyNextLevel: nextOnly }),
    [stations, progress, nextOnly]
  )

  const totals = useMemo(() => {
    const buyable = missing.filter((m) => m.kind === 'flea' || m.kind === 'trader')
    return {
      currencyCost: missing
        .filter((m) => m.kind === 'currency')
        .reduce((s, m) => s + (m.cost ?? 0), 0),
      fleaCost: missing.filter((m) => m.kind === 'flea').reduce((s, m) => s + (m.cost ?? 0), 0),
      traderCost: missing.filter((m) => m.kind === 'trader').reduce((s, m) => s + (m.cost ?? 0), 0),
      buyCount: buyable.reduce((s, m) => s + m.missing, 0),
      firCount: missing.filter((m) => m.kind === 'fir').reduce((s, m) => s + m.missing, 0)
    }
  }, [missing])

  const setLevel = (stationId: string, level: number): void =>
    setProgress((p) => ({ ...p, stationLevels: { ...p.stationLevels, [stationId]: level } }))
  const setOwned = (itemId: string, qty: number): void =>
    setProgress((p) => ({ ...p, inventory: { ...p.inventory, [itemId]: Math.max(0, qty) } }))

  const upgrades = useMemo(() => computeUpgrades(stations, progress), [stations, progress])
  /** Zone construite en jeu : on monte son niveau et on retire de l'inventaire ce qu'elle a consommé. */
  const build = (u: Upgrade): void =>
    setProgress((p) => {
      const inventory = { ...p.inventory }
      for (const it of u.items)
        if (it.covered > 0)
          inventory[it.itemId] = Math.max(0, (inventory[it.itemId] ?? 0) - it.covered)
      return { ...p, stationLevels: { ...p.stationLevels, [u.stationId]: u.level }, inventory }
    })

  const rows = missing.filter(
    (m) => (kindFilter === 'all' || m.kind === kindFilter) && (!hideDone || m.missing > 0)
  )

  return (
    <>
      <div className="topbar">
        <h2>Planque</h2>
        <HelpHint id="hideout" />
        <span className="muted">
          {data?.fetchedAt
            ? `Prix du ${new Date(data.fetchedAt).toLocaleString('fr-FR')}${data.fromCache ? ' (cache)' : ''}`
            : 'Aucune donnée'}
        </span>
        <span className="spacer" />
        <label className="muted">
          <input
            type="checkbox"
            checked={nextOnly}
            onChange={(e) => setNextOnly(e.target.checked)}
          />{' '}
          Prochain niveau seulement
        </label>
        <button onClick={() => void refresh(true)} disabled={loading}>
          {loading ? 'Chargement…' : data?.stale ? 'Mise à jour…' : 'Actualiser les prix'}
        </button>
      </div>

      {data?.error && (
        <div className="warn">
          API tarkov.dev injoignable
          {data.fetchedAt ? ', affichage des dernières données en cache' : ''}.{' '}
          <span className="muted">{data.error.slice(0, 160)}</span>
        </div>
      )}

      <div className="cards">
        <Card label="Items à acheter" value={String(totals.buyCount)} />
        <Card label="Coût estimé flea (moy. 24h)" value={formatRub(totals.fleaCost)} />
        <Card label="Coût estimé marchands" value={formatRub(totals.traderCost)} />
        <Card label="Argent requis (₽/$/€, en ₽)" value={formatRub(totals.currencyCost)} />
        <Card label="Items à trouver en raid" value={String(totals.firCount)} />
      </div>

      <div className="topbar">
        <Seg
          label="Vue"
          value={view}
          onChange={setView}
          options={[
            ['priorities', 'Priorités'],
            ['items', 'Par item'],
            ['zones', 'Par zone']
          ]}
        />
        {view === 'items' && (
          <>
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as KindFilter)}
            >
              <option value="all">Tous les items</option>
              <option value="flea">Achetables flea</option>
              <option value="trader">Achetables marchand</option>
              <option value="fir">À trouver en raid</option>
              <option value="currency">Argent</option>
            </select>
            <label className="muted">
              <input
                type="checkbox"
                checked={hideDone}
                onChange={(e) => setHideDone(e.target.checked)}
              />{' '}
              Masquer les items complets
            </label>
          </>
        )}
      </div>

      {view === 'priorities' ? (
        <>
          <h3>Mes niveaux de planque</h3>
          <p className="muted">
            Le tracker ne peut pas lire ces niveaux dans le jeu : règle-les une fois, ils sont
            enregistrés pour ce mode.
          </p>
          <LevelsEditor stations={stations} progress={progress} onLevel={setLevel} />
          <h3>Améliorations à faire, dans l&apos;ordre</h3>
          <Priorities upgrades={upgrades} onBuild={build} />
        </>
      ) : view === 'items' ? (
        <ItemsTable rows={rows} onOwned={setOwned} />
      ) : (
        <div className="zones">
          {stations.map((s) => {
            const current = progress.stationLevels[s.id] ?? 0
            const rem = remainingLevels(s, progress)
            const stationMissing = computeMissing([s], progress, { onlyNextLevel: nextOnly })
            const cost = stationMissing
              .filter((m) => m.kind !== 'currency')
              .reduce((sum, m) => sum + (m.cost ?? 0), 0)
            const fir = stationMissing.filter((m) => m.kind === 'fir' && m.missing > 0).length
            return (
              <div className="zone" key={s.id}>
                <header>
                  <h3>
                    <StationIcon src={s.imageLink} stationId={s.id} />
                    {s.name}
                  </h3>
                  <select value={current} onChange={(e) => setLevel(s.id, Number(e.target.value))}>
                    <option value={0}>Niveau 0</option>
                    {s.levels.map((l) => (
                      <option key={l.level} value={l.level}>
                        Niveau {l.level}
                      </option>
                    ))}
                  </select>
                </header>
                {rem.length === 0 ? (
                  <span className="muted">Niveau max atteint ✓</span>
                ) : (
                  <>
                    {(nextOnly ? rem.slice(0, 1) : rem).map((l) => {
                      const reqs = levelPrereqs(l, stations, progress)
                      if (reqs.length === 0) return null
                      return (
                        <div className="prereqs" key={l.level}>
                          <span className="muted">Niveau {l.level} · prérequis :</span>
                          {reqs.map((r) => (
                            <span
                              key={r.label}
                              className={`tag ${r.met === true ? 'ok' : r.met === false ? 'ko' : ''}`.trim()}
                            >
                              {r.met === true ? '✓ ' : r.met === false ? '✗ ' : ''}
                              {r.label}
                            </span>
                          ))}
                        </div>
                      )
                    })}
                    <ul>
                      {stationMissing
                        .filter((m) => m.missing > 0)
                        .map((m) => (
                          <li key={m.itemId}>
                            <span>
                              {m.missing}× {m.shortName}{' '}
                              <span className={`badge ${m.kind}`}>{KIND_LABEL[m.kind]}</span>
                            </span>
                            <span className="muted">
                              {m.kind === 'fir' ? 'en raid' : formatRub(m.cost)}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </>
                )}
                {rem.length > 0 && (
                  <div className="foot">
                    <span>
                      {fir > 0 ? `${fir} objet(s) à trouver en raid` : 'Rien à trouver en raid'}
                    </span>
                    <strong>{formatRub(cost)}</strong>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

function ItemsTable({
  rows,
  onOwned
}: {
  rows: MissingItem[]
  onOwned: (id: string, qty: number) => void
}): React.JSX.Element {
  if (rows.length === 0) return <p className="muted">Rien à afficher.</p>
  return (
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th>Source</th>
          <th className="num">Besoin</th>
          <th className="num">Possédé</th>
          <th className="num">Manque</th>
          <th className="num">Prix moy. unité</th>
          <th className="num">Total estimé</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.itemId} className={m.missing === 0 ? 'done' : ''}>
            <td>
              <div className="item">
                {m.iconLink && <img src={m.iconLink} alt="" />}
                <div>
                  <div>{m.name}</div>
                  <div className="stations">{m.stations.join(', ')}</div>
                </div>
              </div>
            </td>
            <td>
              <span className={`badge ${m.kind}`}>{KIND_LABEL[m.kind]}</span>
            </td>
            <td className="num">{m.needed}</td>
            <td className="num">
              <input
                type="number"
                min={0}
                value={m.owned}
                onChange={(e) => onOwned(m.itemId, Number(e.target.value))}
              />
            </td>
            <td className="num">
              <strong>{m.missing}</strong>
            </td>
            <td className="num">{m.kind === 'fir' ? '—' : formatRub(m.unitPrice)}</td>
            <td className="num">{m.kind === 'fir' ? '—' : formatRub(m.cost)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
