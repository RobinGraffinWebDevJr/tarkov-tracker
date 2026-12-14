import type { MapExtract } from './types'

export interface NearExtract extends MapExtract {
  /** Distance à vol d'oiseau, en mètres du jeu */
  distance: number
}

/**
 * Les sorties à proposer : celles des calques affichés. Avec les extracts PMC, jamais les sorties
 * Scav (en raid les deux s'affichent, le camp n'étant pas connu) : elles sont fermées à un PMC.
 */
export function usableExtracts(
  extracts: MapExtract[],
  layers: { pmc: boolean; scav: boolean; shared: boolean }
): MapExtract[] {
  return extracts.filter((e) => {
    if (e.faction === 'shared') return layers.shared
    if (e.faction === 'pmc') return layers.pmc
    if (e.faction === 'scav') return layers.scav && !layers.pmc
    return layers.pmc || layers.scav
  })
}

/** Les extracts les plus proches d'un point (à plat : ni murs ni étages) */
export function nearestExtracts(
  extracts: MapExtract[],
  from: { x: number; z: number },
  count = 3
): NearExtract[] {
  return extracts
    .map((e) => ({ ...e, distance: Math.hypot(e.x - from.x, e.z - from.z) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
}
