import { useState } from 'react'
import { formatRub } from '../../../shared/compute'
import type { PricePoint } from '../../../shared/sales'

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
export default function PriceChart({
  points,
  target
}: {
  points: PricePoint[]
  target?: number
}): React.JSX.Element {
  const [hover, setHover] = useState<number | null>(null)
  if (points.length === 0) return <p className="muted">Pas encore d&apos;historique de prix.</p>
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
