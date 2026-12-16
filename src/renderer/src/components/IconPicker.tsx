import { useEffect, useState } from 'react'
import type { BossIcon } from '../../../shared/bossicons'

const SIZE = 256

/** Portrait recadré en carré arrondi, bord doré, fond sombre : PNG en data URL */
async function compose(dataUrl: string): Promise<string> {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const c = document.createElement('canvas')
  c.width = SIZE
  c.height = SIZE
  const g = c.getContext('2d')!
  const r = 52
  const path = new Path2D()
  path.roundRect(6, 6, SIZE - 12, SIZE - 12, r)
  g.save()
  g.clip(path)
  g.fillStyle = '#14161a'
  g.fillRect(0, 0, SIZE, SIZE)
  // Recadrage « cover » vers le haut : le visage est en haut du portrait
  const s = Math.max(SIZE / img.width, SIZE / img.height)
  const w = img.width * s
  const h = img.height * s
  g.drawImage(img, (SIZE - w) / 2, 0, w, h)
  g.restore()
  g.lineWidth = 12
  g.strokeStyle = '#c8a64b'
  g.stroke(path)
  return c.toDataURL('image/png')
}

/** Choix de l'icône de l'appli (fenêtre, barre des tâches) parmi les portraits des boss */
export default function IconPicker(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [bosses, setBosses] = useState<BossIcon[] | null>(null)
  const [current, setCurrent] = useState<{ id: string; name: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api
      .getAppIcon()
      .then(setCurrent)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  useEffect(() => {
    if (!open || bosses) return
    window.api
      .getBossIcons()
      .then(setBosses)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [open, bosses])

  const pick = async (b: BossIcon | null): Promise<void> => {
    setBusy(b?.id ?? 'default')
    setError(null)
    try {
      if (!b) await window.api.setAppIcon(null, null, null)
      else
        await window.api.setAppIcon(
          b.id,
          b.name,
          await compose(await window.api.getBossPortrait(b.portrait))
        )
      setCurrent(b ? { id: b.id, name: b.name } : null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="icon-picker">
      <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        Icône : {current ? current.name : 'par défaut'}
      </button>
      {open && (
        <div className="icon-grid">
          <button
            className={`icon-choice ${current === null ? 'active' : ''}`}
            onClick={() => void pick(null)}
            disabled={busy !== null}
            title="Icône par défaut"
          >
            <span className="icon-default" aria-hidden>
              ◎
            </span>
            <span>Par défaut</span>
          </button>
          {bosses?.map((b) => (
            <button
              key={b.id}
              className={`icon-choice ${current?.id === b.id ? 'active' : ''}`}
              onClick={() => void pick(b)}
              disabled={busy !== null}
              title={b.name}
            >
              <img src={b.portrait} alt="" width={44} height={44} />
              <span>{busy === b.id ? '…' : b.name}</span>
            </button>
          ))}
          {!bosses && !error && <div className="muted small">Chargement des boss…</div>}
          {error && <div className="warn-text small">{error}</div>}
          <div className="muted small icon-note">
            Fenêtre et barre des tâches ; l&apos;icône du fichier .exe ne change pas. Portraits :
            tarkov.dev.
          </div>
        </div>
      )}
    </div>
  )
}
