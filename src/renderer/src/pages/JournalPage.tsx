import HelpHint from '../components/HelpHint'
import { useGameMode } from '../gameMode'
import { useEffect, useState } from 'react'
import { Seg } from '../components/ui'
import GameLogPanel from '../components/GameLogPanel'
import { avgPing, mapLabel, type LogDataView, type NamedItem } from '../../../shared/logdata'
import type { GameLogStatus } from '../../../shared/types'

type Section = 'raids' | 'issues' | 'rewards' | 'flea'

const SLOT_LABEL: Record<string, string> = {
  FirstPrimaryWeapon: 'Arme',
  SecondPrimaryWeapon: 'Arme 2',
  Holster: 'Pistolet',
  Headwear: 'Casque',
  ArmorVest: 'Armure',
  TacticalVest: 'Gilet',
  Backpack: 'Sac'
}
const EDITION: Record<string, string> = {
  standard: 'Standard',
  left_behind: 'Left Behind',
  prepare_for_escape: 'Prepare for Escape',
  edge_of_darkness: 'Edge of Darkness',
  unheard_edition: 'The Unheard'
}

/** « 2026-12-07 21:14:03.512 » → « 07/12 21:14 » */
const when = (t: string): string => `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 16)}`
const seconds = (a: string, b: string): number =>
  (new Date(b.replace(' ', 'T')).getTime() - new Date(a.replace(' ', 'T')).getTime()) / 1000
const duration = (s: number): string =>
  s >= 60
    ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`
    : `${Math.round(s)} s`
const hours = (s: number): string =>
  s >= 3600
    ? `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}`
    : `${Math.round(s / 60)} min`
const money = (totals: Record<string, number>): string =>
  Object.entries(totals)
    .map(([sym, n]) => `${n.toLocaleString('fr-FR')} ${sym}`)
    .join(' · ') || '—'

function Items({ items }: { items: NamedItem[] }): React.JSX.Element {
  return (
    <div className="chips">
      {items.map((it) => (
        <span className="chip" key={it.tpl}>
          {it.icon && <img src={it.icon} alt="" width={20} height={20} />}
          {it.count > 1 ? `${it.count.toLocaleString('fr-FR')} × ` : ''}
          {it.name}
        </span>
      ))}
    </div>
  )
}

function Sparkline({ values }: { values: number[] }): React.JSX.Element | null {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 160},${28 - ((v - min) / span) * 26}`)
    .join(' ')
  return (
    <svg width={160} height={30} className="spark" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  )
}

/** Ce que les logs du jeu racontent : profil, réseau en direct, raids, problèmes, gains, flea */
export default function JournalPage(): React.JSX.Element {
  const { mode } = useGameMode()
  const [view, setView] = useState<LogDataView | null>(null)
  const [status, setStatus] = useState<GameLogStatus | null>(null)
  const [section, setSection] = useState<Section>('raids')
  /** Carte choisie dans le bilan : seuls ses raids sont listés */
  const [onlyMap, setOnlyMap] = useState<string | null | undefined>(undefined)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let alive = true
    const load = (): void => {
      void window.api.getLogData(mode).then((v) => alive && setView(v))
    }
    load()
    const off = window.api.onLogData((m) => m === mode && load())
    return () => {
      alive = false
      off()
    }
  }, [mode])

  useEffect(() => {
    void window.api.getGameLog().then((r) => setStatus(r.status))
    const off = window.api.onGameLog(setStatus)
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => {
      off()
      clearInterval(t)
    }
  }, [])

  // La carte choisie n'existe plus (autre mode de jeu) : on ne filtre pas
  const shownMap = view?.stats.byMap.some((m) => m.map === onlyMap) ? onlyMap : undefined
  const p = view?.profile
  const scavIn = p?.savageLockTime ? p.savageLockTime * 1000 - now : null
  const live = status?.live
  // Une mesure réelle seulement : un raid sans fichier réseau (raid scav) n'affiche pas « 0 »
  const measured = !!live && live.ping !== null
  const showLive = measured || !!status?.inRaid

  return (
    <>
      <div className="topbar">
        <h2>Journal de jeu</h2>
        <HelpHint id="journal" />
      </div>

      <GameLogPanel />

      <div className="cards">
        <div className="card">
          <div className="label">Niveau</div>
          <div className="value">{p ? p.level : '—'}</div>
          <div className="muted small">
            {p
              ? `lu le ${when(p.at)}`
              : 'lu au prochain raid avec recherche de partie (un raid scav ne l’écrit pas)'}
          </div>
        </div>
        <div className="card">
          <div className="label">Faction · édition</div>
          <div className="value">{p?.side ?? '—'}</div>
          <div className="muted small">
            {p?.edition ? (EDITION[p.edition] ?? p.edition) : ''}
            {p && p.prestige > 0 ? ` · prestige ${p.prestige}` : ''}
          </div>
        </div>
        <div className="card">
          <div className="label">Prochain scav</div>
          <div className="value">
            {scavIn === null ? '—' : scavIn <= 0 ? 'prêt' : duration(scavIn / 1000)}
          </div>
          <div className="muted small">d&apos;après le dernier raid lancé</div>
        </div>
        <div className={`card ${measured ? 'live' : ''}`}>
          <div className="label">Réseau en direct</div>
          <div className="value">{measured ? `${live?.ping} ms` : '—'}</div>
          <div className="muted small">
            {measured
              ? `pertes : ${live?.lose ?? 0}${live?.at ? ` · ${live.at.slice(11, 19)}` : ''}`
              : showLive
                ? 'non mesuré pour ce raid'
                : 'pendant un raid'}
          </div>
        </div>
      </div>

      {view && view.unlockedMaps.length > 0 && (
        <div className="muted small journal-maps">
          Maps débloquées : {view.unlockedMaps.join(', ')}
        </div>
      )}

      <Seg
        className="journal-tabs"
        label="Section du journal"
        value={section}
        onChange={setSection}
        options={[
          ['raids', `Raids (${view?.raids.length ?? 0})`],
          ['issues', `Problèmes (${view?.issues.length ?? 0})`],
          ['rewards', `Gains de quêtes (${view?.rewards.length ?? 0})`],
          ['flea', `Marché aux puces (${view?.sales.length ?? 0})`]
        ]}
      />

      {!view && <div className="muted">Chargement…</div>}
      {view &&
        view.raids.length + view.issues.length + view.rewards.length + view.sales.length === 0 && (
          <div className="muted">
            Rien pour l&apos;instant : active le suivi automatique, puis lance un raid ou clique sur
            « Rattraper l&apos;historique » pour relire les sessions déjà enregistrées.
          </div>
        )}

      {view && section === 'raids' && (
        <div className="journal-list">
          {view.stats.total > 0 && (
            <>
              <div className="muted journal-total">
                {view.stats.total} raid(s) gardé(s)
                {view.stats.seconds > 0 && ` · ${hours(view.stats.seconds)} en jeu`}
              </div>
              <div className="chips" role="group" aria-label="Raids par carte">
                {view.stats.byMap.map((m) => (
                  <button
                    className="chip"
                    key={m.map ?? '?'}
                    aria-pressed={shownMap === m.map}
                    onClick={() => setOnlyMap(shownMap === m.map ? undefined : m.map)}
                    title={
                      m.timed
                        ? `Durée moyenne : ${duration(m.seconds / m.timed)}`
                        : 'Aucune fin de raid lue'
                    }
                  >
                    <b>{mapLabel(m.map)}</b> {m.count}
                    {m.timed > 0 && ` · ${hours(m.seconds)}`}
                  </button>
                ))}
              </div>
            </>
          )}
          {view.raids.map((r, idx) => {
            if (shownMap !== undefined && r.map !== shownMap) return null
            const ping = avgPing(r.net)
            return (
              <div className="journal-row" key={r.start}>
                <div className="journal-main">
                  <b>{mapLabel(r.map)}</b>
                  {r.side && <span className="tag">{r.side === 'scav' ? 'Scav' : 'PMC'}</span>}
                  {r.timeVariant && (
                    <span className="tag">
                      {r.timeVariant === 'PAST' ? 'heure +12 h' : 'heure actuelle'}
                    </span>
                  )}
                  {r.fromTransit && <span className="tag">arrivé par transit</span>}
                  {r.toTransit && <span className="tag">parti par transit</span>}
                  <span className="muted">
                    {when(r.start)}
                    {r.end
                      ? ` · ${duration(seconds(r.start, r.end))}`
                      : idx === 0 && status?.inRaid
                        ? ' · en cours'
                        : ' · fin non lue'}
                  </span>
                </div>
                <div className="muted small">
                  {r.matchingSec !== null && `recherche ${duration(r.matchingSec)} · `}
                  {r.loadSec !== null && `chargement ${duration(r.loadSec)} · `}
                  {ping !== null
                    ? `ping moyen ${ping} ms (max ${r.net.pingMax}) · pertes max ${r.net.loseMax}`
                    : 'pas de mesure réseau'}
                  {r.net.timeouts > 0 && ` · ${r.net.timeouts} coupure(s)`}
                  {r.positionFixes > 0 && ` · ${r.positionFixes} correction(s) de position`}
                </div>
                {r.equipment.length > 0 && (
                  <div className="chips">
                    {r.equipment.map((e) => (
                      <span className="chip" key={e.slot}>
                        {e.icon && <img src={e.icon} alt="" width={20} height={20} />}
                        <span className="muted">{SLOT_LABEL[e.slot] ?? e.slot}</span> {e.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {view && section === 'issues' && (
        <div className="journal-list">
          {view.issues.map((i) => (
            <div className={`journal-row issue-${i.level}`} key={`${i.key}-${i.time}`}>
              <div className="journal-main">
                <span>{i.text}</span>
                {i.count > 1 && <span className="tag">× {i.count}</span>}
              </div>
              <div className="muted small">
                {when(i.time)}
                {i.map ? ` · ${mapLabel(i.map)}` : ''}
              </div>
            </div>
          ))}
        </div>
      )}

      {view && section === 'rewards' && (
        <>
          <div className="muted journal-total">Total reçu : {money(view.totals.rewards)}</div>
          <div className="journal-list">
            {view.rewards.map((r) => (
              <div className="journal-row" key={`${r.questId}-${r.time}`}>
                <div className="journal-main">
                  <b>{r.questName}</b>
                  <span className="muted">{when(r.time)}</span>
                </div>
                <Items items={r.items} />
              </div>
            ))}
          </div>
        </>
      )}

      {view && section === 'flea' && (
        <>
          <div className="journal-total">
            <span className="muted">Total des ventes : {money(view.totals.sales)}</span>
            {view.ratings.length > 0 && (
              <span className="muted">
                {' '}
                · réputation {view.ratings[view.ratings.length - 1].rating.toFixed(2)}{' '}
                <Sparkline values={view.ratings.map((r) => r.rating)} />
              </span>
            )}
          </div>
          <div className="journal-list">
            {view.sales.map((s, i) => (
              <div className="journal-row" key={`${s.time}-${i}`}>
                <div className="journal-main">
                  <b>
                    {s.item
                      ? `${s.item.count > 1 ? `${s.item.count} × ` : ''}${s.item.name}`
                      : 'objet vendu'}
                  </b>
                  <span className="muted">{when(s.time)}</span>
                </div>
                <Items items={s.items} />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
