import { markAllSeen, resetSeen, useSeenHints } from '../hints'
import { HINTS } from '../../../shared/hints'
import type { Tab } from '../../../shared/nav'

/** Suivi de la découverte : ce qu'il reste à voir, avec un accès direct à chaque écran */
export default function Discovery({ onGo }: { onGo: (tab: Tab) => void }): React.JSX.Element {
  const seen = useSeenHints()
  return (
    <section className="discovery">
      <h3>
        Découverte du tracker : {seen.length} / {HINTS.length}
      </h3>
      <progress value={seen.length} max={HINTS.length} aria-label="Fonctions découvertes" />
      <p className="muted">
        Chaque « ? » en surbrillance explique une fonction. Clique sur un nom pour y aller.
      </p>
      <ul>
        {HINTS.map((h) => (
          <li key={h.id} className={seen.includes(h.id) ? 'seen' : ''}>
            <span aria-hidden>{seen.includes(h.id) ? '✓' : '○'}</span>{' '}
            <button className="link" onClick={() => onGo(h.tab)}>
              {h.title}
            </button>
            <span className="sr-only">{seen.includes(h.id) ? ' : vu' : ' : à découvrir'}</span>
          </li>
        ))}
      </ul>
      <button onClick={resetSeen} disabled={seen.length === 0}>
        Remettre les « ? » en surbrillance
      </button>{' '}
      <button onClick={markAllSeen} disabled={seen.length === HINTS.length}>
        Tout marquer comme vu
      </button>
    </section>
  )
}
