import { useState } from 'react'
import Modal from './Modal'
import { errorText } from '../ipc'
import { localLists } from '../localLists'
import type { ImportPreview, ModePreview, Snapshot } from '../../../shared/dataimport'

const readList = (key: string): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? (v as string[]) : []
  } catch {
    return []
  }
}

const ROWS: [keyof Snapshot, string][] = [
  ['level', 'Niveau'],
  ['faction', 'Faction'],
  ['questsDone', 'Quêtes terminées'],
  ['questsActive', 'Quêtes en cours'],
  ['stations', 'Zones de planque'],
  ['stationLevels', 'Niveaux de planque cumulés'],
  ['items', 'Objets en stock'],
  ['storySteps', 'Étapes d’histoire'],
  ['raids', 'Raids du journal'],
  ['sales', 'Ventes suivies'],
  ['alerts', 'Alertes de prix']
]

const list = (label: string, names: string[], total = names.length): React.ReactNode =>
  total > 0 && (
    <p className="small">
      <strong>{label}</strong>
      {names.length > 0 && ` : ${names.join(', ')}`}
      {total > names.length && ` (${total} en tout)`}
    </p>
  )

function ModeBlock({
  label,
  m,
  checked,
  onChange
}: {
  label: string
  m: ModePreview
  checked: boolean
  onChange: (on: boolean) => void
}): React.JSX.Element {
  if (!m.present)
    return (
      <section>
        <h3>{label}</h3>
        <p className="muted">Rien pour ce mode dans le fichier : il reste tel quel.</p>
      </section>
    )
  const { diff } = m
  return (
    <section>
      <h3>
        <label>
          <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{' '}
          Importer le {label}
        </label>
      </h3>
      {diff.identical ? (
        <p className="muted">Identique à ce que l’appli a déjà.</p>
      ) : (
        <>
          <h4>Ce qui change</h4>
          {list('Quêtes ajoutées', m.names.gained, diff.quests.gained.length)}
          {list('Quêtes qui ne seront plus terminées', m.names.lost, diff.quests.lost.length)}
          {list('Planque', m.names.stations, diff.stations.length)}
          {diff.items > 0 && <p className="small">Quantités en stock modifiées : {diff.items}</p>}
          {diff.values.map((v) => (
            <p className="small" key={v.label}>
              {v.label} : {v.from} → {v.to}
            </p>
          ))}
          {diff.loses && (
            <p className="warn-text" role="alert">
              Tu as aujourd’hui des choses que ce fichier n’a pas : l’import les remplacera.
            </p>
          )}
        </>
      )}
      <table>
        <thead>
          <tr>
            <th />
            <th>Dans le fichier</th>
            <th>Dans l’appli</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.filter(([key]) => m.file[key] || m.current[key]).map(([key, name]) => (
            <tr key={key}>
              <th scope="row">{name}</th>
              <td>{m.file[key] ?? '—'}</td>
              <td className="muted">{m.current[key] ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {list('Dernières quêtes terminées du fichier', m.sample.done)}
      {list('En cours dans le fichier', m.sample.active)}
      {list('Planque du fichier', m.sample.stations)}
    </section>
  )
}

/** Reprise d'un fichier « Exporter mes données » : aperçu, différences, puis confirmation */
export default function DataImport({
  onApplied
}: {
  /** Appelé une fois l'import écrit, avant le rechargement */
  onApplied?: () => void
}): React.JSX.Element {
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [modes, setModes] = useState({ pvp: false, pve: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [backup, setBackup] = useState<string | null>(null)

  const open = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const p = await window.api.openDataImport(localLists())
      setPreview(p)
      // Coché d'office seulement ce qui change sans rien faire disparaître
      if (p)
        setModes({
          pvp: p.pvp.present && !p.pvp.diff.identical && !p.pvp.diff.loses,
          pve: p.pve.present && !p.pve.diff.identical && !p.pve.diff.loses
        })
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const close = (): void => {
    void window.api.cancelDataImport()
    setPreview(null)
    setError(null)
  }

  const apply = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const r = await window.api.applyDataImport(modes, localLists())
      for (const [key, value] of Object.entries(r.lists)) {
        // Les favoris sont communs aux deux modes : on les réunit, rien n'est retiré
        const next = key === 'marketFavs' ? [...new Set([...readList(key), ...value])] : value
        localStorage.setItem(key, JSON.stringify(next))
      }
      onApplied?.()
      setPreview(null)
      setBackup(r.backupPath)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="data-import">
      <button className="link" disabled={busy} onClick={() => void open()}>
        Importer un fichier exporté
      </button>
      {error && !preview && (
        <p role="alert" className="warn-text small">
          {error}
        </p>
      )}
      {preview && (
        <Modal title="Importer un fichier" onClose={close}>
          <p className="muted">
            {preview.fileName}
            {preview.exportedAt &&
              ` · exporté le ${new Date(preview.exportedAt).toLocaleString('fr-FR')}`}
            {preview.version && ` · version ${preview.version}`}
          </p>
          {preview.ignored.length > 0 && (
            <p className="warn-text">
              Illisible dans le fichier, donc ignoré : {preview.ignored.join(', ')}.
            </p>
          )}
          <div className="import-modes">
            <ModeBlock
              label="PvP"
              m={preview.pvp}
              checked={modes.pvp}
              onChange={(pvp) => setModes((m) => ({ ...m, pvp }))}
            />
            <ModeBlock
              label="PvE"
              m={preview.pve}
              checked={modes.pve}
              onChange={(pve) => setModes((m) => ({ ...m, pve }))}
            />
          </div>
          <p className="muted small">
            Un mode coché est remplacé par le contenu du fichier. Une copie de ta progression
            actuelle est enregistrée avant.
          </p>
          {error && (
            <p role="alert" className="warn-text">
              {error}
            </p>
          )}
          <div className="modal-actions sticky">
            <button onClick={close}>Annuler</button>
            <button
              className="update"
              disabled={busy || (!modes.pvp && !modes.pve)}
              onClick={() => void apply()}
            >
              Remplacer par le fichier
            </button>
          </div>
        </Modal>
      )}
      {backup && (
        <Modal title="Import terminé" onClose={() => location.reload()}>
          <p>Ta progression d’avant est enregistrée ici :</p>
          <p className="muted small">{backup}</p>
          <p>Pour annuler, importe ce fichier.</p>
          <div className="modal-actions">
            <button className="update" onClick={() => location.reload()}>
              Recharger l’appli
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
