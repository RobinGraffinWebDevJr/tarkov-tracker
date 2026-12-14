import { useSeenHints } from './hints'
import { HINTS } from '../../shared/hints'
import RaidTimers from './components/RaidTimers'
import { GAME_COLORS } from '../../shared/colors'
import { Activity, useEffect, useLayoutEffect, useRef, useState } from 'react'
import HideoutPage from './pages/HideoutPage'
import MarketPage from './pages/MarketPage'
import ScanPage from './pages/ScanPage'
import MapsPage, { type MapTarget } from './pages/MapsPage'
import QuestsPage from './pages/QuestsPage'
import StoryPage from './pages/StoryPage'
import PricePage from './pages/PricePage'
import KeepPage from './pages/KeepPage'
import LootPage from './pages/LootPage'
import PlannerPage from './pages/PlannerPage'
import SkillsPage from './pages/SkillsPage'
import JournalPage from './pages/JournalPage'
import ChangelogPage from './pages/ChangelogPage'
import { isUnseen, markSeen, useLatestBuild, useSeenBuild } from './changelogSeen'
import ThemePicker from './components/ThemePicker'
import PageArt from './components/PageArt'
import IconPicker from './components/IconPicker'
import ErrorBoundary from './components/ErrorBoundary'
import ProfileBar from './components/ProfileBar'
import DataExport from './components/DataExport'
import TrackerImport from './components/TrackerImport'
import { useGameMode } from './gameMode'
import { errorText } from './ipc'
import { useAnalysis } from './recognition/analysisStore'
import type { UpdateState } from '../../shared/types'
import { NAV, type Tab } from '../../shared/nav'
import DataImport from './components/DataImport'
import Feedback from './components/Feedback'
import Onboarding from './components/Onboarding'
import HelpPage from './pages/HelpPage'

function App(): React.JSX.Element {
  const { setMode } = useGameMode()
  const [tab, setTab] = useState<Tab>('hideout')
  /** Dernier build du changelog : un build plus récent que le dernier vu allume le repère « nouveau » */
  const latestBuild = useLatestBuild()
  const seenBuild = useSeenBuild()
  const newBuild = latestBuild !== null && isUnseen(latestBuild, seenBuild)
  /** Map et quête (ou étape de l'histoire) à ouvrir depuis les onglets Quêtes et Histoire */
  /** Raid suivi : l'interface s'épure sur l'onglet Maps */
  const [raidOn, setRaidOn] = useState(false)
  const [mapTarget, setMapTarget] = useState<MapTarget | undefined>()
  // Les pages déjà visitées restent en mémoire (Activity) : filtres, recherche, carte et défilement
  // sont retrouvés au retour. Une page masquée n'a plus d'effets actifs (écoutes, timers).
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set([tab]))
  if (!visited.has(tab)) setVisited(new Set(visited).add(tab))
  const page = (id: Tab, node: React.ReactNode): React.ReactNode =>
    visited.has(id) ? (
      <Activity key={id} mode={tab === id ? 'visible' : 'hidden'}>
        <ErrorBoundary resetKey={tab === id ? 'on' : 'off'}>{node}</ErrorBoundary>
      </Activity>
    ) : null
  const main = useRef<HTMLElement>(null)
  const scrollOf = useRef<Partial<Record<Tab, number>>>({})
  useLayoutEffect(() => {
    if (main.current) main.current.scrollTop = scrollOf.current[tab] ?? 0
  }, [tab])
  const go = (t: Tab): void => setTab(t)
  /** « first » : réglages puis tuto, au premier lancement ; « tour » : le tuto seul, depuis l'aide */
  const [tutorial, setTutorial] = useState<'first' | 'tour' | null>(() =>
    localStorage.getItem('onboardingDone') ? null : 'first'
  )
  const closeTutorial = (): void => {
    localStorage.setItem('onboardingDone', '1')
    setTutorial(null)
  }
  const toDiscover = HINTS.length - useSeenHints().length
  const [update, setUpdate] = useState<UpdateState | null>(null)
  // Avertissements du processus principal : progression restaurée, sauvegarde impossible…
  const [warnings, setWarnings] = useState<string[]>([])
  useEffect(() => {
    // Premier lancement : rien n'est « nouveau », on part du build actuel
    if (latestBuild && localStorage.getItem('changelogSeen') === null) markSeen(latestBuild)
  }, [latestBuild])
  useEffect(() => {
    let alive = true
    void window.api
      .getWarnings()
      .then((l) => alive && setWarnings((cur) => [...new Set([...l, ...cur])]))
    const off = window.api.onWarning((m) =>
      setWarnings((cur) => (cur.includes(m) ? cur : [...cur, m]))
    )
    // Une promesse rejetée sans personne pour l'attraper (appel oublié) : on le dit au lieu de se taire
    const onRejection = (e: PromiseRejectionEvent): void => {
      const m = `Erreur inattendue : ${errorText(e.reason)}`
      setWarnings((cur) => (cur.includes(m) ? cur : [...cur, m]))
    }
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      alive = false
      off()
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])
  // L'analyse des objets tourne en arrière-plan : on le signale dans le menu quand on est ailleurs
  const analysis = useAnalysis()

  // Suivi automatique : un raid se charge, on ouvre sa carte dans le bon mode
  useEffect(
    () =>
      window.api.onRaid(({ map, mode }) => {
        if (mode) setMode(mode)
        setMapTarget({ map, raid: true })
        setTab('maps')
      }),
    [setMode]
  )

  useEffect(() => {
    void window.api.getUpdateState().then(setUpdate)
    return window.api.onUpdate(setUpdate)
  }, [])
  return (
    <div className={`app ${raidOn && tab === 'maps' ? 'raid-mode' : ''}`}>
      <PageArt page={tab} />
      <aside className="sidebar">
        <h1>TARKOV TRACKER</h1>
        <ProfileBar />
        <RaidTimers />
        <nav aria-label="Sections">
          {NAV.map((g) => (
            <div
              className="nav-group"
              key={g.title}
              role="group"
              aria-label={g.title}
              style={
                {
                  '--group-bg': GAME_COLORS[g.color].bg,
                  '--group-edge': GAME_COLORS[g.color].edge
                } as React.CSSProperties
              }
            >
              <div className="nav-title">{g.title}</div>
              {g.items.map(([id, label]) => (
                <button
                  key={id}
                  className={`nav ${tab === id ? 'active' : ''}`}
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={() => go(id)}
                >
                  {label}
                  {id === 'changelog' && newBuild && <span className="badge new">nouveau</span>}
                  {id === 'help' && toDiscover > 0 && (
                    <span className="badge new" title="Fonctions à découvrir">
                      {toDiscover}
                    </span>
                  )}
                  {id === 'scan' && analysis.busy && (
                    <span className="muted" style={{ display: 'block', fontSize: 11 }}>
                      analyse en cours…{' '}
                      {analysis.step ? `${analysis.step.done}/${analysis.step.total}` : ''}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <details className="my-data">
            <summary>Mes données</summary>
            <TrackerImport />
            <DataExport />
            <DataImport />
          </details>
          <Feedback version={update?.version ?? ''} />
          <ThemePicker />
          <IconPicker />
          {update?.kind === 'available' && (
            <button className="update" onClick={() => void window.api.installUpdate()}>
              Mettre à jour vers v{update.latest}
            </button>
          )}
          {update?.kind === 'available' && update.message && (
            <div className="warn-text">{update.message}</div>
          )}
          {update?.kind === 'downloading' && (
            <div className="muted">Téléchargement de v{update.latest}…</div>
          )}
          {update?.kind === 'failed' && (
            <div className="warn">Mise à jour impossible : {update.message}</div>
          )}
          {update &&
            update.kind !== 'available' &&
            update.kind !== 'downloading' &&
            update.message && <div className="muted">{update.message}</div>}
          {update && update.kind !== 'disabled' && update.kind !== 'downloading' && (
            <button className="link" onClick={() => void window.api.checkUpdate().then(setUpdate)}>
              Vérifier les mises à jour
            </button>
          )}
          <div className="muted">
            {update ? `v${update.version}` : ''}
            {update?.checkedAt
              ? ` · vérifié à ${new Date(update.checkedAt).toLocaleTimeString('fr-FR')}`
              : ''}
          </div>
        </div>
      </aside>
      <main
        className="main"
        ref={main}
        onScroll={(e) => {
          scrollOf.current[tab] = e.currentTarget.scrollTop
        }}
      >
        {warnings.length > 0 && (
          <div className="warn" role="alert">
            {warnings.map((w) => (
              <div key={w}>{w}</div>
            ))}
            <button onClick={() => setWarnings([])}>Fermer</button>
          </div>
        )}
        {page('hideout', <HideoutPage />)}
        {page('journal', <JournalPage />)}
        {page('changelog', <ChangelogPage />)}
        {page(
          'maps',
          <MapsPage
            key={
              mapTarget
                ? `${mapTarget.map}-${mapTarget.quest ?? mapTarget.story ?? (mapTarget.key && `k:${mapTarget.key}`) ?? (mapTarget.loot && `l:${mapTarget.loot}`)}-${mapTarget.raid ? 'raid' : ''}${mapTarget.route ? '-route' : ''}`
                : 'maps'
            }
            target={mapTarget}
            onRaidChange={setRaidOn}
          />
        )}
        {page(
          'quests',
          <QuestsPage
            onShowOnMap={(t) => {
              setMapTarget(t)
              setTab('maps')
            }}
          />
        )}
        {page(
          'story',
          <StoryPage
            onShowOnMap={(t) => {
              setMapTarget(t)
              setTab('maps')
            }}
          />
        )}
        {page(
          'planner',
          <PlannerPage
            onOpenMap={(map, nextTransit, tasks) => {
              setMapTarget({ map, route: { exit: nextTransit, tasks } })
              setTab('maps')
            }}
          />
        )}
        {page('skills', <SkillsPage />)}
        {page('market', <MarketPage />)}
        {page('scan', <ScanPage />)}
        {page('keep', <KeepPage />)}
        {page(
          'loot',
          <LootPage
            onShowOnMap={(t) => {
              setMapTarget(t)
              setTab('maps')
            }}
          />
        )}
        {page('price', <PricePage />)}
        {page('help', <HelpPage onGo={go} onTutorial={() => setTutorial('tour')} />)}
      </main>
      {tutorial && <Onboarding tourOnly={tutorial === 'tour'} onClose={closeTutorial} />}
    </div>
  )
}

export default App
