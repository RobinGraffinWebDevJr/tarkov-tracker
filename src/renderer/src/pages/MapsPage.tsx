import { useEffect, useRef, useState } from 'react'
import { aspectRatio, project } from '../../../shared/mapview'
import type { Faction, GameMode, MapInfo, MapsData } from '../../../shared/types'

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
  labels: boolean
}

export default function MapsPage(): React.JSX.Element {
  const [mode, setMode] = useState<GameMode>(
    () => (localStorage.getItem('gameMode') as GameMode | null) ?? 'regular'
  )
  const [data, setData] = useState<MapsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [mapName, setMapName] = useState(() => localStorage.getItem('mapName') ?? 'customs')
  const [layers, setLayers] = useState<Layers>({
    pmc: true,
    scav: false,
    shared: true,
    transits: true,
    labels: true
  })
  const [focus, setFocus] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem('gameMode', mode)
    let alive = true
    void window.api.getMaps(mode).then((d) => alive && setData(d))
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
              focus={focus}
              onFocus={setFocus}
            />
            <MapSidebar map={map} layers={layers} focus={focus} onFocus={setFocus} />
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
  focus,
  onFocus
}: {
  map: MapInfo
  layers: Layers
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

  const markers = [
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
      : [])
  ]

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
          {markers.map((m) => {
            const { u, v } = project(view, m.x, m.z)
            return (
              <div
                key={m.id}
                className={`marker ${m.cls} ${focus === m.id ? 'focus' : ''}`}
                style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
                title={m.name}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onFocus(focus === m.id ? null : m.id)}
              >
                <span className="pin" />
                {(layers.labels || focus === m.id) && <span className="label">{m.name}</span>}
              </div>
            )
          })}
        </div>
      )}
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
  map,
  layers,
  focus,
  onFocus
}: {
  map: MapInfo
  layers: Layers
  focus: string | null
  onFocus: (id: string | null) => void
}): React.JSX.Element {
  const extracts = visibleExtracts(map, layers)
  return (
    <div className="map-side">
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
