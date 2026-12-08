import { ExpandHead } from '../components/ui'
import { useMemo, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import { accessTag, accessText, filterItems, groupItems } from '../../../shared/lootlist'
import type { MapsData } from '../../../shared/types'
import type { MapTarget } from './MapsPage'

/** Objets affichés quand rien n'est cherché : les plus précieux */
const TOP = 40
const MAX_RESULTS = 60

/** Où trouver un objet : cartes et points d'apparition (loot au sol), sans probabilité */
export function ItemsView({
  data,
  onShowOnMap
}: {
  data: MapsData | null
  onShowOnMap: (t: MapTarget) => void
}): React.JSX.Element {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const entries = useMemo(() => groupItems(data?.maps ?? []), [data])
  const needle = search.trim()
  const shown = filterItems(entries, search, { top: TOP, results: MAX_RESULTS })

  return (
    <>
      <div className="topbar">
        <input
          className="input-wide"
          type="search"
          aria-label="Chercher un objet"
          placeholder="Chercher un objet (nom français)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="muted">
          {needle
            ? `${shown.length}${shown.length >= MAX_RESULTS ? '+' : ''} résultat(s)`
            : `Les ${TOP} objets les plus précieux`}
        </span>
      </div>
      {data && shown.length === 0 && <p className="muted">Aucun objet de ce nom au sol.</p>}
      <div className="quest-list">
        {shown.map((e) => (
          <div className="quest" key={e.item.id}>
            <ExpandHead
              open={open === e.item.id}
              onToggle={() => setOpen(open === e.item.id ? null : e.item.id)}
            >
              <span className="arrow">{open === e.item.id ? '▾' : '▸'}</span>
              {e.item.iconLink ? (
                <img className="key-icon" src={e.item.iconLink} alt="" loading="lazy" />
              ) : (
                <span className="key-icon" />
              )}
              <span className="name">
                {e.item.name}
                <span className="tag">
                  {accessTag({ item: e.item, access: e.maps.map((m) => m.access) })}
                </span>
              </span>
              <span className="muted">
                {e.maps.length} carte(s) · {e.spots} point(s)
              </span>
              <span className="col-cost">{e.item.price ? formatRub(e.item.price) : ''}</span>
            </ExpandHead>
            {open === e.item.id && (
              <div className="quest-body">
                {e.item.markedOnly && (
                  <p className="warn">
                    D&apos;après tarkov.dev, cet objet n&apos;apparaît que dans les pièces ouvertes
                    par une clé marquée.
                  </p>
                )}
                {[...e.maps]
                  .sort((a, b) => b.item.spots.length - a.item.spots.length)
                  .map(({ map, item, access }) => (
                    <div key={map.id}>
                      <div className="key-map">
                        <h4>
                          {map.name} · peut apparaître à {item.spots.length} point(s)
                        </h4>
                        <button
                          onClick={() => onShowOnMap({ map: map.normalizedName, loot: item.id })}
                        >
                          Voir les points sur la carte
                        </button>
                      </div>
                      <p className={access.marked > 0 ? 'needs text-warn' : 'needs'}>
                        {accessText(access)}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="muted">
        Points d&apos;apparition du loot au sol (tarkov.dev) : l&apos;objet peut y apparaître, sans
        probabilité connue. « Derrière une clé » est une estimation : le point est proche d&apos;une
        porte à clé, ce qui ne garantit pas qu&apos;il soit dans la pièce. Le contenu des conteneurs
        n&apos;est pas publié.
      </p>
    </>
  )
}
