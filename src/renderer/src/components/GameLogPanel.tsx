import { useEffect, useState } from 'react'
import { errorText } from '../ipc'
import { mapLabel } from '../../../shared/logdata'
import type { GameLogSettings, GameLogStatus } from '../../../shared/types'

/** Réglage et état du suivi automatique par les logs du jeu (désactivé par défaut) */
export default function GameLogPanel(): React.JSX.Element | null {
  const [settings, setSettings] = useState<GameLogSettings | null>(null)
  const [status, setStatus] = useState<GameLogStatus | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [imported, setImported] = useState<string | null>(null)

  useEffect(() => {
    window.api
      .getGameLog()
      .then((r) => {
        setSettings(r.settings)
        setStatus(r.status)
      })
      .catch((e: unknown) => setImported(`Suivi par les logs illisible : ${errorText(e)}`))
    return window.api.onGameLog(setStatus)
  }, [])

  if (!settings) return null
  const save = (patch: Partial<GameLogSettings>): void =>
    void window.api.saveGameLog(patch).then(setSettings)
  const runImport = (): void => {
    setImported('Lecture de l’historique…')
    window.api
      .importGameLog()
      .then((r) =>
        setImported(
          `${r.sessions} session(s) relue(s), ${r.events} changement(s) de quête appliqué(s).`
        )
      )
      .catch((e: unknown) => setImported(e instanceof Error ? e.message : String(e)))
  }

  return (
    <div className="gamelog">
      <div className="gamelog-head">
        <b>Suivi automatique</b>
        {settings.enabled ? (
          <>
            <span className="gamelog-state on">activé</span>
            <button onClick={() => save({ enabled: false })}>Désactiver</button>
          </>
        ) : (
          <>
            <span className="gamelog-state">désactivé</span>
            {!confirm && <button onClick={() => setConfirm(true)}>Activer…</button>}
          </>
        )}
      </div>

      {confirm && !settings.enabled && (
        <div className="warn confirm">
          L&apos;appli lira les fichiers de logs que Tarkov écrit sur ton disque (quêtes commencées
          et terminées, map chargée). Elle ne touche ni au jeu, ni à sa mémoire, ni à son trafic.
          Battlestate n&apos;a jamais dit clairement si c&apos;est autorisé : des outils connus le
          font depuis des années sans ban connu, mais il n&apos;y a aucune garantie.{' '}
          <button
            onClick={() => {
              setConfirm(false)
              save({ enabled: true })
            }}
          >
            J&apos;ai compris, activer
          </button>{' '}
          <button onClick={() => setConfirm(false)}>Annuler</button>
        </div>
      )}

      {settings.enabled && status && (
        <div className="gamelog-body muted">
          <div>
            Logs : {status.logsPath ?? 'à choisir'}
            {status.folder ? ` · session ${status.folder.replace(/^log_/, '')}` : ''}
            {status.mode ? ` · ${status.mode === 'pve' ? 'PvE' : 'PvP'}` : ''}
            {status.inRaid ? ` · en raid${status.map ? ` (${mapLabel(status.map)})` : ''}` : ''}
          </div>
          {status.lastEvent && <div>Dernier événement : {status.lastEvent}</div>}
          {status.questsUpdated > 0 && <div>{status.questsUpdated} mise(s) à jour de quêtes</div>}
          {status.message && <div className="warn-text">{status.message}</div>}
          <div className="gamelog-actions">
            <button onClick={() => void window.api.pickGameLogDir().then(setSettings)}>
              Choisir le dossier du jeu…
            </button>
            {settings.logsPath && (
              <button onClick={() => save({ logsPath: null })}>Détection automatique</button>
            )}
            <button onClick={runImport}>Rattraper l&apos;historique</button>
            <label>
              <input
                type="checkbox"
                checked={settings.openMap}
                onChange={(e) => save({ openMap: e.target.checked })}
              />{' '}
              ouvrir la carte au lancement d&apos;un raid
            </label>
          </div>
          {imported && <div>{imported}</div>}
        </div>
      )}
    </div>
  )
}
