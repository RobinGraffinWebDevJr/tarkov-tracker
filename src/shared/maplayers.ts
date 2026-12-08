/** Calques de la carte : ce que le joueur choisit de voir */
export interface MapLayers {
  pmc: boolean
  scav: boolean
  shared: boolean
  transits: boolean
  quests: boolean
  story: boolean
  labels: boolean
}

/** D'où la carte est ouverte : une quête, une étape de l'histoire ou un raid en cours */
export interface LayerTarget {
  quest?: string
  story?: string
  raid?: boolean
}

/**
 * Calques à l'ouverture : seulement les extracts (PMC et co-op), le reste se coche. Ouverte depuis une
 * quête ou une étape de l'histoire, la carte affiche d'office ce calque ; en raid, les extracts
 * Scav restent visibles (le camp n'est pas connu).
 */
export function defaultLayers(target?: LayerTarget): MapLayers {
  return {
    pmc: true,
    scav: target?.raid === true,
    shared: true,
    transits: false,
    quests: target?.quest !== undefined,
    story: target?.story !== undefined,
    labels: true
  }
}
