import HelpHint from '../components/HelpHint'
import { Seg } from '../components/ui'
import { useGameMode } from '../gameMode'
import { sharedMaps } from '../shared'
import { emptyMaps, errorText, useRefreshed } from '../ipc'
import { useEffect, useState } from 'react'
import type { MapsData } from '../../../shared/types'
import { ItemsView } from './ItemsView'
import { KeysView } from './KeysPage'
import type { MapTarget } from './MapsPage'

type View = 'items' | 'keys'

/** Loot : où trouver un objet, et les clés (portes ouvertes, loot proche) */
export default function LootPage({
  onShowOnMap
}: {
  onShowOnMap: (t: MapTarget) => void
}): React.JSX.Element {
  const { mode } = useGameMode()
  const [loaded, setData] = useState<MapsData | null>(null)
  // Les données d'un autre mode ne s'affichent pas pendant le chargement du nouveau
  const data = loaded?.mode === mode ? loaded : null
  const [view, setView] = useState<View>(() =>
    localStorage.getItem('lootView') === 'keys' ? 'keys' : 'items'
  )

  useEffect(() => {
    // Une réponse tardive de l'ancien mode est ignorée
    let alive = true
    sharedMaps(mode)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setData(emptyMaps(mode, errorText(e))))
    return () => {
      alive = false
    }
  }, [mode])
  useRefreshed('maps', mode, setData, () => sharedMaps(mode))

  return (
    <>
      <div className="topbar">
        <h2>Loot</h2>
        <HelpHint id="loot" />
        <Seg
          label="Vue"
          value={view}
          onChange={(v) => {
            setView(v)
            localStorage.setItem('lootView', v)
          }}
          options={[
            ['items', 'Où trouver un objet'],
            ['keys', 'Clés']
          ]}
        />
      </div>
      {data?.error && <p className="warn">{data.error}</p>}
      {view === 'items' ? (
        <ItemsView data={data} onShowOnMap={onShowOnMap} />
      ) : (
        <KeysView data={data} onShowOnMap={onShowOnMap} />
      )}
    </>
  )
}
