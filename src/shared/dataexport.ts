/**
 * Export des données du joueur dans un seul fichier JSON lisible. N'y entre que ce qu'il a saisi ou
 * ce que l'appli a relevé pour lui : ni clé DeepL, ni jeton, ni chemin de dossier, ni cache.
 */

/** Listes gardées par l'interface (localStorage) : les seules clés exportées. */
export const EXPORTED_LOCAL_KEYS = [
  'marketFavs',
  ...['regular', 'pve'].flatMap((mode) =>
    ['plannedQuests', 'ownedKeys', 'hiddenQuests'].map((k) => `${k}-${mode}`)
  )
]

/** Liste les valeurs connues et lisibles ; tout le reste est écarté. */
export function pickLocal(raw: unknown): Record<string, string[]> {
  const source = (raw ?? {}) as Record<string, unknown>
  const out: Record<string, string[]> = {}
  for (const key of EXPORTED_LOCAL_KEYS) {
    const text = source[key]
    if (typeof text !== 'string') continue
    try {
      const v: unknown = JSON.parse(text)
      if (Array.isArray(v)) out[key] = v.filter((x): x is string => typeof x === 'string')
    } catch {
      // valeur abîmée : on exporte le reste
    }
  }
  return out
}

export const exportFileName = (date: Date): string =>
  `tarkov-tracker-${date.toISOString().slice(0, 10)}.json`
