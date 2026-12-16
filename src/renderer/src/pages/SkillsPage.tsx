import HelpHint from '../components/HelpHint'
import { useMemo, useState } from 'react'
import { Seg } from '../components/ui'
import StaticDataNotice from '../components/StaticDataNotice'
import {
  LEVELING_SPEED,
  MASTERY_CATEGORIES,
  SKILL_CATEGORIES,
  type SkillCategory
} from '../../../shared/skills'
import { ELITE_LEVEL, pointsBetween, searchSkills } from '../../../shared/skillcalc'

type Section = 'skills' | 'mastery' | 'leveling'

const fold = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Compétences (liens vers le wiki), maîtrise d'armes et calculs de points */
export default function SkillsPage(): React.JSX.Element {
  const [section, setSection] = useState<Section>('skills')
  return (
    <div className="skills">
      <div className="toolbar">
        <h2>Compétences</h2>
        <HelpHint id="skills" />
        <Seg
          label="Section"
          value={section}
          onChange={setSection}
          options={[
            ['skills', 'Compétences'],
            ['mastery', "Maîtrise d'armes"],
            ['leveling', 'Progression']
          ]}
        />
      </div>
      <StaticDataNotice ids={['skills']} />
      {section === 'skills' && <SkillList />}
      {section === 'mastery' && <Mastery />}
      {section === 'leveling' && <Leveling />}
      <p className="muted">
        Noms officiels et seuils chiffrés (maîtrise, points par niveau). Pour les effets de chaque
        compétence, ouvre sa page du wiki.
      </p>
    </div>
  )
}

function SkillList(): React.JSX.Element {
  const [text, setText] = useState('')
  const [category, setCategory] = useState<SkillCategory | 'all'>('all')
  const shown = useMemo(() => searchSkills(text, category), [text, category])
  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          value={text}
          placeholder="Chercher une compétence…"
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
            <ul className="skill-rules">
              {list.map((s) => (
                <li key={s.id}>
                  <strong>{s.name}</strong>{' '}
                  <a href={s.wiki} target="_blank" rel="noreferrer">
                    Voir sur le wiki ↗
                  </a>
                </li>
              ))}
            </ul>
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
        <p className="muted">Rythme de progression selon les points déjà gagnés dans le raid.</p>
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
    </>
  )
}
