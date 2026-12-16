import { errorText } from '../ipc'
import HelpHint from '../components/HelpHint'
import { Banner } from '../components/ui'
import { useEffect, useState } from 'react'
import PriceCard from '../components/PriceCard'
import PriceAlerts from '../components/PriceAlerts'
import { TierLegend } from '../components/TierBadge'
import type { PriceCheckResult, PriceCheckSettings } from '../../../shared/types'

/** Touches simples proposées : les touches F sont rarement prises par le jeu */
const KEYS = ['F7', 'F8', 'F9', 'F10', 'F11', 'Alt+F', 'Alt+Q', 'Ctrl+Space']

export default function PricePage(): React.JSX.Element {
  const [settings, setSettings] = useState<PriceCheckSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [last, setLast] = useState<PriceCheckResult | null>(null)

  useEffect(() => {
    window.api
      .getPriceSettings()
      .then((s) => {
        setSettings(s.settings)
        setError(s.error)
      })
      .catch((e: unknown) => setError(`Réglages illisibles : ${errorText(e)}`))
    window.api
      .getLastPrice()
      .then(setLast)
      .catch((e: unknown) => setError(`Dernière lecture illisible : ${errorText(e)}`))
    return window.api.onPrice(setLast)
  }, [])

  const save = (patch: Partial<PriceCheckSettings>): void =>
    void window.api
      .savePriceSettings(patch)
      .then((s) => {
        setSettings(s.settings)
        setError(s.error)
      })
      .catch((e: unknown) => setError(`Réglage non enregistré : ${errorText(e)}`))

  if (!settings) return error ? <Banner>{error}</Banner> : <p className="muted">Chargement…</p>
  const keys = KEYS.includes(settings.accelerator) ? KEYS : [settings.accelerator, ...KEYS]

  return (
    <>
      <div className="topbar">
        <h2>Prix</h2>
        <HelpHint id="price" />
        <button
          className={settings.mode === 'regular' ? 'active' : ''}
          onClick={() => save({ mode: 'regular' })}
        >
          PvP
        </button>
        <button
          className={settings.mode === 'pve' ? 'active' : ''}
          onClick={() => save({ mode: 'pve' })}
        >
          PvE
        </button>
        <span className="spacer" />
        <button onClick={() => void window.api.openPriceDir()}>
          Ouvrir le dossier des captures
        </button>
      </div>

      <Banner>
        Version de test : la zone lue autour de la souris n&apos;est pas encore recalée sur de
        vraies images du jeu. Chaque pression enregistre la zone lue autour de la souris (les 20
        dernières, jamais l&apos;écran entier) pour la régler.
      </Banner>

      <div className="price-settings">
        <label>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(e) => save({ enabled: e.target.checked })}
          />{' '}
          Raccourci actif
        </label>
        <label>
          Touche{' '}
          <select
            value={settings.accelerator}
            onChange={(e) => save({ accelerator: e.target.value })}
          >
            {keys.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <button onClick={() => void window.api.testPrice()}>Tester maintenant</button>
      </div>
      {error && <Banner>{error}</Banner>}

      <p className="muted">
        En jeu (fenêtré sans bordure) : survole un objet jusqu&apos;à voir son infobulle, puis
        appuie sur <b>{settings.accelerator}</b>. Les prix s&apos;affichent quelques secondes à côté
        de la souris. L&apos;appli ne fait que lire l&apos;écran, rien n&apos;est envoyé au jeu.
      </p>

      <h3>Dernière lecture</h3>
      {last ? (
        <div className="price-last">
          <PriceCard r={last} />
          <TierLegend />
          <div className="muted">
            {last.ms > 0 && `Lu en ${(last.ms / 1000).toFixed(1)} s`}
            {last.pricesAt > 0 &&
              ` · prix du ${new Date(last.pricesAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`}
          </div>
        </div>
      ) : (
        <p className="muted">Aucune pour l&apos;instant.</p>
      )}

      <PriceAlerts mode={settings.mode} />
    </>
  )
}
