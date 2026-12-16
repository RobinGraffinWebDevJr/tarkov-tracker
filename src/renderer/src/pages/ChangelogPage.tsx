import HelpHint from '../components/HelpHint'
import { useCallback, useEffect, useState } from 'react'
import { applyTranslations, FREE_MONTHLY_CHARS, type DeeplStatus } from '../../../shared/deepl'
import { Seg } from '../components/ui'
import { useRefreshed, errorText } from '../ipc'
import { isUnseen, markSeen, useSeenBuild } from '../changelogSeen'
import { emptyTrackerLog, RELEASES_URL, type TrackerLogData } from '../../../shared/trackerlog'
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
function GameChangelog(): React.JSX.Element {
  const [data, setData] = useState<ChangelogData | null>(null)
  const [loading, setLoading] = useState(false)
  const seen = useSeenBuild()
  const [deepl, setDeepl] = useState<DeeplStatus | null>(null)
  const [fr, setFr] = useState<Record<string, string>>({})
  const [frError, setFrError] = useState<string | null>(null)
  const [translating, setTranslating] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [showFr, setShowFr] = useState(() => localStorage.getItem('changelogFr') !== '0')

  const translate = useCallback(async () => {
    setTranslating(true)
    try {
      const r = await window.api.translateChangelog()
      setFr(r.translations)
      setFrError(r.error ?? null)
      if (r.usage) setDeepl((d) => (d ? { ...d, usage: r.usage } : d))
    } catch (e) {
      setFrError(errorText(e))
    } finally {
      setTranslating(false)
    }
  }, [])

  useEffect(() => {
    window.api
      .getDeeplStatus()
      .then(setDeepl)
      .catch((e: unknown) => setFrError(errorText(e)))
  }, [])
  // Une clé est enregistrée : on traduit ce qui est affiché (le cache disque évite de payer deux fois)
  const fetchedAt = data?.fetchedAt
  useEffect(() => {
    if (deepl?.hasKey && showFr && fetchedAt) void translate()
  }, [deepl?.hasKey, showFr, fetchedAt, translate])

  const saveKey = async (): Promise<void> => {
    try {
      setDeepl(await window.api.setDeeplKey(keyInput))
      setKeyInput('')
      setFrError(null)
    } catch (e) {
      setFrError(errorText(e))
    }
  }
  const removeKey = async (): Promise<void> => {
    try {
      await window.api.clearDeeplKey()
      setFr({})
      setFrError(null)
      setDeepl(await window.api.getDeeplStatus())
    } catch (e) {
      setFrError(errorText(e))
    }
  }
  const changeFr = (v: boolean): void => {
    setShowFr(v)
    localStorage.setItem('changelogFr', v ? '1' : '0')
  }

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

  const original = data?.entries ?? []
  const entries = showFr && Object.keys(fr).length > 0 ? applyTranslations(original, fr) : original
  const unseenCount = entries.filter((e) => isUnseen(e.build, seen)).length

  return (
    <>
      <div className="topbar">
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
        {showFr && Object.keys(fr).length > 0
          ? 'Traduit par DeepL à partir du wiki.'
          : 'Texte en anglais (wiki).'}{' '}
        <a href={OFFICIAL_NEWS_FR} target="_blank" rel="noreferrer">
          Notes de patch officielles en français
        </a>
      </p>

      <div className="deepl-panel">
        {deepl?.hasKey ? (
          <>
            <Seg
              label="Langue"
              value={showFr ? 'fr' : 'en'}
              onChange={(v) => changeFr(v === 'fr')}
              options={[
                ['fr', 'Français (DeepL)'],
                ['en', 'Original']
              ]}
            />
            <span className="muted">
              {translating
                ? 'Traduction…'
                : deepl.usage
                  ? `Quota DeepL : ${deepl.usage.used.toLocaleString('fr-FR')} / ${(deepl.usage.limit || FREE_MONTHLY_CHARS).toLocaleString('fr-FR')} caractères ce mois-ci`
                  : ''}
            </span>
            <button onClick={() => void removeKey()}>Retirer la clé</button>
          </>
        ) : (
          <details>
            <summary>Traduire en français avec DeepL</summary>
            <p className="muted">
              Colle ta clé d’API DeepL (compte gratuit : 500 000 caractères par mois, largement
              assez pour le changelog). Seul le texte public du changelog est envoyé, une seule fois
              par texte, et jamais si le quota restant est insuffisant. La clé reste sur cet
              ordinateur
              {deepl?.plainStorage
                ? ' (stockée en clair : le chiffrement du système est indisponible)'
                : ' (chiffrée)'}
              .
            </p>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Clé DeepL (xxxxxxxx-…:fx)"
              aria-label="Clé d’API DeepL"
              autoComplete="off"
              spellCheck={false}
            />{' '}
            <button onClick={() => void saveKey()} disabled={keyInput.trim() === ''}>
              Enregistrer
            </button>
          </details>
        )}
        {(frError || deepl?.error) && <div className="warn">{frError ?? deepl?.error}</div>}
      </div>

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

/** Historique des versions du tracker (Releases GitHub), en français ; la version installée est repérée. */
function TrackerChangelog(): React.JSX.Element {
  const [data, setData] = useState<TrackerLogData | null>(null)
  const [loading, setLoading] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)
  const [latest, setLatest] = useState<string | null>(null)

  const refresh = useCallback(async (force: boolean) => {
    setLoading(true)
    try {
      setData(await window.api.getTrackerLog(force))
    } catch (e) {
      setData((d) => (d ? { ...d, error: errorText(e) } : emptyTrackerLog(errorText(e))))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh(false)
    window.api
      .getUpdateState()
      .then((u) => {
        setCurrent(u.version)
        setLatest(u.latest ?? null)
      })
      .catch(() => undefined) // version non affichée : la liste des versions reste utilisable
  }, [refresh])
  useRefreshed('trackerlog', 'regular', setData, () => window.api.getTrackerLog(false))

  const releases = data?.releases ?? []
  return (
    <>
      <div className="topbar">
        <span className="muted">
          {current ? `Version installée : ${current}` : ''}
          {latest && current && latest !== current ? ` — ${latest} disponible` : ''}
          {data?.fetchedAt
            ? ` — vérifié le ${new Date(data.fetchedAt).toLocaleString('fr-FR')}${data.fromCache ? ' (cache)' : ''}`
            : ''}
        </span>
        <span className="spacer" />
        <button onClick={() => void refresh(true)} disabled={loading}>
          {loading ? 'Chargement…' : 'Actualiser'}
        </button>
      </div>

      {data?.error && (
        <div className="warn">
          GitHub injoignable
          {releases.length > 0 ? ', affichage des dernières données en cache' : ''}.{' '}
          <span className="muted">{data.error.slice(0, 160)}</span>
        </div>
      )}
      {releases.length === 0 && !data?.error && <p className="muted">Chargement…</p>}

      {releases.map((r) => (
        <section className="card changelog-entry" key={r.tag}>
          <h3>
            {r.tag}
            {r.date && <span className="muted"> — {dateFr(r.date) ?? r.date}</span>}
            {r.version === current && <span className="badge new">installée</span>}
          </h3>
          {r.items.length > 0 ? (
            <ul className="changelog-items">
              {r.items.map((it, i) => (
                <li key={`${i}-${it.text}`}>{it.text}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">Pas de notes détaillées pour cette version.</p>
          )}
          <a className="muted" href={r.url} target="_blank" rel="noreferrer">
            Voir la version sur GitHub
          </a>
        </section>
      ))}

      <p className="muted">
        Source :{' '}
        <a href={RELEASES_URL} target="_blank" rel="noreferrer">
          versions publiées du tracker sur GitHub
        </a>
        .
      </p>
    </>
  )
}

type Section = 'tracker' | 'game'

/** Nouveautés : celles du tracker (en français) et celles du jeu (wiki, en anglais). */
export default function ChangelogPage(): React.JSX.Element {
  const [section, setSection] = useState<Section>('tracker')
  return (
    <>
      <div className="topbar">
        <h2>Nouveautés</h2>
        <HelpHint id="changelog" />
        <Seg
          label="Source"
          value={section}
          onChange={setSection}
          options={[
            ['tracker', 'Du tracker'],
            ['game', 'Du jeu']
          ]}
        />
      </div>
      {section === 'tracker' ? <TrackerChangelog /> : <GameChangelog />}
    </>
  )
}
