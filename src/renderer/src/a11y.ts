import type { KeyboardEvent } from 'react'

/**
 * Un élément cliquable qui n'est pas un <button> doit aussi se prendre au clavier : focus (Tab),
 * Entrée ou Espace pour l'activer. Les touches venues d'un contrôle à l'intérieur (un vrai bouton,
 * une case) ne comptent pas.
 */
export function activatable(onActivate: () => void): {
  tabIndex: 0
  onClick: () => void
  onKeyDown: (e: KeyboardEvent) => void
} {
  return {
    tabIndex: 0,
    onClick: onActivate,
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onActivate()
      }
    }
  }
}

/**
 * Pour une ligne dont tout le fond se clique à la souris et qui contient d'autres boutons : seul le
 * titre prend le focus et réagit au clavier (un rôle bouton sur la ligne entière imbriquerait des
 * contrôles interactifs).
 */
export const keyActivate = (
  onActivate: () => void
): Pick<ReturnType<typeof activatable>, 'tabIndex' | 'onKeyDown'> & { role: 'button' } => {
  const { tabIndex, onKeyDown } = activatable(onActivate)
  return { role: 'button', tabIndex, onKeyDown }
}

/** Idem, annoncé comme un bouton (à n'utiliser que hors d'une liste <ul>/<ol>, dont le rôle serait cassé). */
export const pressable = (
  onActivate: () => void
): ReturnType<typeof activatable> & { role: 'button' } => ({
  role: 'button',
  ...activatable(onActivate)
})
