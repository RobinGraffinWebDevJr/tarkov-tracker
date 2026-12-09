import { useCallback, useEffect, useState } from 'react'
import { useRefreshed, errorText } from '../ipc'
import { isUnseen, markSeen, useSeenBuild } from '../changelogSeen'
import {
  CHANGELOG_LICENSE,
  CHANGELOG_URL,
  dateFr,
  OFFICIAL_NEWS_FR,
  emptyChangelog,
  type ChangeItem,
  type ChangelogData
} from '../../../shared/changelog'

function Items({ items }: { items: ChangeItem[] }): React.JSX.Element {
  return (
    <ul className="changelog-items">
      {items.map((it, i) => (
        <li key={`${i}-${it.title}`}>
          <strong>{it.title}</strong>
          {it.text && <span className="muted"> — {it.text}</span>}
        </li>
      ))}
    </ul>
  )
}

/** Changelog du jeu (wiki) : gros ajouts d'abord, correctifs repliés. Texte en anglais, source du wiki. */
export default function ChangelogPage(): React.JSX.Element {
  const [data, setData] = useState<ChangelogData | null>(null)
  const [loading, setLoading] = useState(false)
  const seen = useSeenBuild()

  const refresh = useCallback(async (force: boolean) => {
    setLoading(true)
    try {
      setData(await window.api.getChangelog(force))
    } catch (e) {
      setData((d) => (d ? { ...d, error: errorText(e) } : emptyChangelog(errorText(e))))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh(false)
  }, [refresh])
  useRefreshed('changelog', 'regular', setData, () => window.api.getChangelog(false))

  const entries = data?.entries ?? []
  const unseenCount = entries.filter((e) => isUnseen(e.build, seen)).length

  return (
    <>
      <div className="topbar">
        <h2>Nouveautés du jeu</h2>
        <span className="muted">
          {data?.latestBuild ? `Dernier build : ${data.latestBuild}` : 'Aucune donnée'}
          {data?.fetchedAt
            ? ` — vérifié le ${new Date(data.fetchedAt).toLocaleString('fr-FR')}${data.fromCache ? ' (cache)' : ''}`
            : ''}
        </span>
        <span className="spacer" />
        {unseenCount > 0 && (
          <button onClick={() => markSeen(data?.latestBuild ?? null)}>Tout marquer comme lu</button>
        )}
        <button onClick={() => void refresh(true)} disabled={loading}>
          {loading ? 'Chargement…' : 'Actualiser'}
        </button>
      </div>

      <p className="muted">
        Texte en anglais (wiki).{' '}
        <a href={OFFICIAL_NEWS_FR} target="_blank" rel="noreferrer">
          Notes de patch officielles en français
        </a>
      </p>

      {data?.error && (
        <div className="warn">
          Wiki injoignable{entries.length > 0 ? ', affichage des dernières données en cache' : ''}.{' '}
          <span className="muted">{data.error.slice(0, 160)}</span>
        </div>
      )}

      {entries.length === 0 && !data?.error && <p className="muted">Chargement…</p>}

      {entries.map((e) => {
        const big = e.changes.filter((c) => c.highlight)
        const rest = e.changes.filter((c) => !c.highlight)
        const fresh = isUnseen(e.build, seen)
        return (
          <section className="card changelog-entry" key={`${e.build}-${e.date}`}>
            <h3>
              {e.build} <span className="muted">— {dateFr(e.iso) ?? e.date}</span>
              {fresh && <span className="badge new">nouveau</span>}
            </h3>
            {big.length > 0 && (
              <>
                <h4>Gros ajouts</h4>
                <Items items={big} />
              </>
            )}
            {rest.length > 0 && (
              <details open={big.length === 0}>
                <summary>Autres changements ({rest.length})</summary>
                <Items items={rest} />
              </details>
            )}
            {e.fixes.length > 0 && (
              <details>
                <summary>Correctifs ({e.fixes.length})</summary>
                <Items items={e.fixes} />
              </details>
            )}
            {e.other.length > 0 && (
              <details open={big.length + rest.length + e.fixes.length === 0}>
                <summary>Divers ({e.other.length})</summary>
                <Items items={e.other} />
              </details>
            )}
          </section>
        )
      })}

      <p className="muted">
        Source :{' '}
        <a href={CHANGELOG_URL} target="_blank" rel="noreferrer">
          wiki Escape from Tarkov, page Changelog
        </a>{' '}
        ({CHANGELOG_LICENSE}). Texte en anglais, repris tel quel : les notes officielles en français
        sont{' '}
        <a href={OFFICIAL_NEWS_FR} target="_blank" rel="noreferrer">
          sur le site du jeu
        </a>
        .
      </p>
    </>
  )
}
