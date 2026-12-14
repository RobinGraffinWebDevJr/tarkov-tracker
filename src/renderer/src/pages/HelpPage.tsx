import Discovery from '../components/Discovery'
import type { Tab } from '../../../shared/nav'
import guide from '../../../../docs/utilisation.md?raw'
import { parseInline, parseMarkdown } from '../../../shared/markdown'

const blocks = parseMarkdown(guide)
const sections = blocks.flatMap((b, i) =>
  b.kind === 'heading' && b.level === 2 ? [{ i, text: b.text }] : []
)

const inline = (text: string): React.ReactNode =>
  parseInline(text).map((p, i) => {
    if (p.kind === 'bold') return <strong key={i}>{p.text}</strong>
    if (p.kind === 'italic') return <em key={i}>{p.text}</em>
    if (p.kind === 'code') return <code key={i}>{p.text}</code>
    // Les liens vers d'autres fichiers du dépôt n'ont pas de cible dans l'appli
    if (p.kind === 'link')
      return p.href?.startsWith('https://') ? (
        <a key={i} href={p.href} target="_blank" rel="noreferrer">
          {p.text}
        </a>
      ) : (
        p.text
      )
    return p.text
  })

/** Le guide d'utilisation du dépôt, tel quel : une seule source à tenir à jour */
export default function HelpPage({
  onTutorial,
  onGo
}: {
  onTutorial: () => void
  onGo: (tab: Tab) => void
}): React.JSX.Element {
  return (
    <div className="help">
      <div className="topbar">
        <h2>Aide</h2>
        <span className="spacer" />
        <button onClick={onTutorial}>Revoir le tuto</button>
      </div>
      <Discovery onGo={onGo} />
      <nav className="help-toc" aria-label="Sommaire">
        {sections.map((s) => (
          <button
            key={s.i}
            className="link"
            onClick={() =>
              document.getElementById(`help-${s.i}`)?.scrollIntoView({ block: 'start' })
            }
          >
            {s.text}
          </button>
        ))}
      </nav>
      {blocks.map((b, i) => {
        if (b.kind === 'heading') {
          if (b.level === 1) return null
          const H = b.level === 2 ? 'h3' : 'h4'
          return (
            <H key={i} id={`help-${i}`}>
              {inline(b.text)}
            </H>
          )
        }
        if (b.kind === 'paragraph') return <p key={i}>{inline(b.text)}</p>
        if (b.kind === 'code') return <pre key={i}>{b.text}</pre>
        if (b.kind === 'list') {
          const L = b.ordered ? 'ol' : 'ul'
          return (
            <L key={i}>
              {b.items.map((t, j) => (
                <li key={j}>{inline(t)}</li>
              ))}
            </L>
          )
        }
        return (
          <table key={i}>
            <thead>
              <tr>
                {b.head.map((c, j) => (
                  <th key={j}>{inline(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )
      })}
    </div>
  )
}
