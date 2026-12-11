import { useEffect, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import {
  weekStats,
  type PriceHistoryData,
  type PricePoint,
  type Trend
} from '../../../shared/sales'
import type { GameMode } from '../../../shared/types'

const TREND_LABEL: Record<Trend, string> = {
  high: '▲ Tendance haute',
  low: '▼ Tendance basse',
  flat: '► Marché stable'
}

export function TrendBadge({ trend }: { trend: Trend }): React.JSX.Element {
  return <span className={`badge trend-${trend}`}>{TREND_LABEL[trend]}</span>
}

const W = 600
const H = 160
const when = (t: number): string =>
  new Date(t).toLocaleString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

/** Courbe de l'offre la moins chère (trait plein) et du prix moyen (pointillés) */
export function Chart({
  points,
  target
}: {
  points: PricePoint[]
  target?: number
}): React.JSX.Element {
  const [hover, setHover] = useState<number | null>(null)
  const values = points.flatMap((p) => [p.min, p.avg]).concat(target ? [target] : [])
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const pad = (hi - lo || hi || 1) * 0.08
  const t0 = points[0].t
  const span = points[points.length - 1].t - t0 || 1
  const x = (t: number): number => ((t - t0) / span) * W
  const y = (v: number): number => H - ((v - lo + pad) / (hi - lo + 2 * pad)) * H
  const path = (key: 'min' | 'avg'): string =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[key]).toFixed(1)}`).join('')
  const move = (e: React.MouseEvent<SVGSVGElement>): void => {
    const box = e.currentTarget.getBoundingClientRect()
    const t = t0 + ((e.clientX - box.left) / box.width) * span
    let best = 0
    for (let i = 1; i < points.length; i++)
      if (Math.abs(points[i].t - t) < Math.abs(points[best].t - t)) best = i
    setHover(best)
  }
  const h = hover === null ? null : points[hover]
  return (
    <figure className="price-chart">
      <figcaption className="muted">
        {h
          ? `${when(h.t)} : dès ${formatRub(h.min)} · moyenne ${formatRub(h.avg)}`
          : `Trait plein : offre la moins chère · pointillés : prix moyen${target ? ' · ligne : ton prix' : ''}`}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Prix sur 7 jours, de ${formatRub(lo)} à ${formatRub(hi)}`}
        onMouseMove={move}
        onMouseLeave={() => setHover(null)}
      >
        <path className="area" d={`${path('min')}L${W},${H}L0,${H}Z`} />
        <path className="avg" d={path('avg')} />
        <path className="min" d={path('min')} />
        {target ? <line className="target" x1={0} x2={W} y1={y(target)} y2={y(target)} /> : null}
        {h ? <line className="cursor" x1={x(h.t)} x2={x(h.t)} y1={0} y2={H} /> : null}
      </svg>
      <div className="axis muted">
        <span>{when(t0)}</span>
        <span>{when(points[points.length - 1].t)}</span>
      </div>
    </figure>
  )
}

/** Semaine d'un objet : chiffres clés, tendance et courbe */
export default function PriceHistory({
  mode,
  itemId,
  current,
  target
}: {
  mode: GameMode
  itemId: string
  current?: number | null
  target?: number
}): React.JSX.Element {
  const key = `${mode}/${itemId}`
  const [loaded, setLoaded] = useState<{ key: string; data: PriceHistoryData } | null>(null)
  useEffect(() => {
    let alive = true
    window.api
      .getPriceHistory(mode, itemId)
      .catch((e: unknown) => ({ points: [], error: e instanceof Error ? e.message : String(e) }))
      .then((data) => alive && setLoaded({ key, data }))
    return () => {
      alive = false
    }
  }, [mode, itemId, key])

  const data = loaded?.key === key ? loaded.data : null
  if (!data) return <p className="muted">Chargement de la courbe…</p>
  const s = weekStats(data.points, current)
  if (!s)
    return (
      <p className="muted">
        {data.error
          ? `Historique indisponible : ${data.error}`
          : 'Aucun prix sur les 7 derniers jours.'}
      </p>
    )
  return (
    <div className="price-history">
      <div className="week-stats">
        <TrendBadge trend={s.trend} />
        <span>
          Maintenant <b>{formatRub(s.current)}</b> ({s.deltaPct > 0 ? '+' : ''}
          {Math.round(s.deltaPct)} % par rapport à l&apos;habitude)
        </span>
        <span>
          Bas 7 j <b>{formatRub(s.low)}</b>
        </span>
        <span>
          Habituel <b>{formatRub(s.median)}</b>
        </span>
        <span>
          Haut 7 j <b>{formatRub(s.high)}</b>
        </span>
      </div>
      {target && target > s.high ? (
        <p className="muted">Ton prix n&apos;a pas été atteint une seule fois cette semaine.</p>
      ) : null}
      <Chart points={data.points} target={target} />
    </div>
  )
}
