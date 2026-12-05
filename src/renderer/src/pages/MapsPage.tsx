import { useEffect, useMemo, useRef, useState } from 'react'
import { aspectRatio, project } from '../../../shared/mapview'
import { objectivesOnMap, type MapObjective } from '../../../shared/quests'
import {
  emptyQuestProgress,
  type Faction,
  type GameMode,
  type MapInfo,
  type MapsData,
  type QuestProgress,
  type QuestsData
} from '../../../shared/types'

const FACTION_LABEL: Record<Faction, string> = {
  pmc: 'PMC',
  scav: 'Scav',
  shared: 'Co-op',
  unknown: 'Non précisé'
}

interface Layers {
  pmc: boolean
  scav: boolean
  shared: boolean
  transits: boolean
  quests: boolean
  labels: boolean
}

/** Ouvrir la carte sur une map et une quête précises (depuis l'onglet Quêtes) */
export interface MapTarget {
  map: string
  quest: string
}

export default function MapsPage({ target }: { target?: MapTarget }): React.JSX.Element {
  const [mode, setMode] = useState<GameMode>(
    () => (localStorage.getItem('gameMode') as GameMode | null) ?? 'regular'
  )
  const [data, setData] = useState<MapsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [mapName, setMapName] = useState(
    () => target?.map ?? localStorage.getItem('mapName') ?? 'customs'
  )
  const [quests, setQuests] = useState<QuestsData | null>(null)
  const [questProgress, setQuestProgress] = useState<QuestProgress>(emptyQuestProgress())
  /** 'all' = toutes les quêtes en cours, sinon l'id d'une quête */
  const [questFilter, setQuestFilter] = useState(target?.quest ?? 'all')
  const [layers, setLayers] = useState<Layers>({
    pmc: true,
    scav: false,
    shared: true,
    transits: true,
    quests: true,
    labels: true
  })
  const [focus, setFocus] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem('gameMode', mode)
    let alive = true
    void window.api.getMaps(mode).then((d) => alive && setData(d))
    void window.api.getQuests(mode).then((d) => alive && setQuests(d))
    void window.api.loadQuestProgress(mode).then((p) => alive && setQuestProgress(p))
    return () => {
      alive = false
    }
  }, [mode])

  const forceRefresh = async (): Promise<void> => {
    setLoading(true)
    setData(await window.api.getMaps(mode, true))
    setLoading(false)
  }

  const selectMap = (name: string): void => {
    localStorage.setItem('mapName', name)
    setMapName(name)
    setFocus(null)
  }

  const maps = data?.maps ?? []
  const map = maps.find((m) => m.normalizedName === mapName) ?? maps[0]

  // Quêtes en cours (et celle demandée depuis l'onglet Quêtes) qui ont quelque chose sur cette map
  const allQuests = useMemo(() => quests?.quests ?? [], [quests])
  const targetQuest = target?.quest
  const activeQuests = questProgress.active
  const candidates = useMemo(() => {
    const ids = new Set(activeQuests)
    if (targetQuest) ids.add(targetQuest)
    return [...ids]
  }, [activeQuests, targetQuest])
  const mapId = map?.id
  const mapObjectives = useMemo(
    () => (mapId ? objectivesOnMap(allQuests, candidates, mapId) : []),
    [allQuests, candidates, mapId]
  )
  const questsHere = [...new Map(mapObjectives.map((o) => [o.quest.id, o.quest])).values()]
  const shownObjectives = layers.quests
    ? mapObjectives.filter((o) => questFilter === 'all' || o.quest.id === questFilter)
    : []
  const toggle = (k: keyof Layers): void => setLayers((l) => ({ ...l, [k]: !l[k] }))

  return (
    <>
      <div className="topbar">
        <h2>Maps</h2>
        <div className="seg">
          <button className={mode === 'regular' ? 'active' : ''} onClick={() => setMode('regular')}>
            PvP
          </button>
          <button className={mode === 'pve' ? 'active' : ''} onClick={() => setMode('pve')}>
            PvE
          </button>
        </div>
        <select value={map?.normalizedName ?? ''} onChange={(e) => selectMap(e.target.value)}>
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
          {loading || !data ? 'Chargement…' : 'Actualiser'}
        </button>
      </div>

      {data?.error && (
        <div className="warn">
          API tarkov.dev injoignable
          {data.fetchedAt ? ', affichage des dernières données en cache' : ''}.{' '}
          <span className="muted">{data.error.slice(0, 160)}</span>
        </div>
      )}

      {map && (
        <>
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
            <Toggle on={layers.quests} cls="quest" onClick={() => toggle('quests')}>
              Quêtes{questsHere.length ? ` (${questsHere.length})` : ''}
            </Toggle>
            {layers.quests && questsHere.length > 0 && (
              <select value={questFilter} onChange={(e) => setQuestFilter(e.target.value)}>
                <option value="all">Toutes les quêtes ici</option>
                {questsHere.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.name}
                  </option>
                ))}
              </select>
            )}
            <label className="muted">
              <input type="checkbox" checked={layers.labels} onChange={() => toggle('labels')} />{' '}
              Noms sur la carte
            </label>
            <span className="spacer" />
            {map.view && (
              <span className="map-hint muted">
                Molette : zoom · glisser : déplacer · double-clic : recentrer
              </span>
            )}
          </div>
          <div className="map-layout">
            <MapCanvas
              key={`${mode}-${map.normalizedName}`}
              map={map}
              layers={layers}
              objectives={shownObjectives}
              focus={focus}
              onFocus={setFocus}
            />
            <MapSidebar
              map={map}
              layers={layers}
              objectives={shownObjectives}
              hasActive={questProgress.active.length > 0}
              focus={focus}
              onFocus={setFocus}
            />
          </div>
        </>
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

const visibleExtracts = (map: MapInfo, layers: Layers): MapInfo['extracts'] =>
  map.extracts.filter((e) =>
    e.faction === 'unknown' ? layers.pmc || layers.scav : layers[e.faction]
  )

function MapCanvas({
  map,
  layers,
  objectives,
  focus,
  onFocus
}: {
  map: MapInfo
  layers: Layers
  objectives: MapObjective[]
  focus: string | null
  onFocus: (id: string | null) => void
}): React.JSX.Element {
  const [image, setImage] = useState<string | null>(null)
  const [imageError, setImageError] = useState(false)
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM)
  const [frameSize, setFrameSize] = useState({ w: 0, h: 0 })
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  useEffect(() => {
    // Le composant est remonté à chaque changement de map (key) : état déjà vierge
    let alive = true
    if (map.view) {
      window.api
        .getMapImage(map.normalizedName)
        .then((url) => alive && (url ? setImage(url) : setImageError(true)))
        .catch(() => alive && setImageError(true))
    }
    return () => {
      alive = false
    }
  }, [map.normalizedName, map.view])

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
      cls: e.faction,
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
    ])
  ]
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
  const groupOf = (m: Marker): string => m.group ?? m.id

  return (
    <div
      ref={frame}
      className="map-frame"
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
      onPointerUp={() => {
        if (drag.current && !drag.current.moved) onFocus(null)
        drag.current = null
      }}
      onDoubleClick={() => setZoom(NO_ZOOM)}
    >
      {fit && (
        <div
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
          {markers.map((m) => {
            const { u, v } = project(view, m.x, m.z)
            const g = groupOf(m)
            return (
              <div
                key={m.id}
                className={`marker ${m.cls} ${focus === g ? 'focus' : ''}`}
                style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
                title={m.detail ?? m.name}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onFocus(focus === g ? null : g)}
              >
                <span className="pin" />
                {(layers.labels || focus === g) && (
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

interface Marker {
  id: string
  /** Repères d'un même objectif : mis en évidence ensemble */
  group?: string
  name: string
  /** Texte affiché quand le repère est sélectionné */
  detail?: string
  cls: string
  x: number
  z: number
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
  map,
  layers,
  objectives,
  hasActive,
  focus,
  onFocus
}: {
  map: MapInfo
  layers: Layers
  objectives: MapObjective[]
  hasActive: boolean
  focus: string | null
  onFocus: (id: string | null) => void
}): React.JSX.Element {
  const extracts = visibleExtracts(map, layers)
  const byQuest = new Map<string, MapObjective[]>()
  for (const o of objectives) byQuest.set(o.quest.id, [...(byQuest.get(o.quest.id) ?? []), o])
  return (
    <div className="map-side">
      {layers.quests && (
        <section>
          <h3>Quêtes sur cette map</h3>
          {byQuest.size === 0 && (
            <p className="muted">
              {hasActive
                ? 'Aucun objectif positionné ici pour tes quêtes en cours.'
                : 'Passe des quêtes « en cours » dans l’onglet Quêtes pour les voir ici.'}
            </p>
          )}
          {[...byQuest.values()].map((objs) => (
            <div key={objs[0].quest.id} className="quest-block">
              <div className="quest-title">{objs[0].quest.name}</div>
              <ul>
                {objs.map((o) => (
                  <li
                    key={o.objective.id}
                    className={focus === o.objective.id ? 'focus' : ''}
                    onClick={() => onFocus(focus === o.objective.id ? null : o.objective.id)}
                  >
                    <span className="dot quest" />
                    <span className="grow">
                      {o.objective.text}
                      {o.objective.optional && <span className="muted"> (facultatif)</span>}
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
              onClick={() => onFocus(focus === e.id ? null : e.id)}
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
                onClick={() => onFocus(focus === t.id ? null : t.id)}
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
