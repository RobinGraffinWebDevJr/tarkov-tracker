/** Texte sans accents ni majuscules, pour comparer une recherche à un nom */
export const fold = (t: string): string =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
