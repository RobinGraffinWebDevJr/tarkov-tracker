import { sharedMaps } from '../shared'
import { emptyMaps, errorText, useRefreshed } from '../ipc'
import { useEffect, useMemo, useState } from 'react'
import {
  CHAPTERS,
  chapterProgress,
  checkUpTo,
  condMet,
  emptyStoryProgress,
  ENDING_LABEL,
  ENDINGS,
  pathSteps,
  PLACES,
  reachableEndings,
  setChoice,
  STORY_SOURCE,
  toggleStep,
  type Ending,
  type StoryBlock,
  type StoryChapter,
  type StoryOption,
  type StoryProgress,
  type StoryStep
} from '../../../shared/story/index.ts'
import type { GameMode, MapsData } from '../../../shared/types'
import type { MapTarget } from './MapsPage'

type ChoiceBlock = Extract<StoryBlock, { kind: 'choice' }>

/** Maps sans extracts dans les données (donc absentes de la liste des maps) */
const MAP_FALLBACK: Record<string, string> = {
  'the-lab': 'Le labo',
  'the-labyrinth': 'Le labyrinthe',
  icebreaker: 'Brise-glace',
  terminal: 'Terminal'
}

const STATUS_LABEL = { todo: 'À faire', started: 'En cours', done: 'Terminé' } as const

const ticket = CHAPTERS.find((c) => c.id === 'ticket')!

export default function StoryPage({
  onShowOnMap
}: {
  onShowOnMap: (target: MapTarget) => void
}): React.JSX.Element {
  const [mode, setMode] = useState<GameMode>(
    () => (localStorage.getItem('gameMode') as GameMode | null) ?? 'regular'
  )
  const [maps, setMaps] = useState<MapsData | null>(null)
  const [progress, setProgress] = useState<StoryProgress>(emptyStoryProgress())
  /** Mode dont la progression est chargée : tant qu'il diffère de mode, aucune sauvegarde */
  const [loadedFor, setLoadedFor] = useState<GameMode | null>(null)
  const [chapterId, setChapterId] = useState(() => localStorage.getItem('storyChapter') ?? 'ticket')
  /** Choix en attente de confirmation */
  const [pending, setPending] = useState<{ choice: string; option: string | null } | null>(null)

  useEffect(() => {
    localStorage.setItem('gameMode', mode)
    let alive = true
    sharedMaps(mode)
      .then((d) => alive && setMaps(d))
      .catch((e) => alive && setMaps(emptyMaps(mode, errorText(e))))
    void window.api.loadStoryProgress(mode).then((p) => {
      if (!alive) return
      setProgress(p)
      setLoadedFor(mode)
    })
    return () => {
      alive = false
    }
  }, [mode])
  useRefreshed('maps', mode, setMaps, () => sharedMaps(mode))

  const ready = loadedFor === mode
  const update = (fn: (p: StoryProgress) => StoryProgress): void => {
    if (!ready) return
    const next = fn(progress)
    setProgress(next)
    window.api.saveStoryProgress(mode, next).catch(() => undefined) // l'échec est signalé par la bannière
  }

  const selectChapter = (id: string): void => {
    localStorage.setItem('storyChapter', id)
    setChapterId(id)
    setPending(null)
  }

  const mapInfo = useMemo(
    () => new Map((maps?.maps ?? []).map((m) => [m.normalizedName, m])),
    [maps]
  )
  const mapName = (n: string): string => mapInfo.get(n)?.name ?? MAP_FALLBACK[n] ?? n
  const hasCarte = (n: string | undefined): boolean => !!n && !!mapInfo.get(n)?.view

  const stats = CHAPTERS.map((c) => ({ chapter: c, ...chapterProgress(c, progress) }))
  const totalDone = stats.reduce((n, s) => n + s.done, 0)
  const total = stats.reduce((n, s) => n + s.total, 0)
  const chaptersDone = stats.filter((s) => s.status === 'done').length
  const current =
    stats.find((s) => s.status === 'started' && s.next) ?? stats.find((s) => s.status === 'todo')
  const endings = reachableEndings(ticket, progress.choices)
  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? ticket
  const stat = stats.find((s) => s.chapter.id === chapter.id)!

  const ctx: Ctx = {
    progress,
    pending,
    mapName,
    hasCarte,
    setPending,
    toggle: (id, on) => update((p) => toggleStep(p, id, on)),
    upTo: (id) => update((p) => checkUpTo(chapter, p, id)),
    choose: (choice, option) => {
      update((p) => setChoice(p, choice, option))
      setPending(null)
    },
    showOnMap: (s) => s.map && onShowOnMap({ map: s.map, story: s.id })
  }

  return (
    <>
      <div className="topbar">
        <h2>Histoire</h2>
        <div className="seg">
          <button className={mode === 'regular' ? 'active' : ''} onClick={() => setMode('regular')}>
            PvP
          </button>
          <button className={mode === 'pve' ? 'active' : ''} onClick={() => setMode('pve')}>
            PvE
          </button>
        </div>
        <span className="muted">
          Coche ce que tu as fait en jeu : tout reste modifiable à tout moment.
        </span>
      </div>

      <div className="cards">
        <div className="card">
          <div className="label">Progression de l&apos;histoire</div>
          <div className="value">{total ? Math.round((totalDone / total) * 100) : 0} %</div>
          <Bar done={totalDone} total={total} />
          <div className="muted small">
            {totalDone} / {total} étapes · {chaptersDone} / {CHAPTERS.length} chapitres
          </div>
        </div>
        <div className="card">
          <div className="label">Fins encore possibles</div>
          <div className="endings-line">
            {(['savior', 'debtor', 'survivor', 'fallen'] as Ending[]).map((e) => (
              <span key={e} className={`ending ${e} ${endings.includes(e) ? '' : 'closed'}`}>
                {ENDING_LABEL[e]}
              </span>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="label">Prochaine étape</div>
          {current?.next ? (
            <button className="link next" onClick={() => selectChapter(current.chapter.id)}>
              {current.chapter.name} : {current.next.text}
            </button>
          ) : current ? (
            <button className="link next" onClick={() => selectChapter(current.chapter.id)}>
              {current.chapter.name} : un choix à faire
            </button>
          ) : (
            <div className="value">Terminé</div>
          )}
        </div>
      </div>

      <div className="story-layout">
        <nav className="chapters">
          {stats.map((s) => (
            <button
              key={s.chapter.id}
              className={`chapter ${s.status} ${s.chapter.id === chapter.id ? 'current' : ''}`}
              onClick={() => selectChapter(s.chapter.id)}
            >
              <span className="chapter-name">
                <span className="muted">{s.chapter.order}.</span> {s.chapter.name}
              </span>
              <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status]}</span>
              <Bar done={s.done} total={s.total} />
              <span className="muted small">
                {s.done} / {s.total}
                {s.pending ? ` · ${s.pending} choix à faire` : ''}
              </span>
            </button>
          ))}
        </nav>

        <article className="chapter-detail">
          <header>
            <h3>
              {chapter.name}
              {chapter.nameEn !== chapter.name && (
                <span className="muted"> ({chapter.nameEn})</span>
              )}
            </h3>
            <p>{chapter.summary}</p>
            <p className="muted small">
              <strong>Pour le débloquer :</strong> {chapter.start}
            </p>
            <p className="muted small">
              <strong>Maps :</strong> {chapter.maps.map(mapName).join(', ')}
            </p>
            {chapter.rewards && (
              <p className="small">
                <strong>Récompenses :</strong> {chapter.rewards.join(' · ')}
              </p>
            )}
            <div className="quest-links">
              <span className={`pill ${stat.status}`}>{STATUS_LABEL[stat.status]}</span>
              <span className="muted small">
                {stat.done} / {stat.total} étapes obligatoires
                {stat.pending ? ` · ${stat.pending} choix à faire` : ''}
              </span>
              <span className="spacer" />
              <button
                onClick={() =>
                  update((p) => {
                    let n = p
                    for (const s of pathSteps(chapter, p.choices))
                      if (!s.optional) n = toggleStep(n, s.id, true)
                    return n
                  })
                }
              >
                Tout cocher
              </button>
              <button
                onClick={() =>
                  update((p) => {
                    let n = p
                    for (const s of pathSteps(chapter, p.choices)) n = toggleStep(n, s.id, false)
                    return n
                  })
                }
              >
                Tout décocher
              </button>
              <a className="muted small" href={chapter.wiki} target="_blank" rel="noreferrer">
                Wiki ↗
              </a>
            </div>
          </header>

          {chapter.id === 'ticket' && <EndingsTree ctx={ctx} />}

          <Blocks blocks={chapter.blocks} ctx={ctx} />

          {chapter.id === 'ticket' && <EndingsDetail endings={endings} />}

          <p className="muted small source">{STORY_SOURCE}</p>
        </article>
      </div>
    </>
  )
}

interface Ctx {
  progress: StoryProgress
  pending: { choice: string; option: string | null } | null
  mapName: (n: string) => string
  hasCarte: (n: string | undefined) => boolean
  setPending: (p: { choice: string; option: string | null } | null) => void
  toggle: (id: string, on: boolean) => void
  upTo: (id: string) => void
  choose: (choice: string, option: string | null) => void
  showOnMap: (s: StoryStep) => void
}

function Bar({ done, total }: { done: number; total: number }): React.JSX.Element {
  return (
    <span className="bar">
      <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </span>
  )
}

function Blocks({ blocks, ctx }: { blocks: StoryBlock[]; ctx: Ctx }): React.JSX.Element {
  return (
    <>
      {blocks.map((b) => {
        if (b.kind === 'steps')
          return <StepsBlock key={b.id} title={b.title} steps={b.steps} ctx={ctx} />
        if (b.kind === 'choice') return <Choice key={b.id} block={b} ctx={ctx} />
        const on = condMet(b.when, ctx.progress.choices)
        return on ? (
          <div key={b.id} className="when on">
            <div className="when-title">↳ {b.title}</div>
            <Blocks blocks={b.blocks} ctx={ctx} />
          </div>
        ) : (
          <details key={b.id} className="when off">
            <summary>
              {b.title} <span className="muted">· ne s&apos;applique pas à ton parcours</span>
            </summary>
            <Blocks blocks={b.blocks} ctx={ctx} />
          </details>
        )
      })}
    </>
  )
}

function StepsBlock({
  title,
  steps,
  ctx
}: {
  title?: string
  steps: StoryStep[]
  ctx: Ctx
}): React.JSX.Element {
  const done = new Set(ctx.progress.done)
  const req = steps.filter((s) => !s.optional)
  const n = req.filter((s) => done.has(s.id)).length
  return (
    <section className="steps">
      {title && (
        <h4>
          {title}
          {req.length > 0 && (
            <span className="muted small">
              {' '}
              {n} / {req.length}
            </span>
          )}
        </h4>
      )}
      <ul>
        {steps.map((s) => (
          <StepRow key={s.id} step={s} done={done.has(s.id)} ctx={ctx} />
        ))}
      </ul>
    </section>
  )
}

function StepRow({
  step: s,
  done,
  ctx
}: {
  step: StoryStep
  done: boolean
  ctx: Ctx
}): React.JSX.Element {
  const place = s.place ? PLACES[s.place as keyof typeof PLACES] : undefined
  const pin = ctx.progress.pins[s.id]
  return (
    <li className={`step ${done ? 'done' : ''} ${s.optional ? 'optional' : ''}`}>
      <input type="checkbox" checked={done} onChange={(e) => ctx.toggle(s.id, e.target.checked)} />
      <div className="grow">
        <div>
          <span className="step-text" onClick={() => ctx.toggle(s.id, !done)}>
            {s.text}
          </span>
          {s.optional && <span className="muted"> (facultatif)</span>}
        </div>
        <div className="step-meta">
          {s.npc && <span className="badge trader">{s.npc}</span>}
          {s.map && <span className="badge map">{ctx.mapName(s.map)}</span>}
          {s.wait && <span className="badge wait">Attente : {s.wait}</span>}
        </div>
        {s.where && <div className="small where">📍 {s.where}</div>}
        {s.items && s.items.length > 0 && (
          <div className="small">
            <strong>Objets :</strong> {s.items.join(' · ')}
          </div>
        )}
        {s.rewards && s.rewards.length > 0 && (
          <div className="small reward">Récompense : {s.rewards.join(' · ')}</div>
        )}
        {s.tip && <div className="small muted">💡 {s.tip}</div>}
      </div>
      <div className="step-actions">
        {ctx.hasCarte(s.map) && (
          <button
            onClick={() => ctx.showOnMap(s)}
            title={
              place
                ? `${place.label} (${place.precision === 'exact' ? 'position exacte' : 'secteur'})`
                : pin
                  ? 'Ton épingle'
                  : 'Pas de position connue : tu peux poser ta propre épingle'
            }
          >
            {place || pin ? 'Voir sur la carte' : 'Carte'}
          </button>
        )}
        {!done && (
          <button
            className="link"
            onClick={() => ctx.upTo(s.id)}
            title="Coche aussi les étapes d'avant"
          >
            Cocher jusqu&apos;ici
          </button>
        )}
      </div>
    </li>
  )
}

function Choice({ block: b, ctx }: { block: ChoiceBlock; ctx: Ctx }): React.JSX.Element {
  const picked = ctx.progress.choices[b.id]
  const pickedOpt = b.options.find((o) => o.id === picked)
  const pend = ctx.pending?.choice === b.id ? ctx.pending : null
  const ask = (option: string | null): void => {
    // Un résultat (délai tenu, quêtes du BTR) se corrige sans confirmation
    if (b.outcome) ctx.choose(b.id, option)
    else ctx.setPending({ choice: b.id, option })
  }
  return (
    <section className={`choice ${b.outcome ? 'outcome' : ''}`} id={`choice-${b.id}`}>
      <div className="choice-head">
        <strong>
          {b.outcome ? '⚖' : '⑂'} {b.question}
        </strong>
        {b.irreversible && <span className="badge fir">Définitif dans le jeu</span>}
        {picked && (
          <button className="link" onClick={() => ask(null)}>
            Effacer le choix
          </button>
        )}
      </div>
      {b.note && <p className="muted small">{b.note}</p>}
      {pend && (
        <div className="warn confirm">
          {pend.option === null
            ? 'Effacer ce choix ? Les étapes cochées restent cochées.'
            : b.irreversible
              ? 'Ce choix est définitif dans le jeu : enregistre-le seulement si tu l’as fait. Tu pourras le corriger ici si tu t’es trompé.'
              : 'Enregistrer ce choix ?'}{' '}
          <button className="active" onClick={() => ctx.choose(b.id, pend.option)}>
            Confirmer
          </button>{' '}
          <button onClick={() => ctx.setPending(null)}>Annuler</button>
        </div>
      )}
      <div className="options" style={{ gridTemplateColumns: `repeat(${b.options.length}, 1fr)` }}>
        {b.options.map((o) => (
          <OptionCard
            key={o.id}
            option={o}
            state={!picked ? 'open' : o.id === picked ? 'picked' : 'dim'}
            pending={pend?.option === o.id}
            onPick={() => ask(o.id)}
            ctx={ctx}
          />
        ))}
      </div>
      {pickedOpt && pickedOpt.blocks.length > 0 && (
        <div className={`branch ${pickedOpt.ending ?? ''}`}>
          <Blocks blocks={pickedOpt.blocks} ctx={ctx} />
        </div>
      )}
    </section>
  )
}

function OptionCard({
  option: o,
  state,
  pending,
  onPick,
  ctx
}: {
  option: StoryOption
  state: 'open' | 'picked' | 'dim'
  pending: boolean
  onPick: () => void
  ctx: Ctx
}): React.JSX.Element {
  const n = countSteps(o.blocks, ctx.progress)
  return (
    <div className={`option ${state} ${pending ? 'pending' : ''}`}>
      <div className="option-head">
        <strong>{o.label}</strong>
        {o.ending && <span className={`ending ${o.ending}`}>{ENDING_LABEL[o.ending]}</span>}
      </div>
      {o.consequences.length > 0 && (
        <ul className="small">
          {o.consequences.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      {o.rewards && <div className="small reward">{o.rewards.join(' · ')}</div>}
      <div className="option-foot">
        {n.total > 0 && (
          <span className="muted small">
            {n.done} / {n.total} étapes
          </span>
        )}
        <span className="spacer" />
        {state === 'picked' ? (
          <span className="picked-tag">Choisi ✓</span>
        ) : (
          <button onClick={onPick}>{state === 'dim' ? 'Changer pour celui-ci' : 'Choisir'}</button>
        )}
      </div>
      {state !== 'picked' && o.blocks.length > 0 && (
        <details className="preview">
          <summary className="small">Voir la suite de cette branche</summary>
          <div className="preview-body">
            <Blocks blocks={o.blocks} ctx={ctx} />
          </div>
        </details>
      )}
    </div>
  )
}

/** Étapes obligatoires d'une branche, choix suivants compris s'ils sont faits */
function countSteps(blocks: StoryBlock[], p: StoryProgress): { done: number; total: number } {
  const fake: StoryChapter = { ...ticket, blocks }
  const steps = pathSteps(fake, p.choices).filter((s) => !s.optional)
  const done = new Set(p.done)
  return { done: steps.filter((s) => done.has(s.id)).length, total: steps.length }
}

/** L'arbre des fins du Ticket, façon organigramme : choix → options → fins */
function EndingsTree({ ctx }: { ctx: Ctx }): React.JSX.Element {
  const choices = ctx.progress.choices
  const caseState = choices['fs.case']
  return (
    <section className="etree-wrap">
      <h4>Arbre des fins</h4>
      <p className="muted small">
        Mallette blindée (Tombé du ciel) :{' '}
        <strong>
          {caseState === 'give'
            ? 'remise à Prapor'
            : caseState === 'keep'
              ? 'gardée'
              : 'pas encore décidé'}
        </strong>{' '}
        · elle change les étapes et le prix des fins, pas les fins possibles. Clique un nœud pour
        aller au choix.
      </p>
      <div className="etree">
        <ul>
          {ticket.blocks
            .filter((b): b is ChoiceBlock => b.kind === 'choice')
            .map((b) => (
              <TreeChoice key={b.id} block={b} choices={choices} reachable />
            ))}
        </ul>
      </div>
    </section>
  )
}

function TreeChoice({
  block: b,
  choices,
  reachable
}: {
  block: ChoiceBlock
  choices: Record<string, string>
  reachable: boolean
}): React.JSX.Element {
  const picked = choices[b.id]
  return (
    <li>
      <button
        className={`node q ${reachable ? '' : 'closed'}`}
        onClick={() =>
          document.getElementById(`choice-${b.id}`)?.scrollIntoView({ behavior: 'smooth' })
        }
      >
        {b.question}
      </button>
      <ul>
        {b.options.map((o) => {
          const on = reachable && (!picked || picked === o.id)
          const next = o.blocks.filter((x): x is ChoiceBlock => x.kind === 'choice' && !x.outcome)
          return (
            <li key={o.id}>
              <span className={`node opt ${picked === o.id ? 'picked' : ''} ${on ? '' : 'closed'}`}>
                {o.label}
              </span>
              {(next.length > 0 || o.ending) && (
                <ul>
                  {next.map((n) => (
                    <TreeChoice key={n.id} block={n} choices={choices} reachable={on} />
                  ))}
                  {next.length === 0 && o.ending && (
                    <li>
                      <span className={`node ending ${o.ending} ${on ? '' : 'closed'}`}>
                        Fin {ENDING_LABEL[o.ending]}
                      </span>
                    </li>
                  )}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </li>
  )
}

function EndingsDetail({ endings }: { endings: Ending[] }): React.JSX.Element {
  return (
    <section className="steps">
      <h4>Les 4 fins : accès au Terminal et récompenses</h4>
      <div className="options" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
        {(Object.keys(ENDINGS) as Ending[]).map((e) => (
          <div key={e} className={`option ${endings.includes(e) ? 'open' : 'dim'}`}>
            <div className="option-head">
              <span className={`ending ${e}`}>{ENDING_LABEL[e]}</span>
            </div>
            <p className="small">{ENDINGS[e].text}</p>
            <div className="small">
              <strong>Accès :</strong> {ENDINGS[e].access}
            </div>
            <div className="small muted">{ENDINGS[e].retry}</div>
            <div className="small reward">{ENDINGS[e].rewards.join(' · ')}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
