import { useState } from 'react'
import { errorText } from '../ipc'
import { localLists } from '../localLists'

/** Copie des données du joueur dans un fichier JSON, à l'endroit qu'il choisit */
export default function DataExport(): React.JSX.Element {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const run = async (): Promise<void> => {
    setBusy(true)
    setMessage(null)
    try {
      const path = await window.api.exportData(localLists())
      if (path) setMessage({ ok: true, text: `Données enregistrées : ${path}` })
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="data-export">
      <button className="link" disabled={busy} onClick={() => void run()}>
        Exporter mes données
      </button>
      {message && (
        <p role="status" className={message.ok ? 'small' : 'warn-text small'}>
          {message.text}
        </p>
      )}
    </div>
  )
}
