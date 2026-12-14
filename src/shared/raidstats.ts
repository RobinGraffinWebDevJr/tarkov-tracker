import type { RaidRecord } from './logdata'

export interface RaidStats {
  total: number
  /** Temps passé sur les raids dont la fin est connue */
  seconds: number
  byMap: { map: string | null; count: number; seconds: number; timed: number }[]
}

const length = (r: Pick<RaidRecord, 'start' | 'end'>): number | null => {
  if (!r.end) return null
  const s = (Date.parse(r.end.replace(' ', 'T')) - Date.parse(r.start.replace(' ', 'T'))) / 1000
  return Number.isFinite(s) && s >= 0 ? s : null
}

/** Bilan des raids gardés : nombre et temps par carte, la plus jouée d'abord */
export function raidStats(raids: Pick<RaidRecord, 'start' | 'end' | 'map'>[]): RaidStats {
  const maps = new Map<string | null, RaidStats['byMap'][number]>()
  let seconds = 0
  for (const r of raids) {
    let m = maps.get(r.map)
    if (!m) maps.set(r.map, (m = { map: r.map, count: 0, seconds: 0, timed: 0 }))
    m.count++
    const s = length(r)
    if (s === null) continue
    m.seconds += s
    m.timed++
    seconds += s
  }
  return {
    total: raids.length,
    seconds,
    byMap: [...maps.values()].sort((a, b) => b.count - a.count || b.seconds - a.seconds)
  }
}
