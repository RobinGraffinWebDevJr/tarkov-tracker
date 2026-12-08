import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Quand cette valeur change (autre onglet), la page est réessayée */
  resetKey?: string
}

/**
 * Une exception de rendu dans une page ne doit pas blanchir toute l'application : on affiche le
 * message et la navigation reste utilisable.
 */
export default class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Erreur de rendu :', error, info.componentStack)
  }

  componentDidUpdate(prev: Props): void {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="warn" role="alert">
        <strong>Cette page a rencontré une erreur.</strong>
        <div className="muted">{error.message.slice(0, 300)}</div>
        <button onClick={() => this.setState({ error: null })}>Recharger la page</button>
      </div>
    )
  }
}
