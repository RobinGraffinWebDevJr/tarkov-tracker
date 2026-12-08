import { Activity, useEffect, useLayoutEffect, useRef, useState } from 'react'
import HideoutPage from './pages/HideoutPage'
import MarketPage from './pages/MarketPage'
import ScanPage from './pages/ScanPage'
import MapsPage, { type MapTarget } from './pages/MapsPage'
import QuestsPage from './pages/QuestsPage'
import StoryPage from './pages/StoryPage'
import PricePage from './pages/PricePage'
import KeepPage from './pages/KeepPage'
import PlannerPage from './pages/PlannerPage'
import SkillsPage from './pages/SkillsPage'
import JournalPage from './pages/JournalPage'
import IconPicker from './components/IconPicker'
import ErrorBoundary from './components/ErrorBoundary'
import ProfileBar from './components/ProfileBar'
import { useGameMode } from './gameMode'
import { errorText } from './ipc'
import { useAnalysis } from './recognition/analysisStore'
import type { UpdateState } from '../../shared/types'

type Tab =
  | 'hideout'
  | 'market'
  | 'maps'
  | 'scan'
  | 'quests'
  | 'planner'
  | 'skills'
  | 'story'
  | 'keep'
  | 'price'
  | 'journal'

function App(): React.JSX.Element {
  const { setMode } = useGameMode()
  const [tab, setTab] = useState<Tab>('hideout')
  /** Map et quête (ou étape de l'histoire) à ouvrir depuis les onglets Quêtes et Histoire */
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
  const [update, setUpdate] = useState<UpdateState | null>(null)
  // Avertissements du processus principal : progression restaurée, sauvegarde impossible…
  const [warnings, setWarnings] = useState<string[]>([])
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
    <div className="app">
      <aside className="sidebar">
        <h1>TARKOV TRACKER</h1>
        <ProfileBar />
        <button
          className={`nav ${tab === 'hideout' ? 'active' : ''}`}
          aria-current={tab === 'hideout' ? 'page' : undefined}
          onClick={() => go('hideout')}
        >
          Planque
        </button>
        <button
          className={`nav ${tab === 'market' ? 'active' : ''}`}
          aria-current={tab === 'market' ? 'page' : undefined}
          onClick={() => go('market')}
        >
          Marché
        </button>
        <button
          className={`nav ${tab === 'maps' ? 'active' : ''}`}
          aria-current={tab === 'maps' ? 'page' : undefined}
          onClick={() => go('maps')}
        >
          Maps
        </button>
        <button
          className={`nav ${tab === 'scan' ? 'active' : ''}`}
          aria-current={tab === 'scan' ? 'page' : undefined}
          onClick={() => go('scan')}
        >
          Scan inventaire
          {analysis.busy && (
            <span className="muted" style={{ display: 'block', fontSize: 11 }}>
              analyse en cours…{' '}
              {analysis.step ? `${analysis.step.done}/${analysis.step.total}` : ''}
            </span>
          )}
        </button>
        <button
          className={`nav ${tab === 'quests' ? 'active' : ''}`}
          aria-current={tab === 'quests' ? 'page' : undefined}
          onClick={() => go('quests')}
        >
          Quêtes
        </button>
        <button
          className={`nav ${tab === 'planner' ? 'active' : ''}`}
          aria-current={tab === 'planner' ? 'page' : undefined}
          onClick={() => go('planner')}
        >
          Parcours
        </button>
        <button
          className={`nav ${tab === 'skills' ? 'active' : ''}`}
          aria-current={tab === 'skills' ? 'page' : undefined}
          onClick={() => go('skills')}
        >
          Compétences
        </button>
        <button
          className={`nav ${tab === 'story' ? 'active' : ''}`}
          aria-current={tab === 'story' ? 'page' : undefined}
          onClick={() => go('story')}
        >
          Histoire
        </button>
        <button
          className={`nav ${tab === 'keep' ? 'active' : ''}`}
          aria-current={tab === 'keep' ? 'page' : undefined}
          onClick={() => go('keep')}
        >
          À garder
        </button>
        <button
          className={`nav ${tab === 'price' ? 'active' : ''}`}
          aria-current={tab === 'price' ? 'page' : undefined}
          onClick={() => go('price')}
        >
          Prix
        </button>
        <button
          className={`nav ${tab === 'journal' ? 'active' : ''}`}
          aria-current={tab === 'journal' ? 'page' : undefined}
          onClick={() => go('journal')}
        >
          Journal de jeu
        </button>
        <div className="sidebar-foot">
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
        {page(
          'maps',
          <MapsPage
            key={
              mapTarget
                ? `${mapTarget.map}-${mapTarget.quest ?? mapTarget.story}-${mapTarget.raid ? 'raid' : ''}`
                : 'maps'
            }
            target={mapTarget}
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
            onOpenMap={(map) => {
              setMapTarget({ map })
              setTab('maps')
            }}
          />
        )}
        {page('skills', <SkillsPage />)}
        {page('market', <MarketPage />)}
        {page('scan', <ScanPage />)}
        {page('keep', <KeepPage />)}
        {page('price', <PricePage />)}
      </main>
    </div>
  )
}

export default App
