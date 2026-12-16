import { useCallback, useEffect, useRef, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import { DEFAULT_KEEP_FILTERS } from '../../../shared/keep'
import type { SaleView } from '../../../shared/sales'
import type { GameMode, PriceSearchItem } from '../../../shared/types'
import { errorText } from '../ipc'
import PriceDetail from './PriceDetail'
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
  const detail = sales.find((s) => s.id === open)

  const reload = useCallback(() => {
    window.api
      .listSales(mode)
      .then(setSales)
      .catch((e: unknown) => setError(`Ventes illisibles : ${errorText(e)}`))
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
    if (it.price) setTarget(String(it.price))
  }
  const add = async (): Promise<void> => {
    setError('')
    if (!item) return setError('Choisis un objet dans la liste.')
    let ok: boolean
    try {
      ok = await window.api.addSale(mode, {
        itemId: item.id,
        name: item.name,
        quantity: Number(quantity),
        target: Number(target)
      })
    } catch (e) {
      return setError(`Vente non enregistrée : ${errorText(e)}`)
    }
    if (!ok) return setError('Indique une quantité (nombre entier) et un prix positif.')
    setText('')
    setItem(null)
    setQuantity('1')
    setTarget('')
  }

  return (
    <section className="price-alerts">
      <p className="muted">
        Ajoute ce que tu veux vendre : une notification te prévient quand le marché atteint ton
        prix.
      </p>
      <div className="alert-form">
        <div className="alert-search">
          <input
            value={text}
            aria-label="Objet à vendre"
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
        <div className="sale-list">
          {/* Ce qui est à vendre maintenant passe en tête */}
          {[...sales]
            .sort((a, b) => Number(b.state === 'sell') - Number(a.state === 'sell'))
            .map((s) => (
              <div key={s.id} className={`sale ${s.state ?? ''}`}>
                <button className="sale-main" aria-haspopup="dialog" onClick={() => setOpen(s.id)}>
                  <span className="sale-state">
                    {s.state === 'sell' ? 'Vends' : s.state === 'wait' ? 'Attends' : '…'}
                  </span>
                  {s.iconLink && <img src={s.iconLink} alt="" />}
                  <span className="sale-item">
                    <b>
                      {s.quantity} × {s.name}
                    </b>
                    {keep.has(s.itemId) && (
                      <span className="sale-warn">
                        ⚠ À garder : il t&apos;en faut {keep.get(s.itemId)}
                      </span>
                    )}
                  </span>
                  <span className="sale-figure">
                    <small>Marché</small>
                    <b>{formatRub(s.lastPrice)}</b>
                  </span>
                  <span className="sale-figure minor">
                    <small>Ton prix</small>
                    <span>{formatRub(s.target)}</span>
                  </span>
                </button>
                <button
                  aria-label={`Retirer ${s.name}`}
                  title="Retirer"
                  onClick={() =>
                    window.api
                      .removeSale(mode, s.id)
                      .catch((e: unknown) => setError(`Retrait impossible : ${errorText(e)}`))
                  }
                >
                  ✕
                </button>
              </div>
            ))}
        </div>
      )}
      {detail && (
        <PriceDetail
          mode={mode}
          itemId={detail.itemId}
          name={`${detail.quantity} × ${detail.name}`}
          iconLink={detail.iconLink}
          current={detail.lastPrice}
          sale={detail}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  )
}
