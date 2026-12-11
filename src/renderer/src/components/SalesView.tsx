import { useCallback, useEffect, useRef, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import { DEFAULT_KEEP_FILTERS } from '../../../shared/keep'
import type { SaleView } from '../../../shared/sales'
import type { GameMode, PriceSearchItem } from '../../../shared/types'
import PriceHistory from './PriceHistory'
import { Banner } from './ui'

/** Mes ventes : ce que je veux vendre et à quel prix ; le marché dit d'attendre ou de vendre */
export default function SalesView({
  mode,
  initial
}: {
  mode: GameMode
  /** Objet choisi depuis la courbe d'une autre vue */
  initial: PriceSearchItem | null
}): React.JSX.Element {
  const [sales, setSales] = useState<SaleView[]>([])
  const [text, setText] = useState(initial?.name ?? '')
  const [results, setResults] = useState<PriceSearchItem[]>([])
  const [item, setItem] = useState<PriceSearchItem | null>(initial)
  const [quantity, setQuantity] = useState('1')
  const [target, setTarget] = useState(initial?.price ? String(initial.price) : '')
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  /** Objets réservés aux quêtes, à la planque ou à l'histoire : à ne pas vendre par erreur */
  const [keep, setKeep] = useState<Map<string, number>>(new Map())
  const seq = useRef(0)

  const reload = useCallback(() => {
    void window.api.listSales(mode).then(setSales)
  }, [mode])
  useEffect(() => {
    reload()
    return window.api.onSalesChanged(reload)
  }, [reload])

  useEffect(() => {
    let alive = true
    window.api
      .getKeepList(mode, DEFAULT_KEEP_FILTERS)
      .then((l) => {
        if (alive) setKeep(new Map(l.flatMap((e) => (e.itemId ? [[e.itemId, e.count]] : []))))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [mode])

  const onSearch = (value: string): void => {
    setText(value)
    setItem(null)
    const n = ++seq.current
    void window.api.searchPriceItems(mode, value).then((r) => n === seq.current && setResults(r))
  }
  const pick = (it: PriceSearchItem): void => {
    setItem(it)
    setText(it.name)
    setResults([])
    if (it.price) setTarget(String(it.price))
  }
  const add = async (): Promise<void> => {
    setError('')
    if (!item) return setError('Choisis un objet dans la liste.')
    const ok = await window.api.addSale(mode, {
      itemId: item.id,
      name: item.name,
      quantity: Number(quantity),
      target: Number(target)
    })
    if (!ok) return setError('Indique une quantité (nombre entier) et un prix positif.')
    setText('')
    setItem(null)
    setQuantity('1')
    setTarget('')
  }

  return (
    <section className="price-alerts">
      <p className="muted">
        Indique ce que tu veux vendre et à quel prix. <b>Attends</b> : le marché est sous ton prix.{' '}
        <b>Vends</b> : il l&apos;a atteint. Une notification te prévient à chaque changement, tant
        que l&apos;appli est ouverte. Clique sur une ligne pour voir la courbe de la semaine.
      </p>
      <div className="alert-form">
        <div className="alert-search">
          <input
            value={text}
            aria-label="Objet à vendre"
            placeholder="Chercher un objet…"
            onChange={(e) => onSearch(e.target.value)}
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
          Quantité
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label>
          Mon prix à l&apos;unité (₽)
          <input type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
        <button onClick={() => void add()}>Ajouter à mes ventes</button>
      </div>
      {error && <Banner>{error}</Banner>}

      {sales.length === 0 ? (
        <p className="muted">Rien à vendre pour ce mode de jeu.</p>
      ) : (
        <div className="alert-list">
          {sales.map((s) => (
            <div key={s.id} className="sale">
              <div className="alert-row">
                {s.iconLink && <img src={s.iconLink} alt="" />}
                <button
                  className="link grow sale-name"
                  aria-expanded={open === s.id}
                  onClick={() => setOpen(open === s.id ? null : s.id)}
                >
                  <span>
                    {s.quantity} × {s.name}
                  </span>
                  <span className="muted">
                    ton prix {formatRub(s.target)} · total {formatRub(s.target * s.quantity)}
                    {keep.has(s.itemId) &&
                      ` · ⚠ aussi dans « À garder » (${keep.get(s.itemId)} nécessaire(s))`}
                  </span>
                </button>
                <div className="alert-price">
                  <small className="muted">marché </small>
                  {formatRub(s.lastPrice)}
                </div>
                {s.state && (
                  <span className={`badge sale-${s.state}`}>
                    {s.state === 'sell' ? 'Vends' : 'Attends'}
                  </span>
                )}
                <button onClick={() => void window.api.removeSale(mode, s.id)}>Retirer</button>
              </div>
              {open === s.id && (
                <PriceHistory
                  mode={mode}
                  itemId={s.itemId}
                  current={s.lastPrice}
                  target={s.target}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
