import { EXPORTED_LOCAL_KEYS } from '../../shared/dataexport'

/** Les listes gardées par l'interface, telles quelles, pour l'export et l'import */
export const localLists = (): Record<string, string | null> =>
  Object.fromEntries(EXPORTED_LOCAL_KEYS.map((k) => [k, localStorage.getItem(k)]))
