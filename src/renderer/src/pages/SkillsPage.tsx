import { useMemo, useState } from 'react'
import {
  HIDEOUT_MODIFIERS,
  LEVELING_SPEED,
  MASTERY_CATEGORIES,
  MASTERY_RULES,
  SKILL_CATEGORIES,
  SKILL_RULES,
  type SkillCategory
} from '../../../shared/skills'
import { ELITE_LEVEL, pointsBetween, searchSkills } from '../../../shared/skillcalc'

type Section = 'skills' | 'mastery' | 'leveling'

const fold = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Compétences, maîtrise d'armes et règles de progression expliquées */
export default function SkillsPage(): React.JSX.Element {
  const [section, setSection] = useState<Section>('skills')
  return (
    <div className="skills">
      <div className="toolbar">
        <h2>Compétences</h2>
        <div className="seg">
          <button
            className={section === 'skills' ? 'active' : ''}
            onClick={() => setSection('skills')}
          >
            Compétences
          </button>
          <button
            className={section === 'mastery' ? 'active' : ''}
            onClick={() => setSection('mastery')}
          >
            Maîtrise d&apos;armes
          </button>
          <button
            className={section === 'leveling' ? 'active' : ''}
            onClick={() => setSection('leveling')}
          >
            Progression
          </button>
        </div>
      </div>
      {section === 'skills' && <SkillList />}
      {section === 'mastery' && <Mastery />}
      {section === 'leveling' && <Leveling />}
      <p className="muted">
        Données du wiki Escape from Tarkov, traduites. Les chiffres peuvent changer avec les mises à
        jour du jeu.
      </p>
    </div>
  )
}

function SkillList(): React.JSX.Element {
  const [text, setText] = useState('')
  const [category, setCategory] = useState<SkillCategory | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const shown = useMemo(() => searchSkills(text, category), [text, category])
  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          value={text}
          placeholder="Chercher une compétence ou un effet…"
          onChange={(e) => setText(e.target.value)}
        />
        <select
          aria-label="Catégorie de compétences"
          value={category}
          onChange={(e) => setCategory(e.target.value as SkillCategory | 'all')}
        >
          <option value="all">Toutes les catégories</option>
          {SKILL_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="muted">{shown.length} compétence(s)</span>
      </div>
      {shown.length === 0 && <p className="muted">Aucune compétence ne correspond.</p>}
      {SKILL_CATEGORIES.map((c) => {
        const list = shown.filter((s) => s.category === c.id)
        if (!list.length) return null
        return (
          <section key={c.id}>
            <h3>
              {c.name} <small className="muted">{c.text}</small>
            </h3>
            {list.map((s) => (
              <div key={s.id} className={`skill-card ${open === s.id ? 'open' : ''}`}>
                <button className="skill-head" onClick={() => setOpen(open === s.id ? null : s.id)}>
                  <strong>{s.name}</strong>
                  <span className="muted">{s.summary}</span>
                </button>
                {open === s.id && (
                  <div className="skill-body">
                    {s.effects.length > 0 && (
                      <>
                        <h4>Effets</h4>
                        <ul>
                          {s.effects.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {s.elite.length > 0 && (
                      <>
                        <h4>Niveau Élite (51)</h4>
                        <ul>
                          {s.elite.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    <h4>Comment la monter</h4>
                    {s.raise.length === 0 ? (
                      <p className="muted">Pas de détail connu.</p>
                    ) : (
                      <ul>
                        {s.raise.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    )}
                    {s.quests.length > 0 && (
                      <p className="muted">
                        Quêtes qui donnent des points (noms du wiki, en anglais) :{' '}
                        {s.quests.join(', ')}.
                      </p>
                    )}
                    <a href={s.wiki} target="_blank" rel="noreferrer">
                      Page du wiki
                    </a>
                  </div>
                )}
              </div>
            ))}
          </section>
        )
      })}
    </>
  )
}

function Mastery(): React.JSX.Element {
  const [text, setText] = useState('')
  const q = fold(text.trim())
  return (
    <>
      <ul className="skill-rules">
        {MASTERY_RULES.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <div className="toolbar">
        <input
          type="search"
          value={text}
          placeholder="Chercher une arme (AK-74, MP5…)"
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {MASTERY_CATEGORIES.map((c) => {
        const weapons = c.weapons.filter((w) => !q || fold(w.name).includes(q))
        if (!weapons.length) return null
        return (
          <section key={c.id}>
            <h3>{c.name}</h3>
            <table className="mastery-table">
              <thead>
                <tr>
                  <th>Arme</th>
                  <th>EXP niveau 2</th>
                  <th>EXP niveau 3</th>
                </tr>
              </thead>
              <tbody>
                {weapons.map((w) => (
                  <tr key={w.name}>
                    <td>{w.name}</td>
                    <td>{w.level2}</td>
                    <td>{w.level3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}
    </>
  )
}

function Leveling(): React.JSX.Element {
  const [from, setFrom] = useState(0)
  const [to, setTo] = useState(ELITE_LEVEL)
  return (
    <>
      <ul className="skill-rules">
        {SKILL_RULES.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <section>
        <h3>Calculateur de points</h3>
        <div className="toolbar">
          <label>
            Niveau actuel
            <input
              type="number"
              min={0}
              max={ELITE_LEVEL}
              value={from}
              onChange={(e) => setFrom(Number(e.target.value))}
            />
          </label>
          <label>
            Niveau visé
            <input
              type="number"
              min={0}
              max={ELITE_LEVEL}
              value={to}
              onChange={(e) => setTo(Number(e.target.value))}
            />
          </label>
          <strong>{pointsBetween(from, to).toLocaleString('fr-FR')} points à gagner</strong>
        </div>
      </section>
      <section>
        <h3>Vitesse de progression dans un raid</h3>
        <p className="muted">
          Chaque compétence progresse plus lentement à mesure que tu y gagnes des points dans le
          même raid. Le rythme revient à 100 % après 200 secondes sans point.
        </p>
        <table className="mastery-table">
          <tbody>
            {LEVELING_SPEED.map((l) => (
              <tr key={l.after}>
                <td>{l.after}</td>
                <td>{l.percent} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h3>Planque</h3>
        <ul className="skill-rules">
          {HIDEOUT_MODIFIERS.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
