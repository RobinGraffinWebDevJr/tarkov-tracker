import HelpHint from '../components/HelpHint'
import { activatable, pressable } from '../a11y'
import { layerOf, levelAt, levelNames } from '../../../shared/floors'
import { nearestExtracts, usableExtracts, type NearExtract } from '../../../shared/extracts'
import { usePosition } from '../position'
import { screenAngle, type PlayerPosition } from '../../../shared/screenshot'
import { useGameMode } from '../gameMode'
import { sharedMaps, sharedQuests, setSharedMaps } from '../shared'
import { fold, loadHidden, loadPlanned, useOwnedKeys } from '../plannedQuests'
import { emptyMaps, emptyQuests, errorText, keepWithError, useRefreshed } from '../ipc'
import { useEffect, useMemo, useRef, useState } from 'react'
import { aspectRatio, isOnMap, project, unproject } from '../../../shared/mapview'
import type { MapView } from '../../../shared/types'
import { defaultLayers, type MapLayers as Layers } from '../../../shared/maplayers'
import { keyMarkers, lootMarkers, type Marker } from '../../../shared/mapmarkers'
import {
  keysNear,
  missingKeys,
  planRoute,
  routeLength,
  snapSpawn,
  type KeyHit,
  type RoutePoint,
  type RouteSpot
} from '../../../shared/route'
import { objectivesOnMap, type MapObjective } from '../../../shared/quests'
import {
  emptyQuestProgress,
  type Faction,
  type GameMode,
  type MapInfo,
  type MapsData,
  type Quest,
  type QuestProgress,
  type QuestsData
} from '../../../shared/types'
import {
  allSteps,
  chapterProgress,
  CHAPTERS,
  emptyStoryProgress,
  pathSteps,
  PLACES,
  PRECISION_LABEL,
  type StoryChapter,
  type PlacePrecision,
  type StoryPlace,
  type StoryProgress,
  type StoryStep
} from '../../../shared/story/index.ts'

const FACTION_LABEL: Record<Faction, string> = {
  pmc: 'PMC',
  scav: 'Scav',
  shared: 'Co-op',
  unknown: 'Non précisé'
}

const FACTION_ORDER: Faction[] = ['pmc', 'shared', 'scav', 'unknown']

/** Ouvrir la carte sur une map et une quête ou une étape de l'histoire précises */
export interface MapTarget {
  map: string
  quest?: string
  /** Id d'une étape de l'histoire */
  story?: string
  /** Id d'une clé : ses portes sont repérées sur la carte */
  key?: string
  /** Id d'un objet : ses points d'apparition sont repérés sur la carte */
  loot?: string
  /** Ouverture automatique au lancement d'un raid : extracts mis en avant, bandeau */
  raid?: boolean
  /** Ouverte depuis la page Parcours : tracé du raid ; exit = transit qui mène à la map suivante */
  route?: {
    exit?: string
    /** Objectifs de l'étape, y compris ceux sans position connue (éliminations…) */
    tasks?: { id: string; questId: string; quest: string; text: string }[]
  }
}

/** Étape de l'histoire sur la map affichée, avec sa position si on en connaît une */
interface StoryHere {
  step: StoryStep
  chapter: StoryChapter
  done: boolean
  pos: { x: number; z: number; kind: PlacePrecision; place?: StoryPlace } | null
}

export default function MapsPage({
  target,
  onRaidChange
}: {
  target?: MapTarget
  onRaidChange?: (on: boolean) => void
}): React.JSX.Element {
  const { mode } = useGameMode()
  const [data, setData] = useState<MapsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [mapName, setMapName] = useState(
    () => target?.map ?? localStorage.getItem('mapName') ?? 'customs'
  )
  const [quests, setQuests] = useState<QuestsData | null>(null)
  const [questProgress, setQuestProgress] = useState<QuestProgress>(emptyQuestProgress())
  /** Quêtes que le joueur compte faire, en plus de celles en cours (gardées par mode) */
  const [plannedAll, setPlannedAll] = useState<Record<GameMode, string[]>>(() => ({
    regular: loadPlanned('regular', mode === 'regular' ? target?.quest : undefined),
    pve: loadPlanned('pve', mode === 'pve' ? target?.quest : undefined)
  }))
  const planned = plannedAll[mode]
  /** Quêtes décochées, gardées par mode : une nouvelle quête s'affiche d'office */
  const [hiddenAll, setHiddenAll] = useState<Record<GameMode, string[]>>(() => ({
    regular: loadHidden('regular'),
    pve: loadHidden('pve')
  }))
  const hidden = hiddenAll[mode]
  /** Ouverte depuis l'onglet Quêtes : seule cette quête, tant qu'on ne touche pas aux cases */
  const [only, setOnly] = useState(target?.quest ?? null)
  const [layers, setLayers] = useState<Layers>(() =>
    defaultLayers(target && { ...target, route: target.route !== undefined })
  )
  /** Raid en cours détecté par les logs : extracts mis en avant */
  const [raid, setRaid] = useState(target?.raid === true)
  /** Spawn choisi d'un clic : le tracé part de là */
  const [spawn, setSpawn] = useState<RouteSpot | null>(null)
  const [ownedKeys, toggleOwnedKey] = useOwnedKeys(mode)
  // Position lue dans la dernière capture d'écran ; « écartée » si le joueur choisit un autre départ
  const position = usePosition()
  const [dismissed, setDismissed] = useState(0)
  const capture = position.state?.last ?? null
  /** Niveau affiché (cartes à plusieurs étages) */
  const [level, setLevel] = useState(0)
  // La fin du raid (logs) quitte le mode raid
  useEffect(
    () =>
      window.api.onRaidEnd(() => {
        setRaid(false)
        setSpawn(null)
      }),
    []
  )
  // Nouveau raid sur la même carte : la page n'est pas recréée, on repart d'un spawn vierge
  const [seenTarget, setSeenTarget] = useState(target)
  if (seenTarget !== target) {
    setSeenTarget(target)
    if (target?.raid) {
      setRaid(true)
      setSpawn(null)
      setLevel(0)
      setMapName(target.map)
      setLayers((l) => ({ ...l, spawn: true, scav: true }))
    }
  }
  // L'application passe en affichage épuré tant qu'un raid est suivi
  useEffect(() => {
    onRaidChange?.(raid)
    return () => onRaidChange?.(false)
  }, [raid, onRaidChange])
  const [focus, setFocus] = useState<string | null>(
    target?.story ? `story:${target.story}` : target?.key ? `key:${target.key}` : null
  )
  const [story, setStory] = useState<StoryProgress>(emptyStoryProgress())
  /** Vue détaillée (tuiles) plutôt que le schéma, sur les cartes qui ont les deux */
  const [detailed, setDetailed] = useState(() => localStorage.getItem('mapDetail') !== 'off')
  const toggleDetailed = (): void => {
    localStorage.setItem('mapDetail', detailed ? 'off' : 'on')
    setDetailed(!detailed)
  }

  useEffect(() => {
    let alive = true
    sharedMaps(mode)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setData(emptyMaps(mode, errorText(e))))
    sharedQuests(mode)
      .then((d) => alive && setQuests(d))
      .catch((e) => alive && setQuests(emptyQuests(mode, errorText(e))))
    void window.api.loadQuestProgress(mode).then((p) => alive && setQuestProgress(p))
    void window.api.loadStoryProgress(mode).then((p) => {
      if (!alive) return
      setStory(p)
    })
    return () => {
      alive = false
    }
  }, [mode])

  useEffect(
    () =>
      window.api.onQuestProgressChanged((m) => {
        if (m === mode) void window.api.loadQuestProgress(mode).then(setQuestProgress)
      }),
    [mode]
  )
  useRefreshed('maps', mode, setData, () => sharedMaps(mode))
  useRefreshed('quests', mode, setQuests, () => sharedQuests(mode))

  const forceRefresh = async (): Promise<void> => {
    setLoading(true)
    try {
      {
        const d = await window.api.getMaps(mode, true)
        setSharedMaps(mode, d)
        setData(d)
      }
    } catch (e) {
      setData((d) => keepWithError(d, emptyMaps(mode, errorText(e))))
    } finally {
      setLoading(false)
    }
  }

  const selectMap = (name: string): void => {
    localStorage.setItem('mapName', name)
    setMapName(name)
    setFocus(null)
    setDismissed(0)
    setLevel(0)
    setSpawn(null)
  }

  const maps = data?.maps ?? []
  const map = maps.find((m) => m.normalizedName === mapName) ?? maps[0]
  // Affichée seulement si elle tombe sur la carte ouverte ; elle devient alors le départ du tracé
  const captureOnMap = !!capture && !!map?.view && isOnMap(map.view, capture.x, capture.z, 0)
  const here = captureOnMap && capture.at > dismissed ? capture : null
  const start = useMemo(() => (here ? { x: here.x, z: here.z } : spawn), [here, spawn])
  const floors = useMemo(() => map?.view?.floors ?? [], [map])
  const levels = levelNames(map?.view?.levels, floors)
  const shownLevel = level < levels.length ? level : 0
  // Étage d'un plan SVG à montrer (les cartes en tuiles ont leur image par niveau)
  const layer = layerOf(map?.view?.levels, floors, shownLevel)
  // Nouvelle capture : le bon étage, et le tracé depuis là (ajusté pendant le rendu, sans effet)
  const [seenCapture, setSeenCapture] = useState('')
  const captureKey = here && map ? `${map.normalizedName}:${here.at}` : ''
  if (here && captureKey !== seenCapture) {
    setSeenCapture(captureKey)
    setLevel(levelAt(floors, here.x, here.y, here.z))
    setLayers((l) => ({ ...l, route: true, quests: true }))
  }
  // Extracts affichés les plus proches du départ (capture ou spawn choisi)
  const near = useMemo(
    () => (start && map ? nearestExtracts(usableExtracts(map.extracts, layers), start) : []),
    [start, map, layers]
  )

  // Quêtes en cours (et celle demandée depuis l'onglet Quêtes) qui ont quelque chose sur cette map
  const allQuests = useMemo(() => quests?.quests ?? [], [quests])
  const activeQuests = questProgress.active
  const candidates = useMemo(
    () => [...new Set([...activeQuests, ...planned])],
    [activeQuests, planned]
  )
  const mapId = map?.id
  // Toutes les quêtes qui ont quelque chose sur cette map : de quoi en ajouter à l'affichage
  const onThisMap = useMemo(() => {
    if (!mapId) return []
    const found = objectivesOnMap(
      allQuests,
      allQuests.map((q) => q.id),
      mapId
    )
    return [...new Map(found.map((o) => [o.quest.id, o.quest])).values()]
  }, [allQuests, mapId])
  const addable = onThisMap.filter((q) => !candidates.includes(q.id))
  const setPlannedSaved = (fn: (p: string[]) => string[]): void => {
    const next = fn(planned)
    localStorage.setItem(`plannedQuests-${mode}`, JSON.stringify(next))
    setPlannedAll((all) => ({ ...all, [mode]: next }))
  }
  const mapObjectives = useMemo(
    () => (mapId ? objectivesOnMap(allQuests, candidates, mapId) : []),
    [allQuests, candidates, mapId]
  )
  const questsHere = [...new Map(mapObjectives.map((o) => [o.quest.id, o.quest])).values()]
  const isShown = (id: string): boolean => (only ? id === only : !hidden.includes(id))
  const shownQuests = questsHere.filter((q) => isShown(q.id)).length
  /** Coche ou décoche des quêtes de cette map, sans toucher aux choix faits pour les autres */
  const setShown = (ids: string[], shown: boolean): void => {
    const base = only
      ? [...new Set([...hidden, ...questsHere.map((q) => q.id)])].filter((id) => id !== only)
      : hidden
    const next = shown ? base.filter((id) => !ids.includes(id)) : [...new Set([...base, ...ids])]
    localStorage.setItem(`hiddenQuests-${mode}`, JSON.stringify(next))
    setHiddenAll((all) => ({ ...all, [mode]: next }))
    setOnly(null)
  }
  // Étape du Parcours : ses objectifs s'affichent même si la quête n'est pas « en cours » ici
  const legObjectives = useMemo(() => {
    const tasks = target?.route?.tasks
    if (!mapId || !tasks || target?.map !== map?.normalizedName) return []
    const ids = new Set(tasks.map((t) => t.id))
    return objectivesOnMap(
      allQuests,
      tasks.map((t) => t.questId),
      mapId
    ).filter((o) => ids.has(o.objective.id))
  }, [target, allQuests, mapId, map?.normalizedName])
  const shownObjectives = useMemo(() => {
    if (!layers.quests) return []
    const base = mapObjectives.filter((o) =>
      only ? o.quest.id === only : !hidden.includes(o.quest.id)
    )
    const have = new Set(base.map((o) => o.objective.id))
    return [...base, ...legObjectives.filter((o) => !have.has(o.objective.id))]
  }, [layers.quests, mapObjectives, only, hidden, legObjectives])
  // Tracé du raid : objectifs affichés enchaînés depuis le spawn choisi, sortie par le transit vers la
  // map suivante (Parcours). Avec un spawn, un objectif dont la clé manque sort du chemin.
  const { route, blocked } = useMemo((): { route: RouteStep[]; blocked: BlockedStop[] } => {
    if (!layers.route || !map) return { route: [], blocked: [] }
    const blocked: BlockedStop[] = []
    const stops = (legObjectives.length ? legObjectives : shownObjectives).flatMap((o) => {
      const id = o.objective.id
      const label = `${o.quest.name} : ${o.objective.text}`
      const keys = start ? missingKeys(o.objective.requiredKeys, map.keys, ownedKeys) : []
      if (keys.length) {
        blocked.push({ id, label, keys: [...new Set(keys.flat())] })
        return []
      }
      const spots = [
        ...o.zones.map((z) => ({ x: z.x, z: z.z, y: z.y })),
        ...o.points.map((p) => ({ x: p.x, z: p.z, y: p.y }))
      ]
      return [{ id, label, spots }]
    })
    const wanted = target?.map === map.normalizedName ? target.route?.exit : undefined
    const route = planRoute(stops, map, wanted, start).map((p) => ({
      point: p,
      keys: p.kind === 'stop' ? keysNear(p, map.keys) : []
    }))
    return { route, blocked }
  }, [layers.route, map, shownObjectives, legObjectives, target, start, ownedKeys])
  /** Objectifs de l'étape sans position connue sur cette map : à faire où que l'on soit */
  const unplaced = useMemo(() => {
    if (target?.map !== map?.normalizedName) return []
    const placed = new Set([...route.map((r) => r.point.id), ...blocked.map((b) => b.id)])
    return (target?.route?.tasks ?? []).filter((t) => !placed.has(t.id))
  }, [target, map?.normalizedName, route, blocked])
  const toggle = (k: keyof Layers): void => setLayers((l) => ({ ...l, [k]: !l[k] }))
  const pickSpawn = (at: RouteSpot): void => {
    if (!map) return
    setSpawn(snapSpawn(map.spawns, at))
    if (capture) setDismissed(capture.at)
    setLayers((l) => ({ ...l, route: true, quests: true }))
  }
  const picking = layers.spawn && !spawn && !!map?.view

  // Plein écran : la zone carte (filtres au-dessus, carte, liste) prend tout l'écran
  const stage = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  useEffect(() => {
    const onChange = (): void => setFullscreen(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  /** Le panneau de droite peut se replier pour laisser toute la place à la carte */
  const [sideHidden, setSideHidden] = useState(() => localStorage.getItem('mapSide') === 'off')
  const toggleSide = (): void => {
    localStorage.setItem('mapSide', sideHidden ? 'on' : 'off')
    setSideHidden(!sideHidden)
  }
  const toggleFullscreen = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void stage.current?.requestFullscreen()
  }

  // Histoire : étapes à faire du parcours du joueur sur cette map (plus celle demandée)
  const targetStep = target?.story
  const storyHere = useMemo((): StoryHere[] => {
    const name = map?.normalizedName
    if (!name) return []
    const done = new Set(story.done)
    const here = (chapter: StoryChapter, step: StoryStep): StoryHere => {
      const place = step.place ? PLACES[step.place as keyof typeof PLACES] : undefined
      const pos =
        place && place.map === name
          ? { x: place.x, z: place.z, kind: place.precision, place }
          : null
      return { step, chapter, done: done.has(step.id), pos }
    }
    const out: StoryHere[] = []
    for (const chapter of CHAPTERS)
      for (const step of pathSteps(chapter, story.choices))
        if (step.map === name && (!done.has(step.id) || step.id === targetStep))
          out.push(here(chapter, step))
    // Étape demandée hors du parcours (branche pas choisie) : l'afficher quand même
    if (targetStep && !out.some((s) => s.step.id === targetStep))
      for (const chapter of CHAPTERS)
        for (const step of allSteps(chapter))
          if (step.id === targetStep && step.map === name) out.push(here(chapter, step))
    return out
  }, [map?.normalizedName, story, targetStep])
  // Par défaut : chapitres en cours (et celui de l'étape demandée), comme les quêtes en cours
  const [storyFilter, setStoryFilter] = useState('started')
  const [filtersOpen, setFiltersOpen] = useState(false)
  // Réglages qui s'écartent de l'affichage par défaut : rappelés sur le bouton « Filtres »
  const activeFilters =
    (layers.story && storyFilter !== 'started' ? 1 : 0) + (layers.labels ? 0 : 1)
  const startedChapters = new Set(
    CHAPTERS.filter((c) => chapterProgress(c, story).status === 'started').map((c) => c.id)
  )
  const storyShown = layers.story
    ? storyHere.filter(
        (s) =>
          s.step.id === targetStep ||
          storyFilter === 'all' ||
          (storyFilter === 'started'
            ? startedChapters.has(s.chapter.id)
            : s.chapter.id === storyFilter)
      )
    : []
  const chaptersHere = [...new Map(storyHere.map((s) => [s.chapter.id, s.chapter])).values()]

  return (
    <>
      <div className="topbar">
        <h2>Maps</h2>
        <HelpHint id="maps" />
        <select
          aria-label="Carte"
          value={map?.normalizedName ?? ''}
          onChange={(e) => selectMap(e.target.value)}
        >
          {maps.map((m) => (
            <option key={m.id} value={m.normalizedName}>
              {m.name}
            </option>
          ))}
        </select>
        {map && (
          <span className="muted">
            {map.raidDuration} min · {map.players} joueurs
          </span>
        )}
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

      {raid && map && (
        <div className="raid-banner">
          <strong>Raid en cours : {map.name}</strong>
          <span className="muted">Extracts Scav atténués (camp inconnu).</span>
          <span className="spacer" />
          <button onClick={() => setRaid(false)}>Quitter le mode raid</button>
        </div>
      )}

      {map && (
        <div ref={stage} className={`map-stage ${fullscreen ? 'full' : ''}`}>
          <div className="topbar">
            <Toggle on={layers.pmc} cls="pmc" onClick={() => toggle('pmc')}>
              Extracts PMC
            </Toggle>
            <Toggle on={layers.scav} cls="scav" onClick={() => toggle('scav')}>
              Extracts Scav
            </Toggle>
            <Toggle on={layers.shared} cls="shared" onClick={() => toggle('shared')}>
              Co-op
            </Toggle>
            <Toggle on={layers.transits} cls="transit" onClick={() => toggle('transits')}>
              Transits
            </Toggle>
            <Toggle on={layers.story} cls="story" onClick={() => toggle('story')}>
              Histoire{storyShown.length ? ` (${storyShown.length})` : ''}
            </Toggle>
            <Toggle on={layers.route} cls="route" onClick={() => toggle('route')}>
              Tracé du raid
            </Toggle>
            {map.view && (
              <Toggle
                on={layers.spawn}
                cls="spawn"
                onClick={() => {
                  setSpawn(null)
                  toggle('spawn')
                }}
              >
                Mon spawn
              </Toggle>
            )}
            {map.view && (
              <Toggle
                on={position.state?.enabled === true}
                cls="spawn"
                onClick={() =>
                  void window.api
                    .enablePosition(position.state?.enabled !== true)
                    .then(position.setState)
                }
              >
                Position par capture
              </Toggle>
            )}
            {map.view && <HelpHint id="maps-position" />}
            <Toggle on={layers.quests} cls="quest" onClick={() => toggle('quests')}>
              Quêtes
              {questsHere.length
                ? ` (${shownQuests < questsHere.length ? `${shownQuests}/` : ''}${questsHere.length})`
                : ''}
            </Toggle>
            {levels.length > 1 && (
              <select
                aria-label="Niveau de la carte"
                value={shownLevel}
                onChange={(e) => setLevel(Number(e.target.value))}
              >
                {levels.map((l, i) => (
                  <option key={l} value={i}>
                    {l}
                  </option>
                ))}
              </select>
            )}
            <span className="spacer" />
            {map.view?.detail && shownLevel === 0 && (
              <button aria-pressed={detailed} onClick={toggleDetailed}>
                {detailed ? 'Vue schéma' : 'Vue détaillée'}
              </button>
            )}
            <button
              aria-expanded={filtersOpen}
              aria-controls="map-filters"
              onClick={() => setFiltersOpen((o) => !o)}
            >
              Filtres{activeFilters > 0 ? ` (${activeFilters})` : ''} {filtersOpen ? '▴' : '▾'}
            </button>
            <button aria-pressed={sideHidden} onClick={toggleSide}>
              {sideHidden ? 'Afficher le panneau' : 'Masquer le panneau'}
            </button>
            <button onClick={toggleFullscreen}>
              {fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
            </button>
          </div>
          {filtersOpen && (
            <div className="topbar map-filters" id="map-filters">
              {layers.story && chaptersHere.length > 0 && (
                <select
                  aria-label="Chapitres de l'histoire affichés"
                  value={storyFilter}
                  onChange={(e) => setStoryFilter(e.target.value)}
                >
                  <option value="started">Chapitres en cours</option>
                  <option value="all">Tous les chapitres</option>
                  {chaptersHere.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <label className="muted">
                <input type="checkbox" checked={layers.labels} onChange={() => toggle('labels')} />{' '}
                Noms sur la carte
              </label>
              {map.view && !fullscreen && (
                <span className="map-hint muted">
                  Molette : zoom · glisser : déplacer · double-clic : recentrer
                </span>
              )}
            </div>
          )}
          {position.state?.enabled && (
            <p className="spawn-hint" role="status">
              {position.state.error ??
                (here
                  ? `Ta position à ${new Date(here.at).toLocaleTimeString('fr-FR')}${levels.length > 1 ? ` (${levels[levelAt(floors, here.x, here.y, here.z)]})` : ''} : le tracé part de là.`
                  : capture && !captureOnMap
                    ? 'Ta dernière capture est hors de cette carte.'
                    : 'En raid, appuie sur ta touche de capture d’écran pour te situer.')}{' '}
              <button
                className="link"
                onClick={() => void window.api.pickPositionFolder().then(position.setState)}
              >
                Changer de dossier
              </button>
            </p>
          )}
          {picking && !here && (
            <p className="spawn-hint">
              Clique sur la carte à l&apos;endroit où tu apparais : le tracé partira de là.
            </p>
          )}
          {layers.spawn && spawn && !here && (
            <p className="spawn-hint">
              Tracé depuis ton spawn.{' '}
              <button className="link" onClick={() => setSpawn(null)}>
                Changer de spawn
              </button>
            </p>
          )}
          <div className={`map-layout ${sideHidden ? 'side-hidden' : ''}`}>
            <MapCanvas
              key={`${mode}-${map.normalizedName}-${shownLevel}-${detailed}`}
              level={shownLevel}
              layer={layer}
              near={near}
              detailed={detailed && shownLevel === 0 && map.view?.detail === true}
              map={map}
              layers={layers}
              raid={raid}
              objectives={shownObjectives}
              route={route}
              picking={picking}
              onPickSpawn={pickSpawn}
              position={here}
              story={storyShown}
              keyId={target?.key}
              lootId={target?.loot}
              focus={focus}
              onFocus={setFocus}
            />
            <MapSidebar
              near={near}
              map={map}
              layers={layers}
              objectives={shownObjectives}
              questsHere={questsHere}
              isShown={isShown}
              onShow={setShown}
              route={route}
              unplaced={unplaced}
              blocked={blocked}
              ownedKeys={ownedKeys}
              onOwnedKey={toggleOwnedKey}
              hasActive={questProgress.active.length > 0}
              addable={addable}
              planned={planned.filter((id) => !activeQuests.includes(id))}
              onAdd={(id) => {
                setPlannedSaved((p) => [...p, id])
                setShown([id], true)
              }}
              onRemove={(id) => setPlannedSaved((p) => p.filter((x) => x !== id))}
              story={storyShown}
              focus={focus}
              onFocus={setFocus}
            />
          </div>
        </div>
      )}
      {!map && data && <p className="muted">Aucune map disponible.</p>}
    </>
  )
}

function Toggle({
  on,
  cls,
  onClick,
  children
}: {
  on: boolean
  cls: string
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button className={`toggle ${cls} ${on ? 'on' : ''}`} onClick={onClick}>
      <span className="dot" /> {children}
    </button>
  )
}

/** Objectif retiré du tracé faute de clé */
interface BlockedStop {
  id: string
  label: string
  keys: MapInfo['keys']
}

/** Étape du tracé avec les clés dont une porte est proche */
interface RouteStep {
  point: RoutePoint
  keys: KeyHit[]
}

const keyText = (keys: KeyHit[]): string =>
  keys.length === 0
    ? ''
    : ` — pièce à clé${keys.some((k) => k.marked) ? ' marquée' : ''} : ${keys.map((k) => k.name).join(', ')}`

const visibleExtracts = (map: MapInfo, layers: Layers): MapInfo['extracts'] =>
  map.extracts.filter((e) =>
    e.faction === 'unknown' ? layers.pmc || layers.scav : layers[e.faction]
  )

function MapCanvas({
  map,
  layers,
  raid,
  objectives,
  route,
  picking,
  onPickSpawn,
  position,
  level,
  layer,
  near,
  detailed,
  story,
  keyId,
  lootId,
  focus,
  onFocus
}: {
  map: MapInfo
  level: number
  /** Étage du plan SVG à montrer en plus du rez-de-chaussée */
  layer: string | null
  /** Extracts les plus proches du joueur, mis en évidence */
  near: NearExtract[]
  detailed: boolean
  layers: Layers
  raid: boolean
  objectives: MapObjective[]
  route: RouteStep[]
  /** Le prochain clic sur la carte choisit le spawn */
  picking: boolean
  onPickSpawn: (at: RouteSpot) => void
  /** Position lue dans la dernière capture d'écran, si elle est sur cette carte */
  position: PlayerPosition | null
  story: StoryHere[]
  /** Clé dont on repère les portes (ouverte depuis la page Clés) */
  keyId?: string
  /** Objet dont on repère les points d'apparition (ouvert depuis la page Loot) */
  lootId?: string
  focus: string | null
  onFocus: (id: string | null) => void
}): React.JSX.Element {
  const [image, setImage] = useState<string | null>(null)
  const [imageError, setImageError] = useState(false)
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM)
  const [frameSize, setFrameSize] = useState({ w: 0, h: 0 })
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const canvas = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Le composant est remonté à chaque changement de map (key) : état déjà vierge
    let alive = true
    if (map.view) {
      window.api
        .getMapImage(map.normalizedName, level, detailed, layer)
        .then((url) => alive && (url ? setImage(url) : setImageError(true)))
        .catch(() => alive && setImageError(true))
    }
    return () => {
      alive = false
    }
  }, [map.normalizedName, map.view, level, detailed, layer])

  // Taille du cadre : la carte y est posée en entier (comme object-fit: contain)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const ro = new ResizeObserver(([e]) =>
      setFrameSize({ w: e.contentRect.width, h: e.contentRect.height })
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [image])

  const view = map.view
  const fit = view ? fitBox(aspectRatio(view), frameSize) : null

  // Zoom à la molette autour du curseur (listener natif : le onWheel de React est passif)
  useEffect(() => {
    const el = frame.current
    if (!el || !fit) return
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const cx = e.clientX - r.left - fit.ox
      const cy = e.clientY - r.top - fit.oy
      setZoom((z) => {
        const k = Math.min(10, Math.max(1, z.k * (e.deltaY < 0 ? 1.25 : 1 / 1.25)))
        const f = k / z.k
        return clampPan({ k, x: cx - (cx - z.x) * f, y: cy - (cy - z.y) * f }, fit)
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [fit?.w, fit?.h, fit?.ox, fit?.oy]) // eslint-disable-line react-hooks/exhaustive-deps

  // Calculés une fois : le glisser-déposer re-rend la carte à chaque mouvement de souris
  const keyLootMarkers = useMemo(
    () => [...keyMarkers(map.keys, keyId), ...lootMarkers(map.loot, lootId, map.keys)],
    [map.keys, map.loot, keyId, lootId]
  )

  if (!view) {
    return (
      <div className="map-frame empty muted">
        Pas de carte pour cette map : extracts dans la liste seulement.
      </div>
    )
  }
  if (imageError)
    return <div className="map-frame empty muted">Carte injoignable (tarkov.dev).</div>
  if (!image) return <div className="map-frame empty muted">Chargement de la carte…</div>

  const markers: Marker[] = [
    ...visibleExtracts(map, layers).map((e) => ({
      id: e.id,
      name: e.name,
      cls: `${raid ? `${e.faction} ${e.faction === 'scav' ? 'dim' : 'hot'}` : e.faction}${near.some((n) => n.id === e.id) ? ' near' : ''}`,
      x: e.x,
      z: e.z
    })),
    ...(layers.transits
      ? map.transits.map((t) => ({
          id: t.id,
          name: t.target ? `→ ${t.target}` : t.name,
          cls: 'transit',
          x: t.x,
          z: t.z
        }))
      : []),
    // Objectifs de quêtes : un repère au centre de chaque zone, un par emplacement d'objet.
    // group = id de l'objectif : cliquer un repère met en évidence tout l'objectif.
    ...objectives.flatMap((o) => [
      ...o.zones.map((z, i) => ({
        id: `${o.objective.id}:z${i}`,
        group: o.objective.id,
        name: o.quest.name,
        detail: `${o.quest.name} : ${o.objective.text}`,
        cls: 'quest',
        x: z.x,
        z: z.z
      })),
      ...o.points.map((pt, i) => ({
        id: `${o.objective.id}:p${i}`,
        group: o.objective.id,
        name: o.quest.name,
        detail: `${o.quest.name} : ${o.objective.text}`,
        cls: 'quest item',
        x: pt.x,
        z: pt.z
      }))
    ]),
    ...route
      .filter(({ point }) => !(position && point.kind === 'start'))
      .map(({ point, keys }) => ({
        id: `route:${point.order}`,
        name: point.kind === 'start' ? point.label : `${point.order}. ${point.label}`,
        detail:
          point.kind === 'start' ? point.label : `${point.order}. ${point.label}${keyText(keys)}`,
        cls: `route ${point.kind === 'stop' ? '' : point.kind} ${keys.some((k) => k.marked) ? 'marked' : keys.length ? 'locked' : ''}`,
        badge: point.kind === 'start' ? '★' : String(point.order),
        // Les textes d'objectifs se chevauchent : le numéro renvoie à la liste, le clic les affiche
        quiet: point.kind === 'stop',
        x: point.x,
        z: point.z
      })),
    ...(picking
      ? map.spawns.map((s, i) => ({
          id: `spawn:${i}`,
          name: 'Point de spawn',
          cls: 'spawn',
          quiet: true,
          x: s.x,
          z: s.z
        }))
      : []),
    ...keyLootMarkers,
    // Histoire : position exacte ou secteur (zone approximative)
    ...story.flatMap((s) =>
      s.pos
        ? [
            {
              id: `story:${s.step.id}`,
              name: s.pos.place?.label ?? s.chapter.name,
              detail: `${s.chapter.name} : ${s.step.text}${
                s.pos.kind === 'exact'
                  ? ''
                  : ` (${PRECISION_LABEL[s.pos.kind]} : ${s.pos.place?.label})`
              }`,
              cls: `story ${s.pos.kind}`,
              x: s.pos.x,
              z: s.pos.z
            }
          ]
        : []
    )
  ]
  const firstOfGroup = new Map<string, string>()
  for (const m of markers)
    if (m.group && !firstOfGroup.has(m.group)) firstOfGroup.set(m.group, m.id)
  const zones = objectives.flatMap((o) =>
    o.zones.map((z, i) => ({
      id: `${o.objective.id}:z${i}`,
      group: o.objective.id,
      points: z.outline
        .map((p) => project(view, p.x, p.z))
        .map(({ u, v }) => `${u},${v}`)
        .join(' ')
    }))
  )
  const routeLine = route.map(({ point }) => project(view, point.x, point.z))
  const groupOf = (m: Marker): string => m.group ?? m.id

  return (
    <div
      ref={frame}
      className="map-frame"
      tabIndex={0}
      role="application"
      aria-label="Carte. Flèches : déplacer, plus et moins : zoomer, 0 : recentrer. Tab : parcourir les repères."
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || !fit) return
        const step = 60
        const zoomBy = (f: number): void =>
          setZoom((z) => {
            const k = Math.min(10, Math.max(1, z.k * f))
            const ratio = k / z.k
            const cx = fit.frameW / 2 - fit.ox
            const cy = fit.frameH / 2 - fit.oy
            return clampPan({ k, x: cx - (cx - z.x) * ratio, y: cy - (cy - z.y) * ratio }, fit)
          })
        const move: Record<string, [number, number]> = {
          ArrowLeft: [step, 0],
          ArrowRight: [-step, 0],
          ArrowUp: [0, step],
          ArrowDown: [0, -step]
        }
        if (move[e.key]) {
          e.preventDefault()
          const [dx, dy] = move[e.key]
          setZoom((z) => clampPan({ ...z, x: z.x + dx, y: z.y + dy }, fit))
        } else if (e.key === '+' || e.key === '=') zoomBy(1.25)
        else if (e.key === '-') zoomBy(1 / 1.25)
        else if (e.key === '0') setZoom(NO_ZOOM)
      }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || !fit) return
        const dx = e.clientX - d.x
        const dy = e.clientY - d.y
        if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true
        d.x = e.clientX
        d.y = e.clientY
        setZoom((z) => clampPan({ ...z, x: z.x + dx, y: z.y + dy }, fit))
      }}
      onPointerUp={(e) => {
        const click = drag.current && !drag.current.moved
        drag.current = null
        if (!click) return
        const r = canvas.current?.getBoundingClientRect()
        if (picking && r) {
          const u = (e.clientX - r.left) / r.width
          const v = (e.clientY - r.top) / r.height
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) onPickSpawn(unproject(view, u, v))
        }
        onFocus(null)
      }}
      onDoubleClick={() => setZoom(NO_ZOOM)}
    >
      {fit && (
        <div
          ref={canvas}
          className="map-canvas"
          style={
            {
              left: fit.ox,
              top: fit.oy,
              width: fit.w,
              height: fit.h,
              transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.k})`,
              '--k': zoom.k
            } as React.CSSProperties
          }
        >
          <img src={image} alt={map.name} draggable={false} />
          {zones.length > 0 && (
            <svg className="zones" viewBox="0 0 1 1" preserveAspectRatio="none">
              {zones.map((z) => (
                <polygon
                  key={z.id}
                  className={focus === z.group ? 'focus' : ''}
                  points={z.points}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          )}
          {routeLine.length > 1 && (
            <svg className="route-line" viewBox="0 0 1 1" preserveAspectRatio="none">
              <polyline
                points={routeLine.map(({ u, v }) => `${u},${v}`).join(' ')}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
          {position && <PlayerMarker view={view} position={position} />}
          {markers.map((m) => {
            const { u, v } = project(view, m.x, m.z)
            const g = groupOf(m)
            // Un objectif à plusieurs emplacements : le nom n'est écrit qu'une fois
            const first = !m.group || firstOfGroup.get(m.group) === m.id
            return (
              <div
                key={m.id}
                className={`marker ${m.cls} ${focus === g ? 'focus' : ''}`}
                style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
                title={m.detail ?? m.name}
                aria-label={m.detail ?? m.name}
                aria-pressed={focus === g}
                onPointerDown={(e) => e.stopPropagation()}
                {...pressable(() =>
                  m.cls === 'spawn'
                    ? onPickSpawn({ x: m.x, z: m.z })
                    : onFocus(focus === g ? null : g)
                )}
                // Des centaines de points de loot : pas un arrêt de tabulation chacun (liste de la page Loot)
                {...(m.cls.startsWith('loot') || m.cls === 'spawn' ? { tabIndex: -1 } : {})}
              >
                <span className="pin">{m.badge}</span>
                {((layers.labels && first && !m.quiet) || focus === g) && (
                  <span className="label">{focus === g && m.detail ? m.detail : m.name}</span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Le joueur : un point, et une flèche dans la direction où il regardait */
function PlayerMarker({
  view,
  position
}: {
  view: MapView
  position: PlayerPosition
}): React.JSX.Element {
  const { u, v } = project(view, position.x, position.z)
  const angle = screenAngle(view, position)
  return (
    <div
      className="player"
      style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
      role="img"
      aria-label="Ta position"
      title="Ta position à la dernière capture"
    >
      {angle !== null && <span style={{ transform: `rotate(${angle}deg)` }} />}
    </div>
  )
}

interface Zoom {
  k: number
  x: number
  y: number
}
const NO_ZOOM: Zoom = { k: 1, x: 0, y: 0 }

interface Fit {
  w: number
  h: number
  /** Décalage pour centrer la carte dans le cadre */
  ox: number
  oy: number
  frameW: number
  frameH: number
}

function fitBox(ratio: number, frame: { w: number; h: number }): Fit | null {
  if (!frame.w || !frame.h) return null
  const w = Math.min(frame.w, frame.h * ratio)
  const h = w / ratio
  return { w, h, ox: (frame.w - w) / 2, oy: (frame.h - h) / 2, frameW: frame.w, frameH: frame.h }
}

/** Le centre du cadre doit toujours tomber sur la carte : impossible de la perdre de vue. */
function clampPan(z: Zoom, f: Fit): Zoom {
  const cx = f.frameW / 2 - f.ox
  const cy = f.frameH / 2 - f.oy
  return {
    k: z.k,
    x: Math.min(cx, Math.max(cx - f.w * z.k, z.x)),
    y: Math.min(cy, Math.max(cy - f.h * z.k, z.y))
  }
}

function MapSidebar({
  near,
  map,
  layers,
  objectives,
  questsHere,
  isShown,
  onShow,
  route,
  unplaced,
  blocked,
  ownedKeys,
  onOwnedKey,
  hasActive,
  addable,
  planned,
  onAdd,
  onRemove,
  story,
  focus,
  onFocus
}: {
  near: NearExtract[]
  map: MapInfo
  layers: Layers
  objectives: MapObjective[]
  questsHere: Quest[]
  isShown: (id: string) => boolean
  onShow: (ids: string[], shown: boolean) => void
  route: RouteStep[]
  unplaced: { id: string; questId: string; quest: string; text: string }[]
  blocked: BlockedStop[]
  ownedKeys: ReadonlySet<string>
  onOwnedKey: (id: string) => void
  hasActive: boolean
  addable: Quest[]
  planned: string[]
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  story: StoryHere[]
  focus: string | null
  onFocus: (id: string | null) => void
}): React.JSX.Element {
  // PMC d'abord (ce qu'on vise le plus souvent), puis co-op, scav, non précisé ; puis par nom
  const extracts = useMemo(
    () =>
      [...visibleExtracts(map, layers)].sort(
        (a, b) =>
          FACTION_ORDER.indexOf(a.faction) - FACTION_ORDER.indexOf(b.faction) ||
          a.name.localeCompare(b.name, 'fr')
      ),
    [map, layers]
  )
  const [pick, setPick] = useState('')
  const needle = fold(pick.trim())
  const found = needle
    ? addable
        .filter((q) => fold(q.name).includes(needle) || fold(q.nameEn ?? '').includes(needle))
        .slice(0, 8)
    : []
  const byQuest = new Map<string, MapObjective[]>()
  for (const o of objectives) byQuest.set(o.quest.id, [...(byQuest.get(o.quest.id) ?? []), o])
  // Une quête décochée reste listée, sans ses objectifs, pour pouvoir la recocher. Les objectifs
  // d'une étape du Parcours s'ajoutent à la liste même sans quête « en cours ».
  const listed = [
    ...questsHere,
    ...[...byQuest.values()]
      .map((o) => o[0].quest)
      .filter((q) => !questsHere.some((h) => h.id === q.id))
  ].map((quest) => ({ quest, objs: byQuest.get(quest.id) ?? [] }))
  return (
    <div className="map-side">
      {layers.story && (
        <section>
          <h3>Histoire sur cette map</h3>
          {story.some((s) => !s.pos) && (
            <p className="muted">
              Les étapes « position pas encore connue » n&apos;ont pas de repère sur la carte : on
              n&apos;a pas encore de coordonnée fiable. Leur description reste affichée.
            </p>
          )}
          {story.length === 0 && (
            <p className="muted">
              Aucune étape à faire ici pour ce filtre. Un chapitre est « en cours » dès qu&apos;une
              étape y est cochée dans l&apos;onglet Histoire.
            </p>
          )}
          <ul>
            {story.map((s) => {
              const id = `story:${s.step.id}`
              return (
                <li
                  key={s.step.id}
                  className={`${focus === id ? 'focus' : ''} ${s.done ? 'done' : ''}`}
                  {...activatable(() => s.pos && onFocus(focus === id ? null : id))}
                >
                  <span className={`dot story ${s.pos?.kind ?? 'none'}`} />
                  <span className="grow">
                    {s.step.text}
                    <span className="stations">
                      {' '}
                      · {s.chapter.name}
                      {s.pos?.kind === 'exact' && ' · position exacte'}
                      {s.pos &&
                        s.pos.kind !== 'exact' &&
                        ` · ${PRECISION_LABEL[s.pos.kind]} : ${s.pos.place?.label}`}
                      {!s.pos && ' · position pas encore connue'}
                    </span>
                    {s.step.where && (focus === id || !s.pos) && (
                      <span className="stations story-where">📍 {s.step.where}</span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {near.length > 0 && (
        <section>
          <h3>Extracts les plus proches</h3>
          <ul className="near-list">
            {near.map((e) => (
              <li key={e.id}>
                <button className="link" onClick={() => onFocus(e.id)}>
                  {e.name}
                </button>{' '}
                <span className="muted">
                  {Math.round(e.distance)} m à vol d&apos;oiseau
                  {e.faction === 'scav' ? ' · Scav' : e.faction === 'shared' ? ' · co-op' : ''}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted">Vérifie en raid que la sortie est ouverte pour toi.</p>
        </section>
      )}
      {layers.route && (route.length > 0 || unplaced.length > 0 || blocked.length > 0) && (
        <section>
          <h3>Tracé du raid</h3>
          {!route.some((r) => r.point.kind !== 'start') && (
            <p className="muted">Aucun objectif avec une position connue : rien à tracer.</p>
          )}
          <p className="muted" hidden={route.length < 2}>
            Chemin estimé (plus proche voisin), environ{' '}
            {Math.round(routeLength(route.map((r) => r.point)))} m. Le jeu ne publie pas
            d’itinéraire : lignes droites, sans les murs ni les étages. Vérifie en raid que la
            sortie est ouverte pour toi.
          </p>
          {blocked.length > 0 && (
            <>
              <h4>Hors tracé : clé manquante</h4>
              <ul className="route-list">
                {blocked.map((b) => (
                  <li key={b.id}>
                    {b.label}
                    {b.keys.map((k) => (
                      <label key={k.id} className="route-key">
                        <input type="checkbox" checked={false} onChange={() => onOwnedKey(k.id)} />{' '}
                        J’ai {k.name}
                      </label>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
          {unplaced.length > 0 && (
            <>
              <h4>Sans position connue (à faire où que tu sois)</h4>
              <ul className="route-list">
                {unplaced.map((t) => (
                  <li key={t.id}>
                    {t.quest} : {t.text}
                  </li>
                ))}
              </ul>
            </>
          )}
          <ol className="route-list">
            {route
              .filter((r) => r.point.kind !== 'start')
              .map(({ point, keys }) => (
                <li key={point.order} value={point.order}>
                  <button className="link" onClick={() => onFocus(`route:${point.order}`)}>
                    {point.label}
                  </button>
                  {keys.map((k) => (
                    <label key={k.id} className={k.marked ? 'route-key marked' : 'route-key'}>
                      <input
                        type="checkbox"
                        checked={ownedKeys.has(k.id)}
                        onChange={() => onOwnedKey(k.id)}
                      />{' '}
                      🔑 {k.name}
                      {k.marked ? ' (marquée)' : ''} : porte proche
                      {ownedKeys.has(k.id) ? ', tu as la clé' : ''}
                    </label>
                  ))}
                </li>
              ))}
          </ol>
        </section>
      )}
      {layers.quests && (
        <section>
          <h3>Quêtes sur cette map</h3>
          <input
            className="quest-pick"
            type="search"
            placeholder="Ajouter une quête à afficher…"
            value={pick}
            onChange={(e) => setPick(e.target.value)}
          />
          {needle && found.length === 0 && (
            <p className="muted">Aucune autre quête avec un lieu connu ici.</p>
          )}
          {found.map((q) => (
            <button
              key={q.id}
              className="quest-pick-item"
              onClick={() => {
                onAdd(q.id)
                setPick('')
              }}
            >
              + {q.name}
            </button>
          ))}
          {questsHere.length > 1 && (
            <div className="quest-all">
              <button
                className="link"
                onClick={() =>
                  onShow(
                    questsHere.map((q) => q.id),
                    true
                  )
                }
              >
                Tout cocher
              </button>
              <button
                className="link"
                onClick={() =>
                  onShow(
                    questsHere.map((q) => q.id),
                    false
                  )
                }
              >
                Tout décocher
              </button>
            </div>
          )}
          {questsHere.length === 0 && byQuest.size === 0 && (
            <p className="muted">
              {hasActive
                ? 'Aucun objectif positionné ici pour tes quêtes en cours.'
                : 'Passe des quêtes « en cours » dans l’onglet Quêtes pour les voir ici.'}
            </p>
          )}
          {listed.map(({ quest, objs }) => (
            <div key={quest.id} className="quest-block">
              <div className="quest-title">
                {questsHere.some((q) => q.id === quest.id) ? (
                  <label>
                    <input
                      type="checkbox"
                      checked={isShown(quest.id)}
                      onChange={(e) => onShow([quest.id], e.target.checked)}
                    />{' '}
                    {quest.name}
                  </label>
                ) : (
                  quest.name
                )}
                {planned.includes(quest.id) && (
                  <button
                    className="quest-remove"
                    title="Ne plus afficher cette quête"
                    onClick={() => onRemove(quest.id)}
                  >
                    ×
                  </button>
                )}
              </div>
              {objs.length > 0 &&
                quest.needs?.map((n) => (
                  <div key={n} className="needs">
                    {n}
                  </div>
                ))}
              <ul>
                {objs.map((o) => (
                  <li
                    key={o.objective.id}
                    className={focus === o.objective.id ? 'focus' : ''}
                    {...activatable(() =>
                      onFocus(focus === o.objective.id ? null : o.objective.id)
                    )}
                  >
                    <span className="dot quest" />
                    <span className="grow">
                      {o.objective.text}
                      {o.objective.optional && <span className="muted"> (facultatif)</span>}
                      {o.objective.needs
                        ?.filter((n) => !o.quest.needs?.includes(n))
                        .map((n) => (
                          <div key={n} className="needs">
                            {n}
                          </div>
                        ))}
                    </span>
                    <span className="muted">
                      {o.points.length > 1 ? `${o.points.length} empl.` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section>
        <h3>Extracts ({extracts.length})</h3>
        {extracts.length === 0 && <p className="muted">Aucun extract pour les filtres choisis.</p>}
        <ul>
          {extracts.map((e) => (
            <li
              key={e.id}
              className={focus === e.id ? 'focus' : ''}
              {...activatable(() => onFocus(focus === e.id ? null : e.id))}
            >
              <span className={`dot ${e.faction}`} />
              <span className="grow">{e.name}</span>
              <span className="muted">{FACTION_LABEL[e.faction]}</span>
            </li>
          ))}
        </ul>
      </section>

      {map.transits.length > 0 && (
        <section>
          <h3>Transits</h3>
          <ul>
            {map.transits.map((t) => (
              <li
                key={t.id}
                className={focus === t.id ? 'focus' : ''}
                {...activatable(() => onFocus(focus === t.id ? null : t.id))}
              >
                <span className="dot transit" />
                <span className="grow">{t.target ? `Vers ${t.target}` : t.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {map.bosses.length > 0 && (
        <section>
          <h3>Boss et PNJ</h3>
          <ul>
            {map.bosses.map((b) => (
              <li key={b.id} className="boss">
                <div className="grow">
                  <div>{b.name}</div>
                  {b.zones.length > 0 && <div className="stations">{b.zones.join(', ')}</div>}
                </div>
                <strong>{Math.round(b.chance * 100)} %</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      {map.wiki && (
        <a className="muted" href={map.wiki} target="_blank" rel="noreferrer">
          Page wiki de la map ↗
        </a>
      )}
    </div>
  )
}
