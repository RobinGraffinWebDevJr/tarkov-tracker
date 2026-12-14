import { useState } from 'react'
import { useGameMode } from '../gameMode'
import { errorText } from '../ipc'
import type { TrackerImportResult } from '../../../shared/trackerimport'

const summary = (r: TrackerImportResult): string =>
  `Import ${r.mode === 'pve' ? 'PvE' : 'PvP'} terminé : ${r.questsAdded} quête(s) cochée(s), ${r.stationsRaised} zone(s) de planque montée(s), niveau ${r.level}, ${r.faction}.`

/** Reprise de la progression déjà tenue sur TarkovTracker.org, avec le jeton d'API du joueur */
export default function TrackerImport(): React.JSX.Element {
  const { setMode } = useGameMode()
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const run = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      const r = await window.api.importFromTracker(token)
      setToken('')
      setMode(r.mode)
      setMessage({ ok: true, text: summary(r) })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="tracker-import">
      <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        Importer depuis TarkovTracker.org
      </button>
      {open && (
        <form onSubmit={(e) => void run(e)}>
          <p className="muted small">
            Sur tarkovtracker.org, crée un jeton d&apos;API (réglages) avec la lecture de la
            progression, puis colle-le ici. Il sert une fois et n&apos;est pas gardé. Rien de ce qui
            est déjà coché ici n&apos;est décoché.
          </p>
          <input
            type="password"
            aria-label="Jeton d'API TarkovTracker.org"
            placeholder="PVP_… ou PVE_…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button type="submit" disabled={busy || !token.trim()}>
            {busy ? 'Import…' : 'Importer'}
          </button>
          {message && (
            <p role="status" className={message.ok ? 'small' : 'warn-text small'}>
              {message.text}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
