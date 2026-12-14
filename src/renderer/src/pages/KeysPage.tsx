import { ExpandHead, Seg } from '../components/ui'
import { useMemo, useState } from 'react'
import { formatRub } from '../../../shared/compute'
import {
  filterKeys,
  groupKeys,
  type KeyEntry,
  type KeyView as View
} from '../../../shared/lootlist'
import { LOOT_HEIGHT, LOOT_RADIUS, RARITY_LABEL } from '../../../shared/mapkeys'
import type { MapInfo, MapKey, MapsData } from '../../../shared/types'
import { useOwnedKeys } from '../plannedQuests'
import type { MapTarget } from './MapsPage'

/** Clés du jeu : prix au marché, rareté estimée, ce qu'elles ouvrent et le loot possible à proximité */
export function KeysView({
  data,
  onShowOnMap
}: {
  data: MapsData | null
  onShowOnMap: (t: MapTarget) => void
}): React.JSX.Element {
  const [view, setView] = useState<View>('marked')
  const [mapId, setMapId] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [owned, toggleOwned] = useOwnedKeys(data?.mode ?? 'regular')

  const entries = useMemo(() => groupKeys(data?.maps ?? []), [data])
  const shown = filterKeys(entries, { view, mapId, search })

  return (
    <>
      <div className="topbar">
        <Seg
          label="Type de clés"
          value={view}
          onChange={setView}
          options={[
            ['marked', `Clés marquées (${entries.filter((e) => e.key.marked).length})`],
            ['all', `Toutes (${entries.length})`]
          ]}
        />
        <select aria-label="Carte" value={mapId} onChange={(e) => setMapId(e.target.value)}>
          <option value="">Toutes les cartes</option>
          {(data?.maps ?? [])
            .filter((m) => m.keys.length > 0)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>
        <input
          className="input-wide"
          type="search"
          aria-label="Chercher une clé"
          placeholder="Chercher une clé"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {data && shown.length === 0 && <p className="muted">Aucune clé pour ces filtres.</p>}
      <div className="quest-list">
        {shown.map((e) => (
          <KeyRow
            key={e.key.id}
            entry={e}
            only={mapId}
            open={open === e.key.id}
            onToggle={() => setOpen(open === e.key.id ? null : e.key.id)}
            onShowOnMap={onShowOnMap}
            owned={owned.has(e.key.id)}
            onOwned={() => toggleOwned(e.key.id)}
          />
        ))}
      </div>
      <p className="muted">
        Les chances de drop ne sont pas publiées par tarkov.dev : le loot listé est ce qui peut
        apparaître à moins de {LOOT_RADIUS} m (±{LOOT_HEIGHT} m de hauteur) d&apos;une porte, sans
        probabilité ni garantie. La rareté est estimée (une clé marquée est toujours très rare).
      </p>
    </>
  )
}

function KeyRow({
  entry,
  only,
  open,
  onToggle,
  onShowOnMap,
  owned,
  onOwned
}: {
  entry: KeyEntry
  only: string
  open: boolean
  onToggle: () => void
  onShowOnMap: (t: MapTarget) => void
  owned: boolean
  onOwned: () => void
}): React.JSX.Element {
  const k = entry.key
  return (
    <div className="quest">
      <ExpandHead open={open} onToggle={onToggle}>
        <span className="arrow">{open ? '▾' : '▸'}</span>
        {k.iconLink ? (
          <img className="key-icon" src={k.iconLink} alt="" loading="lazy" />
        ) : (
          <span className="key-icon" />
        )}
        <span className="name">
          {k.name}
          <span className="tag">{RARITY_LABEL[k.rarity]}</span>
          {k.marked && <span className="tag">marquée</span>}
          {owned && <span className="tag">je l&apos;ai</span>}
        </span>
        <span className="muted">{entry.maps.map((m) => m.map.name).join(', ')}</span>
        <span className="col-cost">{k.price ? formatRub(k.price) : 'non vendue'}</span>
      </ExpandHead>
      {open && (
        <div className="quest-body">
          <label>
            <input type="checkbox" checked={owned} onChange={onOwned} /> Je l&apos;ai (le tracé du
            raid en tient compte)
          </label>
          <p className="needs">
            <strong>Prix moyen au marché (24 h) :</strong>{' '}
            {k.price ? formatRub(k.price) : 'non vendue au marché'}
            {k.offers !== null && k.price ? ` · ${k.offers} offre(s)` : ''}
            {k.uses !== null && ` · ${k.uses} utilisation(s)`}
          </p>
          {entry.maps
            .filter((m) => !only || m.map.id === only)
            .map(({ map, key }) => (
              <KeyOnMap key={map.id} map={map} k={key} onShowOnMap={onShowOnMap} />
            ))}
        </div>
      )}
    </div>
  )
}

function KeyOnMap({
  map,
  k,
  onShowOnMap
}: {
  map: MapInfo
  k: MapKey
  onShowOnMap: (t: MapTarget) => void
}): React.JSX.Element {
  const doors = k.doors.filter((d) => d.type !== 'container').length
  const containers = k.doors.length - doors
  return (
    <>
      <div className="key-map">
        <h4>
          {map.name} · ouvre{' '}
          {[doors ? `${doors} porte(s)` : '', containers ? `${containers} conteneur(s)` : '']
            .filter(Boolean)
            .join(' et ')}
        </h4>
        <button onClick={() => onShowOnMap({ map: map.normalizedName, key: k.id })}>
          Voir l&apos;emplacement sur la carte
        </button>
      </div>
      {k.loot.items.length === 0 && k.loot.containers.length === 0 ? (
        <p className="muted">Aucun point de loot connu autour.</p>
      ) : (
        <>
          <div className="key-loot">
            {k.loot.items.map((i, n) => (
              <div key={`${i.name}:${n}`} className="key-loot-row">
                <span>{i.name}</span>
                <span className="muted num">{i.spots} point(s)</span>
                <span className="num">{i.price ? formatRub(i.price) : ''}</span>
              </div>
            ))}
          </div>
          {k.loot.containers.length > 0 && (
            <p className="muted">
              Conteneurs proches :{' '}
              {k.loot.containers.map((c) => `${c.count}× ${c.name}`).join(', ')}
            </p>
          )}
        </>
      )}
    </>
  )
}
