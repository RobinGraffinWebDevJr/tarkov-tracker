import { Banner } from './ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import { errorText } from '../ipc'
import type { GameMode, PriceAlertView, PriceSearchItem } from '../../../shared/types'

/** Alertes de prix : surveiller un objet et être prévenu quand son prix passe sous un seuil */
export default function PriceAlerts({ mode }: { mode: GameMode }): React.JSX.Element {
  const [alerts, setAlerts] = useState<PriceAlertView[]>([])
  const [text, setText] = useState('')
  const [results, setResults] = useState<PriceSearchItem[]>([])
  const [item, setItem] = useState<PriceSearchItem | null>(null)
  const [target, setTarget] = useState('')
  const [drop, setDrop] = useState('')
  const [error, setError] = useState('')
  const seq = useRef(0)

  const reload = useCallback(() => {
    window.api
      .listPriceAlerts(mode)
      .then(setAlerts)
      .catch((e: unknown) => setError(`Alertes illisibles : ${errorText(e)}`))
  }, [mode])
  useEffect(() => {
    reload()
    return window.api.onPriceAlertsChanged(reload)
  }, [reload])

  const onSearch = (value: string): void => {
    setText(value)
    setItem(null)
    const n = ++seq.current
    window.api
      .searchPriceItems(mode, value)
      .then((r) => n === seq.current && setResults(r))
      .catch(
        (e: unknown) => n === seq.current && setError(`Recherche impossible : ${errorText(e)}`)
      )
  }
  const pick = (it: PriceSearchItem): void => {
    setItem(it)
    setText(it.name)
    setResults([])
    if (it.price) setTarget(String(Math.round(it.price * 0.9)))
  }
  const add = async (): Promise<void> => {
    setError('')
    if (!item) return setError('Choisis un objet dans la liste.')
    const t = target.trim() ? Number(target) : null
    const d = drop.trim() ? Number(drop) : null
    if ((t != null && !(t > 0)) || (d != null && !(d > 0 && d < 100)))
      return setError('Prix visé positif et baisse entre 1 et 99 %.')
    if (t == null && d == null) return setError('Indique un prix visé ou une baisse en %.')
    let ok: boolean
    try {
      ok = await window.api.addPriceAlert(mode, {
        itemId: item.id,
        name: item.name,
        target: t,
        dropPercent: d
      })
    } catch (e) {
      return setError(`Alerte non enregistrée : ${errorText(e)}`)
    }
    if (!ok) return setError('Alerte refusée.')
    setText('')
    setItem(null)
    setTarget('')
    setDrop('')
  }

  return (
    <section className="price-alerts">
      <h3>Alertes de prix</h3>
      <p className="muted">
        Surveille un objet du marché aux puces : une notification arrive quand son prix passe sous
        ton prix visé, ou quand il baisse du pourcentage choisi depuis son plus haut récent. Les
        prix sont ceux de tarkov.dev, mis à jour toutes les quelques minutes ; rien n&apos;est
        vérifié tant qu&apos;il n&apos;y a pas d&apos;alerte.
      </p>
      <div className="alert-form">
        <div className="alert-search">
          <input
            value={text}
            placeholder="Chercher un objet…"
            onChange={(e) => onSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && results.length > 0) {
                e.stopPropagation()
                setResults([])
              }
            }}
          />
          {results.length > 0 && (
            <ul className="alert-results">
              {results.map((r) => (
                <li key={r.id}>
                  <button onClick={() => pick(r)}>
                    {r.iconLink && <img src={r.iconLink} alt="" />}
                    <span>{r.name}</span>
                    <small className="muted">{r.price ? formatRub(r.price) : '—'}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label>
          Prix visé (₽)
          <input type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
        <label>
          ou baisse de (%)
          <input
            type="number"
            min={1}
            max={99}
            value={drop}
            onChange={(e) => setDrop(e.target.value)}
          />
        </label>
        <button onClick={() => void add()}>Ajouter l&apos;alerte</button>
      </div>
      {error && <Banner>{error}</Banner>}

      {alerts.length === 0 ? (
        <p className="muted">Aucune alerte pour ce mode de jeu.</p>
      ) : (
        <div className="alert-list">
          {alerts.map((a) => (
            <div key={a.id} className={`alert-row ${a.fired ? 'fired' : ''}`}>
              {a.iconLink && <img src={a.iconLink} alt="" />}
              <div className="grow">
                <div>{a.name}</div>
                <div className="muted">
                  {[
                    a.target != null ? `sous ${formatRub(a.target)}` : null,
                    a.dropPercent != null ? `baisse de ${a.dropPercent} %` : null
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <div className="alert-price">
                {a.price ? formatRub(a.price) : '—'}
                {a.fired && <small> déclenchée</small>}
              </div>
              <button
                onClick={() =>
                  window.api
                    .removePriceAlert(mode, a.id)
                    .catch((e: unknown) => setError(`Retrait impossible : ${errorText(e)}`))
                }
              >
                Retirer
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
