import HelpHint from '../components/HelpHint'
import { useGameMode } from '../gameMode'
import { sharedMaps, sharedQuests } from '../shared'
import { emptyMaps, emptyQuests, errorText, useRefreshed } from '../ipc'
import { useEffect, useMemo, useState } from 'react'
import { planRaids, type PlannerMap, type PlanTask } from '../../../shared/planner'
import { questStatus } from '../../../shared/quests'
import {
  emptyQuestProgress,
  type GameMode,
  type MapsData,
  type QuestProgress,
  type QuestsData
} from '../../../shared/types'
import { fold, loadPlanned } from '../plannedQuests'

/** Quêtes à faire regroupées par quête, dans l'ordre où elles apparaissent */
function byQuest(tasks: PlanTask[]): { id: string; name: string; texts: string[] }[] {
  const out = new Map<string, { id: string; name: string; texts: string[] }>()
  for (const t of tasks) {
    const e = out.get(t.quest.id) ?? { id: t.quest.id, name: t.quest.name, texts: [] }
    e.texts.push(t.objective.text)
    out.set(t.quest.id, e)
  }
  return [...out.values()]
}

/** Parcours : les quêtes choisies regroupées en raids, enchaînés par les transits */
export default function PlannerPage({
  onOpenMap
}: {
  /** map ; nextTransit = transit qui mène à la map suivante du raid (pour finir le tracé dessus) */
  onOpenMap: (
    map: string,
    nextTransit?: string,
    tasks?: { id: string; questId: string; quest: string; text: string }[]
  ) => void
}): React.JSX.Element {
  const { mode } = useGameMode()
  const [maps, setMaps] = useState<MapsData | null>(null)
  const [quests, setQuests] = useState<QuestsData | null>(null)
  const [progress, setProgress] = useState<QuestProgress>(emptyQuestProgress())
  /** Quêtes prévues, gardées par mode de jeu */
  const [plannedAll, setPlannedAll] = useState<Record<GameMode, string[]>>(() => ({
    regular: loadPlanned('regular'),
    pve: loadPlanned('pve')
  }))
  const planned = plannedAll[mode]
  const [search, setSearch] = useState('')

  useEffect(() => {
    let alive = true
    sharedMaps(mode)
      .then((d) => alive && setMaps(d))
      .catch((e) => alive && setMaps(emptyMaps(mode, errorText(e))))
    sharedQuests(mode)
      .then((d) => alive && setQuests(d))
      .catch((e) => alive && setQuests(emptyQuests(mode, errorText(e))))
    void window.api.loadQuestProgress(mode).then((p) => alive && setProgress(p))
    return () => {
      alive = false
    }
  }, [mode])
  // Niveau ou faction changés dans la barre latérale (ou lus dans les logs)
  useEffect(
    () =>
      window.api.onQuestProgressChanged((m) => {
        if (m === mode) void window.api.loadQuestProgress(mode).then(setProgress)
      }),
    [mode]
  )
  useRefreshed('maps', mode, setMaps, () => sharedMaps(mode))
  useRefreshed('quests', mode, setQuests, () => sharedQuests(mode))

  const all = useMemo(() => quests?.quests ?? [], [quests])
  const done = useMemo(() => new Set(progress.done), [progress.done])
  const chosen = useMemo(() => {
    const ids = new Set([...progress.active, ...planned])
    return all.filter((q) => ids.has(q.id) && !done.has(q.id))
  }, [all, progress.active, planned, done])

  const plannerMaps = useMemo<PlannerMap[]>(() => {
    const list = maps?.maps ?? []
    const byName = new Map(list.map((m) => [m.name, m.id]))
    return list.map((m) => ({
      id: m.id,
      name: m.name,
      transits: m.transits.flatMap((t) => {
        const toId = t.target ? byName.get(t.target) : undefined
        return toId && toId !== m.id ? [{ toId, name: t.name }] : []
      })
    }))
  }, [maps])
  const normalizedName = (id: string): string =>
    maps?.maps.find((m) => m.id === id)?.normalizedName ?? ''

  const plan = useMemo(() => planRaids(chosen, plannerMaps), [chosen, plannerMaps])

  const savePlanned = (ids: string[]): void => {
    localStorage.setItem(`plannedQuests-${mode}`, JSON.stringify(ids))
    setPlannedAll((all) => ({ ...all, [mode]: ids }))
  }
  const addable = all.filter(
    (q) => !done.has(q.id) && !chosen.some((c) => c.id === q.id) && q.objectives.length > 0
  )
  const pickByName = (value: string): void => {
    setSearch(value)
    // Le nom anglais d'une quête traduite par l'appli est accepté aussi (wiki, vidéos)
    const q = addable.find(
      (x) => fold(x.name) === fold(value) || fold(x.nameEn ?? '') === fold(value)
    )
    if (q) {
      savePlanned([...planned, q.id])
      setSearch('')
    }
  }
  const status = (id: string): string | null => {
    const q = all.find((x) => x.id === id)
    return q ? questStatus(q, progress, done, new Set(progress.active)) : null
  }

  return (
    <div className="planner">
      <div className="toolbar">
        <h2>Parcours</h2>
        <HelpHint id="planner" />
      </div>
      <p className="muted">
        Les quêtes « en cours » et celles que tu as prévues sont regroupées en raids : les maps
        reliées par un transit s&apos;enchaînent dans le même raid.
      </p>

      <div className="planner-quests">
        {chosen.length === 0 && (
          <span className="muted">
            Aucune quête choisie : passe des quêtes « en cours » dans l&apos;onglet Quêtes ou
            ajoute-en ici.
          </span>
        )}
        {chosen.map((q) => (
          <span key={q.id} className="chip">
            {q.name}
            {planned.includes(q.id) && !progress.active.includes(q.id) && (
              <button
                className="quest-remove"
                title="Retirer du parcours"
                onClick={() => savePlanned(planned.filter((id) => id !== q.id))}
              >
                ×
              </button>
            )}
          </span>
        ))}
        <input
          list="planner-addable"
          value={search}
          placeholder="Ajouter une quête…"
          onChange={(e) => pickByName(e.target.value)}
        />
        <datalist id="planner-addable">
          {addable.slice(0, 400).map((q) => (
            <option key={q.id} value={q.name} />
          ))}
        </datalist>
      </div>

      {chosen.length > 0 && (
        <p className="planner-summary">
          <strong>
            {plan.raids.length} raid{plan.raids.length > 1 ? 's' : ''}
          </strong>
          {plan.naiveRaids > plan.raids.length && (
            <span className="muted"> au lieu de {plan.naiveRaids} sans enchaîner les maps</span>
          )}{' '}
          · {plan.questCount} quête{plan.questCount > 1 ? 's' : ''} · {plan.objectiveCount} objectif
          {plan.objectiveCount > 1 ? 's' : ''}
        </p>
      )}

      {plan.raids.map((raid, i) => (
        <section key={i} className="raid-card">
          <h3>
            Raid {i + 1} · {raid.legs.map((l) => l.mapName).join(' → ')}
          </h3>
          {raid.legs.map((leg, li) => (
            <div key={leg.mapId} className="raid-leg">
              <div className="raid-leg-head">
                <strong>{leg.mapName}</strong>
                {leg.via && <span className="muted"> · arrivée par « {leg.via} »</span>}
                <span className="spacer" />
                <button
                  onClick={() =>
                    onOpenMap(
                      normalizedName(leg.mapId),
                      raid.legs[li + 1]?.via,
                      leg.tasks.map((t) => ({
                        id: t.objective.id,
                        questId: t.quest.id,
                        quest: t.quest.name,
                        text: t.objective.text
                      }))
                    )
                  }
                >
                  Voir la carte
                </button>
              </div>
              {leg.needs.length > 0 && (
                <div className="needs">
                  {leg.needs.map((n) => (
                    <div key={n}>À prévoir : {n}</div>
                  ))}
                </div>
              )}
              {byQuest(leg.tasks).map((q) => (
                <div key={q.id} className="raid-quest">
                  <span className="raid-quest-name">{q.name}</span>
                  {status(q.id) === 'locked' && (
                    <span className="muted"> (verrouillée : prérequis manquants)</span>
                  )}
                  <ul>
                    {q.texts.map((t, k) => (
                      <li key={k}>{t}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}

      {plan.anywhere.length > 0 && (
        <section className="raid-card">
          <h3>Dans n&apos;importe quel raid</h3>
          {byQuest(plan.anywhere).map((q) => (
            <div key={q.id} className="raid-quest">
              <span className="raid-quest-name">{q.name}</span>
              <ul>
                {q.texts.map((t, k) => (
                  <li key={k}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
