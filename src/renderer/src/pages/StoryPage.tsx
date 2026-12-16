import HelpHint from '../components/HelpHint'
import { useGameMode } from '../gameMode'
import { sharedMaps } from '../shared'
import { emptyMaps, errorText, useRefreshed } from '../ipc'
import { useEffect, useMemo, useState } from 'react'
import {
  CHAPTERS,
  emptyStoryProgress,
  isChapterDone,
  PLACES,
  PRECISION_LABEL,
  storyCount,
  toggleChapter,
  type StoryProgress
} from '../../../shared/story/index.ts'
import type { GameMode, MapsData } from '../../../shared/types'
import type { MapTarget } from './MapsPage'
import StaticDataNotice from '../components/StaticDataNotice'

/** Maps sans extracts dans les données (donc absentes de la liste des maps) */
const MAP_FALLBACK: Record<string, string> = {
  'the-lab': 'Le labo',
  'the-labyrinth': 'Le labyrinthe',
  icebreaker: 'Brise-glace',
  terminal: 'Terminal'
}

export default function StoryPage({
  onShowOnMap
}: {
  onShowOnMap: (target: MapTarget) => void
}): React.JSX.Element {
  const { mode } = useGameMode()
  const [maps, setMaps] = useState<MapsData | null>(null)
  const [progress, setProgress] = useState<StoryProgress>(emptyStoryProgress())
  /** Mode dont la progression est chargée : tant qu'il diffère de mode, aucune sauvegarde */
  const [loadedFor, setLoadedFor] = useState<GameMode | null>(null)

  useEffect(() => {
    let alive = true
    sharedMaps(mode)
      .then((d) => alive && setMaps(d))
      .catch((e) => alive && setMaps(emptyMaps(mode, errorText(e))))
    void window.api.loadStoryProgress(mode).then((p) => {
      if (!alive) return
      setProgress(p)
      setLoadedFor(mode)
    })
    return () => {
      alive = false
    }
  }, [mode])
  useRefreshed('maps', mode, setMaps, () => sharedMaps(mode))

  const ready = loadedFor === mode
  const update = (fn: (p: StoryProgress) => StoryProgress): void => {
    if (!ready) return
    const next = fn(progress)
    setProgress(next)
    window.api.saveStoryProgress(mode, next).catch(() => undefined) // l'échec est signalé par la bannière
  }

  const mapInfo = useMemo(
    () => new Map((maps?.maps ?? []).map((m) => [m.normalizedName, m])),
    [maps]
  )
  const mapName = (n: string): string => mapInfo.get(n)?.name ?? MAP_FALLBACK[n] ?? n

  const { done, total } = storyCount(CHAPTERS, progress)

  return (
    <>
      <div className="topbar">
        <h2>Histoire</h2>
        <HelpHint id="story" />
        <span className="muted">
          Coche les chapitres terminés en jeu. Le détail de chaque chapitre est sur le wiki.
        </span>
      </div>
      <StaticDataNotice ids={['story', 'story-places']} />

      <div className="cards">
        <div className="card">
          <div className="label">Progression de l&apos;histoire</div>
          <div className="value">{total ? Math.round((done / total) * 100) : 0} %</div>
          <span className="bar">
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </span>
          <div className="muted small">
            {done} / {total} chapitres
          </div>
        </div>
      </div>

      <ul className="story-list">
        {CHAPTERS.map((c) => {
          const isDone = isChapterDone(c, progress)
          const places = c.places.flatMap((k) => {
            const place = PLACES[k as keyof typeof PLACES]
            return place ? [{ key: k, place }] : []
          })
          return (
            <li key={c.id} className="card">
              <label>
                <input
                  type="checkbox"
                  checked={isDone}
                  disabled={!ready}
                  onChange={(e) => update((p) => toggleChapter(p, c.id, e.target.checked))}
                />{' '}
                <strong>
                  {c.order}. {c.name}
                </strong>
                {c.nameEn !== c.name && <span className="muted"> ({c.nameEn})</span>}
              </label>{' '}
              <span className={`pill ${isDone ? 'done' : 'todo'}`}>
                {isDone ? 'Fait' : 'Pas fait'}
              </span>
              <p className="muted small">Maps : {c.maps.map(mapName).join(', ')}</p>
              <p className="small">
                <a href={c.wiki} target="_blank" rel="noreferrer">
                  Voir sur le wiki ↗
                </a>
              </p>
              {places.length > 0 && (
                <p className="small">
                  Lieux repérés :{' '}
                  {places.map(({ key, place }, i) => (
                    <span key={key}>
                      {i > 0 && ' · '}
                      <button
                        className="link"
                        disabled={!mapInfo.get(place.map)?.view}
                        onClick={() => onShowOnMap({ map: place.map, story: `${c.id}/${key}` })}
                      >
                        {place.label}
                      </button>
                      {place.precision !== 'exact' && (
                        <span className="muted"> ({PRECISION_LABEL[place.precision]})</span>
                      )}
                    </span>
                  ))}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
