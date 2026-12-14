import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markSeen, useSeenHints } from '../hints'
import { HINTS } from '../../../shared/hints'

const WIDTH = 300

/** Le « ? » d'un écran ou d'une fonction : en surbrillance tant qu'il n'a pas été ouvert */
export default function HelpHint({ id }: { id: string }): React.JSX.Element | null {
  const hint = HINTS.find((h) => h.id === id)
  const fresh = !useSeenHints().includes(id)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const bubble = useRef<HTMLDivElement>(null)

  // Page quittée (elle reste montée) : la bulle se ferme avec elle
  useEffect(() => () => setAt(null), [])

  useEffect(() => {
    if (!at) return
    const close = (): void => setAt(null)
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      close()
      button.current?.focus()
    }
    const onDown = (e: PointerEvent): void => {
      const t = e.target as Node
      if (!bubble.current?.contains(t) && !button.current?.contains(t)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown, true)
    window.addEventListener('resize', close)
    document.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('resize', close)
      document.removeEventListener('scroll', close, true)
    }
  }, [at])

  if (!hint) return null
  const toggle = (): void => {
    if (at) return setAt(null)
    const r = button.current!.getBoundingClientRect()
    setAt({
      left: Math.max(8, Math.min(r.left, window.innerWidth - WIDTH - 8)),
      top: r.bottom + 8
    })
    markSeen(id)
  }
  return (
    <>
      <button
        ref={button}
        className={`help-hint ${fresh ? 'new' : ''}`}
        aria-label={`Aide : ${hint.title}${fresh ? ' (à découvrir)' : ''}`}
        aria-expanded={!!at}
        onClick={toggle}
      >
        ?
      </button>
      {at &&
        createPortal(
          <div
            ref={bubble}
            className="help-bubble"
            role="dialog"
            aria-label={hint.title}
            style={{ ...at, width: WIDTH }}
          >
            <strong>{hint.title}</strong>
            <p>{hint.text}</p>
          </div>,
          // En plein écran, seul le contenu de l'élément agrandi est visible
          document.fullscreenElement ?? document.body
        )}
    </>
  )
}
