import HelpHint from '../components/HelpHint'
import { useGameMode } from '../gameMode'
import { countLabel, mapsLabel } from '../../../shared/objectiveinfo'
import { Card, ExpandHead, Seg } from '../components/ui'
import { goalProgress, questTree, unlocksOf, type QuestNode } from '../../../shared/questtree'
import { sharedMaps, sharedQuests, setSharedQuests } from '../shared'
import { useEffect, useMemo, useState } from 'react'
import {
  lockOf,
  markDone,
  questMaps,
  questStatus,
  setActive,
  unmarkDone,
  type QuestStatus
} from '../../../shared/quests'
import {
  emptyQuestProgress,
  type GameMode,
  type MapsData,
  type Quest,
  type QuestProgress,
  type QuestRewards,
  type QuestsData
} from '../../../shared/types'
import type { MapTarget } from './MapsPage'
import { emptyMaps, emptyQuests, errorText, keepWithError, useRefreshed } from '../ipc'
import GameLogPanel from '../components/GameLogPanel'
import QuestMedia from '../components/QuestMedia'
import type { NamedItem } from '../../../shared/logdata'

type StatusFilter = 'todo' | QuestStatus | 'all'

const STATUS_LABEL: Record<QuestStatus, string> = {
  available: 'Disponible',
  active: 'En cours',
  done: 'Terminée',
  locked: 'Verrouillée'
}

export default function QuestsPage({
  onShowOnMap
}: {
  onShowOnMap: (target: MapTarget) => void
}): React.JSX.Element {
  const { mode } = useGameMode()
  const [data, setData] = useState<QuestsData | null>(null)
  const [maps, setMaps] = useState<MapsData | null>(null)
  const [progress, setProgress] = useState<QuestProgress>(emptyQuestProgress())
  /** Mode dont la progression est chargée : tant qu'il diffère de mode, aucune sauvegarde */
  const [loadedFor, setLoadedFor] = useState<GameMode | null>(null)
  const [loading, setLoading] = useState(false)
  const [trader, setTrader] = useState('all')
  const [status, setStatus] = useState<StatusFilter>('todo')
  const [kappaOnly, setKappaOnly] = useState(false)
  const [keeperOnly, setKeeperOnly] = useState(false)
  const [view, setView] = useState<'list' | 'tree'>('list')
  const [mapFilter, setMapFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  // Filtres qui s'écartent de l'affichage par défaut (le statut « À faire » est le défaut)
  const activeFilters =
    (view === 'list' && status !== 'todo' ? 1 : 0) +
    (trader !== 'all' ? 1 : 0) +
    (mapFilter !== 'all' ? 1 : 0) +
    (kappaOnly ? 1 : 0) +
    (keeperOnly ? 1 : 0) +
    (search.trim() ? 1 : 0)
  const resetFilters = (): void => {
    setStatus('todo')
    setTrader('all')
    setMapFilter('all')
    setKappaOnly(false)
    setKeeperOnly(false)
    setSearch('')
  }

  useEffect(() => {
    let alive = true
    sharedQuests(mode)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setData(emptyQuests(mode, errorText(e))))
    sharedMaps(mode)
      .then((d) => alive && setMaps(d))
      .catch((e) => alive && setMaps(emptyMaps(mode, errorText(e))))
    void window.api.loadQuestProgress(mode).then((p) => {
      if (!alive) return
      setProgress(p)
      setLoadedFor(mode)
    })
    return () => {
      alive = false
    }
  }, [mode])

  useRefreshed('quests', mode, setData, () => sharedQuests(mode))
  useRefreshed('maps', mode, setMaps, () => sharedMaps(mode))

  // Gains réels lus dans les logs du jeu (récompenses de quêtes terminées)
  const [received, setReceived] = useState<Map<string, NamedItem[]>>(new Map())
  useEffect(() => {
    let alive = true
    const load = (): void => {
      void window.api.getLogData(mode).then((v) => {
        if (alive) setReceived(new Map(v.rewards.map((r) => [r.questId, r.items])))
      })
    }
    load()
    const off = window.api.onLogData((m) => m === mode && load())
    return () => {
      alive = false
      off()
    }
  }, [mode])

  // Suivi automatique : la progression a changé dans le fichier, on la relit
  useEffect(
    () =>
      window.api.onQuestProgressChanged((m) => {
        if (m === mode) void window.api.loadQuestProgress(mode).then(setProgress)
      }),
    [mode]
  )

  // Sauvegarde à chaque action. Juste après un changement de mode, progress contient encore
  // celle de l'ancien mode : on ignore l'action plutôt que de l'écrire dans le fichier du nouveau.
  const ready = loadedFor === mode
  const update = (fn: (p: QuestProgress) => QuestProgress): void => {
    if (!ready) return
    const next = fn(progress)
    setProgress(next)
    window.api.saveQuestProgress(mode, next).catch(() => undefined) // l'échec est signalé par la bannière
  }

  const forceRefresh = async (): Promise<void> => {
    setLoading(true)
    try {
      {
        const d = await window.api.getQuests(mode, true)
        setSharedQuests(mode, d)
        setData(d)
      }
    } catch (e) {
      setData((d) => keepWithError(d, emptyQuests(mode, errorText(e))))
    } finally {
      setLoading(false)
    }
  }

  const quests = useMemo(() => data?.quests ?? [], [data])
  const byId = useMemo(() => new Map(quests.map((q) => [q.id, q])), [quests])
  const mapById = useMemo(() => new Map((maps?.maps ?? []).map((m) => [m.id, m])), [maps])
  const statusOf = useMemo(() => {
    const done = new Set(progress.done)
    const active = new Set(progress.active)
    return new Map(quests.map((q) => [q.id, questStatus(q, progress, done, active)]))
  }, [quests, progress])

  const fold = (t: string): string =>
    t
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const needle = fold(search.trim())
  /** Filtres communs à la liste et à l'arbre (tout sauf le statut) */
  const matches = (q: Quest): boolean => {
    if (trader !== 'all' && q.traderId !== trader) return false
    if (kappaOnly && !q.kappa) return false
    if (keeperOnly && !q.lightkeeper) return false
    if (mapFilter !== 'all' && q.map !== mapFilter && !questMaps(q).includes(mapFilter))
      return false
    // Le nom anglais reste cherchable (wiki, vidéos) quand le nom affiché vient de notre traduction
    if (needle && !fold(q.name).includes(needle) && !fold(q.nameEn ?? '').includes(needle))
      return false
    // Quêtes de l'autre faction : jamais faisables, inutile de les montrer
    return q.faction === 'Any' || q.faction === progress.faction
  }
  const visible = quests.filter((q) => {
    const s = statusOf.get(q.id)!
    // Une recherche par nom cherche partout : sinon une quête terminée ou verrouillée reste cachée
    if (
      !needle &&
      (status === 'todo' ? s !== 'available' && s !== 'active' : status !== 'all' && s !== status)
    )
      return false
    return matches(q)
  })

  // Les quêtes de l'autre faction ne comptent nulle part (ni affichées, ni dans les compteurs)
  const eligible = quests.filter((q) => q.faction === 'Any' || q.faction === progress.faction)
  const count = (s: QuestStatus): number => eligible.filter((q) => statusOf.get(q.id) === s).length
  const doneSet = new Set(progress.done)
  const goals = (['kappa', 'lightkeeper'] as const)
    .map((g) => ({
      id: g,
      label: g === 'kappa' ? 'Kappa' : 'Lightkeeper',
      ...goalProgress(eligible, doneSet, g)
      // La source ne marque pas toujours les quêtes (Lightkeeper) : pas de « 0 / 0 » trompeur
    }))
    .filter((g) => g.total > 0)
  const hasKeeper = goals.some((g) => g.id === 'lightkeeper')
  const unlocks = unlocksOf(eligible)
  const eligibleById = new Map(eligible.map((q) => [q.id, q]))
  const tree = view === 'tree' ? questTree(eligible, matches) : []
  /** Une quête nommée ailleurs : on la montre dans la liste, ouverte */
  const focusQuest = (q: Quest): void => {
    setView('list')
    setTrader('all')
    setMapFilter('all')
    setKappaOnly(false)
    setKeeperOnly(false)
    setSearch(q.name)
    setOpen(q.id)
    requestAnimationFrame(() =>
      document.querySelector('.quest.open')?.scrollIntoView({ block: 'center' })
    )
  }
  const traders = data?.traders ?? []
  const mapName = (id: string | null): string => (id ? (mapById.get(id)?.name ?? '') : '')

  return (
    <>
      <div className="topbar">
        <h2>Quêtes</h2>
        <HelpHint id="quests" />
        <span className="spacer" />
        <button onClick={() => void forceRefresh()} disabled={loading || !data}>
          {loading || !data ? 'Chargement…' : data.stale ? 'Mise à jour…' : 'Actualiser'}
        </button>
      </div>

      {data?.error && (
        <div className="warn">
          API tarkov.dev injoignable
          {data.fetchedAt ? ', affichage des dernières données en cache' : ''}.{' '}
          <span className="muted">{data.error.slice(0, 160)}</span>
        </div>
      )}

      <GameLogPanel />

      <div className="cards">
        <Card label="Disponibles" value={String(count('available'))} />
        <Card label="En cours" value={String(count('active'))} />
        <Card label="Terminées" value={`${count('done')} / ${eligible.length}`} />
        {goals.map((g) => (
          <div className="card" key={g.id}>
            <div className="label">{g.label}</div>
            <div className="value">
              {g.done} / {g.total}
            </div>
            <progress
              value={g.done}
              max={g.total || 1}
              aria-label={`Quêtes terminées pour ${g.label}`}
            />
          </div>
        ))}
      </div>

      <div className="topbar">
        <Seg
          label="Affichage des quêtes"
          value={view}
          onChange={setView}
          options={[
            ['list', 'Liste'],
            ['tree', 'Arbre']
          ]}
        />
        <HelpHint id="quests-tree" />
        <select
          hidden={view === 'tree'}
          aria-label="Statut des quêtes"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
        >
          <option value="todo">À faire (disponibles et en cours)</option>
          <option value="available">Disponibles</option>
          <option value="active">En cours</option>
          <option value="locked">Verrouillées</option>
          <option value="done">Terminées</option>
          <option value="all">Toutes</option>
        </select>
        <select aria-label="Marchand" value={trader} onChange={(e) => setTrader(e.target.value)}>
          <option value="all">Tous les marchands</option>
          {traders.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select aria-label="Map" value={mapFilter} onChange={(e) => setMapFilter(e.target.value)}>
          <option value="all">Toutes les maps</option>
          {(maps?.maps ?? []).map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <label className="muted">
          <input
            type="checkbox"
            checked={kappaOnly}
            onChange={(e) => setKappaOnly(e.target.checked)}
          />{' '}
          Kappa seulement
        </label>
        {hasKeeper && (
          <label className="muted">
            <input
              type="checkbox"
              checked={keeperOnly}
              onChange={(e) => setKeeperOnly(e.target.checked)}
            />{' '}
            Lightkeeper seulement
          </label>
        )}
        <input
          className="search"
          type="search"
          aria-label="Rechercher une quête"
          placeholder="Rechercher une quête"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {activeFilters > 0 && (
          <button onClick={resetFilters}>Réinitialiser les filtres ({activeFilters})</button>
        )}
      </div>

      {data && (view === 'list' ? visible : tree).length === 0 && (
        <p className="muted">Aucune quête pour ces filtres.</p>
      )}

      {view === 'tree' && tree.length > 0 && (
        <>
          <p className="muted">
            Chaque quête est placée sous celle qu’il faut faire juste avant. Les quêtes écartées par
            les filtres sont sautées. Clique sur un nom pour ouvrir la quête.
          </p>
          {/* Les chaînes d'abord ; les quêtes isolées, très nombreuses, se déplient à la demande */}
          <QuestTreeView
            nodes={tree.filter((n) => n.children.length > 0)}
            statusOf={statusOf}
            onSelect={focusQuest}
          />
          {tree.some((n) => n.children.length === 0) && (
            <details className="quest-singles">
              <summary>
                Quêtes sans lien avec les autres (
                {tree.filter((n) => n.children.length === 0).length})
              </summary>
              <QuestTreeView
                nodes={tree.filter((n) => n.children.length === 0)}
                statusOf={statusOf}
                onSelect={focusQuest}
              />
            </details>
          )}
        </>
      )}

      {view === 'list' &&
        traders.map((t) => {
          const list = visible.filter((q) => q.traderId === t.id)
          if (list.length === 0) return null
          return (
            <section key={t.id} className="trader">
              <h3>
                {t.imageLink && <img src={t.imageLink} alt="" />}
                {t.name} <span className="muted">({list.length})</span>
              </h3>
              <div className="quest-list">
                {list.map((q) => (
                  <QuestRow
                    key={q.id}
                    quest={q}
                    status={statusOf.get(q.id)!}
                    progress={progress}
                    received={received.get(q.id)}
                    open={open === q.id}
                    onToggle={() => setOpen(open === q.id ? null : q.id)}
                    mapName={mapName}
                    questName={(id) => byId.get(id)?.name ?? id}
                    before={q.requires.flatMap((r) => eligibleById.get(r.id) ?? [])}
                    after={unlocks.get(q.id) ?? []}
                    onSelect={focusQuest}
                    onStart={(on) => update((p) => setActive(q, p, on))}
                    onDone={(on) => update((p) => (on ? markDone(q, p, byId) : unmarkDone(q, p)))}
                    onShowOnMap={(mapId) => {
                      const m = mapById.get(mapId)
                      if (m) onShowOnMap({ map: m.normalizedName, quest: q.id })
                    }}
                  />
                ))}
              </div>
            </section>
          )
        })}
    </>
  )
}

/** Récompenses prévues, sur une ligne : XP, objets, réputation, compétences, déblocages */
function rewardText(r: QuestRewards): string {
  const n = (v: number): string => v.toLocaleString('fr-FR')
  return [
    r.xp ? `${n(r.xp)} XP` : null,
    ...r.items.map((i) => `${i.count > 1 ? `${n(i.count)} × ` : ''}${i.name}`),
    ...r.standing.map((s) => `réputation ${s.trader} ${s.value > 0 ? '+' : ''}${n(s.value)}`),
    ...r.skills.map((k) => `${k.skill} +${k.level}`),
    ...r.unlocks.map((u) => `débloque : ${u}`)
  ]
    .filter(Boolean)
    .join(' · ')
}

function QuestRow({
  quest: q,
  status,
  progress,
  received,
  open,
  onToggle,
  mapName,
  questName,
  before,
  after,
  onSelect,
  onStart,
  onDone,
  onShowOnMap
}: {
  quest: Quest
  status: QuestStatus
  progress: QuestProgress
  received?: NamedItem[]
  open: boolean
  onToggle: () => void
  mapName: (id: string | null) => string
  questName: (id: string) => string
  /** Quêtes demandées avant celle-ci, et celles qu'elle ouvre */
  before: Quest[]
  after: Quest[]
  onSelect: (q: Quest) => void
  onStart: (on: boolean) => void
  onDone: (on: boolean) => void
  onShowOnMap: (mapId: string) => void
}): React.JSX.Element {
  const lock = status === 'locked' ? lockOf(q, progress) : null
  const onMaps = questMaps(q)
  return (
    <div className={`quest ${status} ${open ? 'open' : ''}`}>
      <ExpandHead
        open={open}
        onToggle={onToggle}
        title={
          <>
            <strong title={q.nameEn ? `En anglais : ${q.nameEn}` : undefined}>{q.name}</strong>
            {q.kappa && <span className="badge currency">Kappa</span>}
            {q.faction !== 'Any' && <span className="badge trader">{q.faction}</span>}
          </>
        }
      >
        <span className="muted">
          {mapName(q.map) || (onMaps.length > 1 ? 'Plusieurs maps' : '')}
        </span>
        <span className="muted lvl">{q.minLevel > 1 ? `niv. ${q.minLevel}` : ''}</span>
        <span className={`pill ${status}`}>{STATUS_LABEL[status]}</span>
        <span className="actions" onClick={(e) => e.stopPropagation()}>
          {status === 'available' && <button onClick={() => onStart(true)}>Commencer</button>}
          {status === 'active' && <button onClick={() => onStart(false)}>Arrêter</button>}
          {status !== 'done' ? (
            <button onClick={() => onDone(true)} title="Termine aussi les quêtes à faire avant">
              Terminée ✓
            </button>
          ) : (
            <button onClick={() => onDone(false)}>Annuler</button>
          )}
        </span>
      </ExpandHead>
      {open && (
        <div className="quest-body">
          {lock && (
            <p className="warn">
              {[
                lock.level != null ? `Niveau ${lock.level} requis` : null,
                lock.faction ? `Réservée aux ${q.faction}` : null,
                lock.quests.length ? `Après : ${lock.quests.map(questName).join(', ')}` : null
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {(
            [
              ['Avant', before],
              ['Débloque', after]
            ] as const
          ).map(
            ([label, list]) =>
              list.length > 0 && (
                <p className="needs" key={label}>
                  <strong>{label} :</strong>{' '}
                  {list.map((x) => (
                    <button className="link quest-jump" key={x.id} onClick={() => onSelect(x)}>
                      {x.name}
                    </button>
                  ))}
                </p>
              )
          )}
          {received && received.length > 0 && (
            <p className="needs">
              <strong>Reçu (d&apos;après les logs) :</strong>{' '}
              {received
                .map(
                  (it) =>
                    `${it.count > 1 ? `${it.count.toLocaleString('fr-FR')} × ` : ''}${it.name}`
                )
                .join(' · ')}
            </p>
          )}
          {q.rewards && (
            <p className="needs">
              <strong>Récompenses :</strong> {rewardText(q.rewards)}
            </p>
          )}
          {q.needs && q.needs.length > 0 && (
            <p className="needs">
              <strong>À prévoir :</strong> {q.needs.join(' · ')}
            </p>
          )}
          <ul>
            {q.objectives.map((o) => (
              <li key={o.id}>
                <span className={o.zones.length || o.points.length ? 'pos' : 'nopos'}>
                  {o.zones.length || o.points.length ? (
                    <span role="img" aria-label="Position sur la carte">
                      📍
                    </span>
                  ) : (
                    '•'
                  )}
                </span>{' '}
                {o.text}
                {countLabel(o.count) && (
                  <>
                    {' '}
                    <span className="tag">{countLabel(o.count)}</span>
                  </>
                )}
                {o.optional && <span className="muted"> (facultatif)</span>}
                {mapsLabel(o, mapName) && <div className="needs">{mapsLabel(o, mapName)}</div>}
                {o.needs
                  ?.filter((n) => !q.needs?.includes(n))
                  .map((n) => (
                    <div key={n} className="needs">
                      {n}
                    </div>
                  ))}
              </li>
            ))}
          </ul>
          <QuestMedia questId={q.id} />
          <div className="quest-links">
            {onMaps.map((id) =>
              mapName(id) ? (
                <button key={id} onClick={() => onShowOnMap(id)}>
                  Voir sur {mapName(id)}
                </button>
              ) : null
            )}
            {q.wiki && (
              <a className="muted" href={q.wiki} target="_blank" rel="noreferrer">
                Wiki ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function QuestTreeView({
  nodes,
  statusOf,
  onSelect
}: {
  nodes: QuestNode[]
  statusOf: Map<string, QuestStatus>
  onSelect: (q: Quest) => void
}): React.JSX.Element {
  return (
    <ul className="quest-tree">
      {nodes.map(({ quest: q, children, alsoAfter }) => {
        const status = statusOf.get(q.id)!
        return (
          <li key={q.id} className={status}>
            <button className="link" onClick={() => onSelect(q)}>
              {q.name}
            </button>{' '}
            <span className={`pill ${status}`}>{STATUS_LABEL[status]}</span>
            {q.kappa && <span className="badge currency">Kappa</span>}
            {q.lightkeeper && <span className="badge trader">Lightkeeper</span>}
            {alsoAfter.length > 0 && (
              <span className="muted small">
                {' '}
                aussi après {alsoAfter.map((a) => a.name).join(', ')}
              </span>
            )}
            {children.length > 0 && (
              <QuestTreeView nodes={children} statusOf={statusOf} onSelect={onSelect} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
