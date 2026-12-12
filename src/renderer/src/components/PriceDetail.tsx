import { useEffect, useRef, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import { advise, weekStats, type PriceHistoryData, type Sale } from '../../../shared/sales'
import type { GameMode } from '../../../shared/types'
import PriceChart from './PriceChart'

function Figure({ label, value }: { label: string; value: number }): React.JSX.Element {
  return (
    <div>
      <small>{label}</small>
      <span>{formatRub(value)}</span>
    </div>
  )
}

/**
 * Fiche d'un objet, dans une fenêtre à part. De haut en bas, du plus au moins important : le
 * conseil, le prix du moment, les repères de la semaine, puis la courbe.
 */
export default function PriceDetail({
  mode,
  itemId,
  name,
  iconLink,
  onFlea = true,
  current,
  sale,
  onClose,
  onSell
}: {
  mode: GameMode
  itemId: string
  name: string
  iconLink: string | null
  onFlea?: boolean
  current?: number | null
  sale?: Sale
  onClose: () => void
  onSell?: () => void
}): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)
  const [data, setData] = useState<PriceHistoryData | null>(null)

  // Fermée aussi quand la page est masquée : une fenêtre modale invisible bloquerait toute l'appli
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])

  useEffect(() => {
    if (!onFlea) return
    let alive = true
    window.api
      .getPriceHistory(mode, itemId)
      .catch((e: unknown) => ({ points: [], error: e instanceof Error ? e.message : String(e) }))
      .then((d) => alive && setData(d))
    return () => {
      alive = false
    }
  }, [mode, itemId, onFlea])

  const stats = data && weekStats(data.points, current)
  const advice = stats ? advise(stats, sale) : null

  return (
    <dialog
      ref={ref}
      className="price-detail"
      aria-label={name}
      onClose={(e) => !e.currentTarget.open && onClose()}
      // Un clic sur le fond assombri ferme la fenêtre
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="detail-body">
        <header>
          {iconLink && <img src={iconLink} alt="" />}
          <h3>{name}</h3>
          <button aria-label="Fermer" title="Fermer" onClick={onClose}>
            ✕
          </button>
        </header>

        {!onFlea ? (
          <p>Cet objet ne se vend pas au marché aux puces.</p>
        ) : !data ? (
          <p className="muted">Chargement des prix de la semaine…</p>
        ) : !stats || !advice ? (
          <p className="muted">
            {data.error
              ? `Historique indisponible : ${data.error}`
              : 'Aucun prix sur les 7 derniers jours.'}
          </p>
        ) : (
          <>
            <div className={`advice ${advice.tone}`}>
              <strong>{advice.title}</strong>
              <span>{advice.text}</span>
            </div>
            <div className="main-price">
              <small>Prix actuel</small>
              <b>{formatRub(stats.current)}</b>
              {sale && (
                <span className="muted">
                  ton prix : {formatRub(sale.target)} · total{' '}
                  {formatRub(sale.target * sale.quantity)}
                </span>
              )}
            </div>
            <div className="week-figures">
              <Figure label="Plus bas (7 j)" value={stats.low} />
              <Figure label="Prix habituel" value={stats.median} />
              <Figure label="Plus haut (7 j)" value={stats.high} />
            </div>
            <PriceChart points={data.points} target={sale?.target} />
          </>
        )}

        {onSell && onFlea && (
          <button className="detail-sell" onClick={onSell}>
            Ajouter à mes ventes
          </button>
        )}
      </div>
    </dialog>
  )
}
