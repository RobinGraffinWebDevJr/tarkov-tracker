import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * Fenêtre au premier plan : <dialog> natif (focus retenu, Échap pour fermer). Posée sur <body> pour
 * rester visible même si son bouton d'ouverture est masqué (mode raid).
 */
export default function Modal({
  title,
  onClose,
  children
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      // Échap est traité à la touche : sans clic récent, Chromium ferme d'un coup toutes les fenêtres
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }}
      onCancel={(e) => {
        e.preventDefault()
        // Fenêtre ouverte depuis une autre : Échap ne ferme que celle du dessus
        e.stopPropagation()
        onClose()
      }}
    >
      <h2>{title}</h2>
      {children}
    </dialog>,
    document.body
  )
}
