/**
 * Garde de sauvegarde automatique d'une page qui a un fichier par mode : on n'enregistre que si la
 * progression en mémoire a été lue pour le mode affiché. Sans ça, un changement de mode écrirait un
 * instant la progression de l'ancien mode dans le fichier du nouveau.
 */
export const canAutoSave = <M>(loadedFor: M | null, mode: M): boolean => loadedFor === mode
