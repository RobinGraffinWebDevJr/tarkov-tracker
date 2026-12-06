import { formatRub } from '../../../shared/pricecheck'
import { itemTier } from '../../../shared/itemtier'
import type { PriceCheckResult } from '../../../shared/types'
import { TierBadge } from './TierBadge'

/** Résultat d'une lecture de prix : dans la fenêtre par-dessus le jeu et dans l'onglet Prix */
export default function PriceCard({ r }: { r: PriceCheckResult }): React.JSX.Element {
  if (r.status === 'reading') return <div className="price-card muted">Lecture…</div>
  if (r.status === 'error') return <div className="price-card warn-text">Erreur : {r.text}</div>
  if (r.status === 'notfound' || !r.item || !r.summary)
    return (
      <div className="price-card">
        <div className="muted">Objet non reconnu</div>
        {r.text && (
          <div className="price-read">Lu : {r.text.replace(/\s+/g, ' ').slice(0, 80)}</div>
        )}
      </div>
    )
  const { item, summary: s } = r
  const change = item.changeLast48hPercent
  return (
    <div className="price-card">
      <div className="price-name">
        {item.iconLink && <img src={item.iconLink} alt="" />}
        <span>{item.name}</span>
        <TierBadge tier={itemTier(item)} />
      </div>
      <div className="price-rows">
        <span className={s.best === 'flea' ? 'best' : ''}>Marché</span>
        <span className={s.best === 'flea' ? 'best' : ''}>
          {item.noFlea ? 'interdit' : s.flea != null ? formatRub(s.flea) : '—'}
          {change != null && s.flea != null && (
            <small className={change >= 0 ? 'up' : 'down'}>
              {' '}
              {change >= 0 ? '+' : ''}
              {change.toFixed(0)} %
            </small>
          )}
        </span>
        <span className={s.best === 'trader' ? 'best' : ''}>{s.trader?.name ?? 'Marchand'}</span>
        <span className={s.best === 'trader' ? 'best' : ''}>
          {s.trader ? formatRub(s.trader.priceRUB) : '—'}
        </span>
        <span>Par case</span>
        <span>
          {s.perSlot != null ? formatRub(s.perSlot) : '—'}
          {s.slots > 1 && <small className="muted"> ({s.slots} cases)</small>}
        </span>
      </div>
      {r.keep && r.keep.length > 0 && (
        <div className="price-keep">
          <div>À garder</div>
          {r.keep.slice(0, 3).map((k, i) => (
            <div key={i} className="price-keep-line">
              {k.count}× {k.action}
              {k.fir ? ' (trouvé en raid)' : ''} — {k.label}
            </div>
          ))}
          {r.keep.length > 3 && (
            <div className="price-keep-line">et {r.keep.length - 3} autre(s)</div>
          )}
        </div>
      )}
      {(r.score ?? 1) < 0.9 && (
        <div className="price-read">
          Lu : « {r.text.replace(/\s+/g, ' ').slice(0, 60)} » — à vérifier
        </div>
      )}
    </div>
  )
}
