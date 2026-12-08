import { activatable } from '../a11y'
import { useEffect, useState } from 'react'
import { QUEST_MEDIA } from '../../../shared/questmedia'
import type { QuestMediaView } from '../../../shared/types'

/** Images légendées des lieux d'une quête (si on en a prévu), lues dans le dossier du joueur */
export default function QuestMedia({ questId }: { questId: string }): React.JSX.Element | null {
  const [view, setView] = useState<QuestMediaView | null>(null)
  const [big, setBig] = useState<string | null>(null)
  const has = questId in QUEST_MEDIA
  useEffect(() => {
    if (!has) return
    let alive = true
    void window.api.getQuestMedia(questId).then((v) => alive && setView(v))
    return () => {
      alive = false
    }
  }, [questId, has])
  if (!has || !view) return null
  const missing = view.images.filter((i) => !i.src)
  return (
    <div className="quest-media">
      <div className="quest-media-head">
        <strong>Où les trouver ou les déposer</strong>
        <a href={view.wikiUrl} target="_blank" rel="noreferrer" className="muted">
          Images sur le wiki ↗
        </a>
        <button onClick={() => void window.api.openQuestMediaFolder(questId)}>
          Ouvrir le dossier
        </button>
      </div>
      {missing.length > 0 && (
        <p className="muted">
          {missing.length} image{missing.length > 1 ? 's' : ''} à ajouter dans le dossier :{' '}
          {missing.map((m) => m.file).join(', ')} (png, jpg ou webp).
        </p>
      )}
      <div className="quest-media-grid">
        {view.images.map((i) => (
          <figure key={i.file}>
            {i.src ? (
              <img
                src={i.src}
                alt={i.caption}
                role="button"
                aria-label={`Agrandir : ${i.caption}`}
                {...activatable(() => setBig(i.src))}
              />
            ) : (
              <div className="quest-media-empty">{i.file}</div>
            )}
            <figcaption>{i.caption}</figcaption>
          </figure>
        ))}
      </div>
      {big && (
        <div
          className="quest-media-big"
          role="dialog"
          aria-label="Image agrandie"
          {...activatable(() => setBig(null))}
          onKeyDownCapture={(e) => e.key === 'Escape' && setBig(null)}
          ref={(el) => el?.focus()}
        >
          <img src={big} alt="" />
        </div>
      )}
    </div>
  )
}
