import { useEffect, useState } from 'react'
import { errorText } from '../ipc'
import { REPO_URL, issueNumber, newIssueUrl, type IssueState } from '../../../shared/feedback'

const KEY = 'followedIssues'
const LABEL = { open: 'en cours', solved: 'résolu', closed: 'fermé sans suite' } as const

interface Followed extends IssueState {
  /** État déjà montré au joueur : un changement allume le repère « nouveau » */
  seen: IssueState['state']
}

const read = (): Followed[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

const system = (): string =>
  navigator.userAgent.includes('Windows')
    ? 'Windows'
    : navigator.userAgent.includes('Mac')
      ? 'macOS'
      : 'Linux'

/** Liens GitHub et suivi des signalements du joueur, pour savoir quand ils sont résolus */
export default function Feedback({ version }: { version: string }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [list, setList] = useState<Followed[]>(read)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const save = (next: Followed[]): void => {
    localStorage.setItem(KEY, JSON.stringify(next))
    setList(next)
  }

  // Au lancement : les signalements encore ouverts sont relus une fois
  useEffect(() => {
    void Promise.all(
      read().map((f) =>
        f.state === 'open'
          ? window.api
              .getIssue(f.number)
              .then((s) => ({ ...s, seen: f.seen }))
              .catch(() => f)
          : f
      )
    ).then((next) => {
      // Un signalement ajouté ou retiré pendant la lecture est respecté
      const fresh = new Map(next.map((f) => [f.number, f]))
      save(read().map((f) => fresh.get(f.number) ?? f))
    })
  }, [])

  const news = list.filter((f) => f.state !== f.seen)

  const toggle = (): void => {
    if (open) save(list.map((f) => ({ ...f, seen: f.state })))
    setOpen(!open)
  }

  const follow = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const n = issueNumber(text)
    if (!n) return setError('Donne le numéro du signalement (ex. 12) ou son adresse.')
    try {
      const s = await window.api.getIssue(n)
      save([...read().filter((f) => f.number !== n), { ...s, seen: s.state }])
      setText('')
      setError(null)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="feedback">
      {news.map((f) => (
        <p key={f.number} className="small" role="status">
          Ton signalement #{f.number} est {LABEL[f.state]}.
        </p>
      ))}
      <div className="feedback-links">
        <a href={newIssueUrl(version, system())} target="_blank" rel="noreferrer">
          Signaler un bug
        </a>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          Code source
        </a>
      </div>
      <button className="link" aria-expanded={open} onClick={toggle}>
        Mes signalements{news.length > 0 && <span className="badge new">nouveau</span>}
      </button>
      {open && (
        <div>
          {list.map((f) => (
            <p key={f.number} className="small">
              <a href={`${REPO_URL}/issues/${f.number}`} target="_blank" rel="noreferrer">
                #{f.number}
              </a>{' '}
              {f.title} : <strong>{LABEL[f.state]}</strong>{' '}
              <button
                className="link"
                onClick={() => save(list.filter((x) => x.number !== f.number))}
              >
                retirer
              </button>
            </p>
          ))}
          <form onSubmit={(e) => void follow(e)}>
            <input
              aria-label="Numéro du signalement à suivre"
              placeholder="Numéro (ex. 12)"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" disabled={!text.trim()}>
              Suivre
            </button>
          </form>
          {error && <p className="warn-text small">{error}</p>}
        </div>
      )}
    </div>
  )
}
